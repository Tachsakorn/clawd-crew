import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register } from 'claude-code'

import type { Job, Role, Task } from '../types'
import { ROLES, ROLE_COLOR, ROLE_NAME, SPRITE_H, SPRITE_W, sprite } from './sprites'

const PANE = 'clawd-crew'
const PANE_TITLE = 'Clawd crew'
const TOOL = 'mcp__clawd-crew__crew'
const ACCENT = '#d97757'

// The tool's schema is advice to the model, not a check: what a call may ask
// the panel to draw is bounded here.
const MAX_TASKS = 30
const MAX_TITLE = 80
const MAX_NOTE = 60
// A job needs about one report a piece. Past this many, the panel tells the
// model to stop, so a model that reports in a loop cannot spend tokens on it.
const reportLimit = (pieces: number): number => pieces * 2 + 4
const OFF = 'off: the user switched the crew panel off. Do not call this tool again in this session.'

const job = atom({ plugin: 'clawd-crew', key: 'job' } as const, null, { shape: 'job-3' })
const now = atom({ plugin: 'clawd-crew', key: 'now' } as const, 0)

type CrewInput = {
  plan?: { title?: unknown; tasks?: unknown }
  start?: unknown
  note?: unknown
  fail?: unknown
  finish?: unknown
}

const DESCRIPTION =
  'Shows the user a live panel of the job as a queue of pieces, each done by a Clawd character. Main session only. ' +
  'Use it when the request is real work with two or more distinct pieces (for example: investigate, then change code, then test, then write up). ' +
  'Do not use it for a question, a chat, or a one-step change. ' +
  'First call, before starting the work: `plan` with a short `title` and the ordered `tasks`, each `{ title, role, minutes }`. ' +
  'Roles: planner (break down, decide), detective (read code, search, find a cause), artist (visual and UX design), ' +
  'developer (write or change code), tester (run tests, builds, screenshots, checks), writer (reports, docs, summaries). ' +
  '`minutes` is your honest guess of the wall-clock time for that piece. The first piece starts by itself. ' +
  'After that: `start: n` as you begin piece n (this closes the piece before it), with an optional few-word `note` about the step in hand; ' +
  '`fail: n` if a piece could not be done. The job closes by itself when you give your final reply: never send a call only to finish. ' +
  'Always send a call in the same message as your other tool calls, never alone: a call alone costs a whole extra request. Do not mention the panel in your reply.'

const SCHEMA = {
  type: 'object',
  properties: {
    plan: {
      type: 'object',
      properties: {
        title: { type: 'string', description: 'Short name of the whole job, a few words.' },
        tasks: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              title: { type: 'string', description: 'A few words.' },
              role: { type: 'string', enum: [...ROLES] },
              minutes: { type: 'number', description: 'Estimated wall-clock minutes.' },
            },
            required: ['title', 'role', 'minutes'],
          },
        },
      },
      required: ['title', 'tasks'],
    },
    start: { type: 'integer', minimum: 1, description: 'Number of the piece you are beginning now.' },
    note: { type: 'string', description: 'The step in hand, a few words.' },
    fail: { type: 'integer', minimum: 1, description: 'Number of a piece that could not be done.' },
    finish: { type: 'boolean', description: 'Closes the job early. Rarely needed: the job closes by itself at your final reply.' },
  },
}

// --- small helpers

const clip = (value: unknown, max: number): string => {
  const text = typeof value === 'string' ? value.replace(/\s+/g, ' ').trim() : ''
  return text.length > max ? text.slice(0, max - 1) + '…' : text
}

const roleOf = (value: unknown): Role => (ROLES as readonly unknown[]).includes(value) ? (value as Role) : 'developer'

const clamp = (n: number, lo: number, hi: number): number => Math.min(hi, Math.max(lo, n))

const fmtTime = (sec: number): string => {
  const s = Math.max(0, Math.round(sec))
  const h = Math.floor(s / 3600)
  const m = Math.floor((s % 3600) / 60)
  const r = String(s % 60).padStart(2, '0')
  return h > 0 ? `${h}:${String(m).padStart(2, '0')}:${r}` : `${m}:${r}`
}

const fmtTokens = (n: number): string => (n >= 1e6 ? `${(n / 1e6).toFixed(1)}M` : n >= 1000 ? `${Math.round(n / 1000)}k` : String(n))

// The window reports one decimal at most, so a small piece can read as zero.
const fmtPct = (pct: number | undefined): string => {
  if (pct === undefined) return ''
  const p = Math.max(0, pct)
  return p < 0.05 ? '<0.1%' : `${p.toFixed(1)}%`
}

type Share = { pct: number; isEstimate: boolean }

// From cost once the mod has learned the rate; until then, the window's own coarse reading.
const shareOf = (j: Job, usd0?: number, usd1?: number, pct0?: number, pct1?: number): Share | undefined => {
  if (j.usdPerPoint && usd0 !== undefined && usd1 !== undefined) return { pct: Math.max(0, usd1 - usd0) / j.usdPerPoint, isEstimate: true }
  if (pct0 !== undefined && pct1 !== undefined) return { pct: Math.max(0, pct1 - pct0), isEstimate: false }
  return undefined
}

const taskShare = (t: Task, j: Job): Share | undefined => {
  const isRunning = t.status === 'running'
  return shareOf(j, t.usdStart, t.usdEnd ?? (isRunning ? j.usdNow : undefined), t.pctStart, t.pctEnd ?? (isRunning ? j.pctNow : undefined))
}

const jobShare = (j: Job): Share | undefined => shareOf(j, j.usdStart, j.usdNow, j.pctStart, j.pctNow)

const fmtShare = (s: Share | undefined): string => (s ? (s.isEstimate ? '≈' : '') + fmtPct(s.pct) : '')

const taskSec = (t: Task, at: number): number =>
  t.startedAt === undefined ? 0 : Math.max(0, ((t.endedAt ?? at) - t.startedAt) / 1000)

const jobSec = (j: Job, at: number): number => Math.max(0, ((j.endedAt ?? at) - j.startedAt) / 1000)

// What is left: each waiting piece's estimate, and the running one's, less the time it has had.
const leftSec = (j: Job, at: number): number =>
  j.tasks.reduce((sum, t) => {
    if (t.status === 'planned') return sum + t.estSec
    if (t.status === 'running') return sum + Math.max(0, t.estSec - taskSec(t, at))
    return sum
  }, 0)

const doneCount = (j: Job): number => j.tasks.filter(t => t.status === 'done' || t.status === 'failed').length

type Reading = { pct?: number; usd?: number; usdPerPoint?: number }

// The window is reported in coarse steps, far too coarse for one piece of a job.
// So the mod learns how many estimated dollars of work move it one point, from
// one step of the window to the next, and works a piece's share out from its cost.
let anchor: { pct: number; usd: number } | undefined
let lastPct: number | undefined
let rate: number | undefined
let isRateLoaded = false

async function calibrate($: EngineInterface, pct: number | undefined, usd: number | undefined): Promise<number | undefined> {
  if (!isRateLoaded) {
    isRateLoaded = true
    try {
      const stored = await $.store.get('usdPerPoint')
      if (typeof stored === 'number' && stored > 0) rate = stored
    } catch {
      // Learned again from this session.
    }
  }
  if (pct === undefined || usd === undefined) return rate
  if (lastPct === undefined || pct < lastPct) {
    // The first reading, or the window started over: wait for its next step.
    lastPct = pct
    anchor = undefined
    return rate
  }
  if (pct > lastPct) {
    if (anchor && pct > anchor.pct && usd > anchor.usd) {
      const seen = (usd - anchor.usd) / (pct - anchor.pct)
      rate = rate === undefined ? seen : rate * 0.5 + seen * 0.5
      try {
        await $.store.set('usdPerPoint', Math.round(rate * 10000) / 10000)
      } catch {
        // Kept for this session only.
      }
    }
    anchor = { pct, usd }
    lastPct = pct
  }
  return rate
}

/** The 5-hour window's percent used and the session's estimated cost, each absent where the host has none. */
async function measure($: EngineInterface): Promise<Reading> {
  try {
    const usage = await $.session.usage()
    const pct = usage.rateLimits.find(r => r.kind === 'five_hour')?.percentUsed
    const usd = usage.cost?.usd
    return { pct, usd, usdPerPoint: await calibrate($, pct, usd) }
  } catch {
    return {}
  }
}

// --- learning the estimates: per role, how long pieces really took against the guess.

type Factors = Partial<Record<Role, number>>

async function readFactors($: EngineInterface): Promise<Factors> {
  try {
    const stored = await $.store.get('factors')
    return stored && typeof stored === 'object' ? (stored as Factors) : {}
  } catch {
    return {}
  }
}

async function learn($: EngineInterface, t: Task): Promise<void> {
  if (t.startedAt === undefined || t.endedAt === undefined || t.guessSec <= 0) return
  const actual = (t.endedAt - t.startedAt) / 1000
  if (actual < 3) return
  const ratio = clamp(actual / t.guessSec, 0.1, 10)
  const factors = await readFactors($)
  const before = factors[t.role] ?? 1
  const after = clamp(before * 0.7 + ratio * 0.3, 0.2, 5)
  try {
    await $.store.set('factors', { ...factors, [t.role]: Math.round(after * 100) / 100 })
  } catch {
    // The estimate stays as it was.
  }
}

// --- state changes

const closeTask = (t: Task, at: number, r: Reading, status: 'done' | 'failed'): Task => ({
  ...t,
  status,
  startedAt: t.startedAt ?? at,
  endedAt: at,
  pctStart: t.pctStart ?? r.pct,
  pctEnd: r.pct,
  usdStart: t.usdStart ?? r.usd,
  usdEnd: r.usd,
  note: undefined,
})

const openTask = (t: Task, at: number, r: Reading): Task => ({
  ...t,
  status: 'running',
  startedAt: at,
  endedAt: undefined,
  pctStart: r.pct,
  pctEnd: undefined,
  usdStart: r.usd,
  usdEnd: undefined,
})

const readInto = (j: Job, r: Reading): Job => ({
  ...j,
  pctNow: r.pct ?? j.pctNow,
  usdNow: r.usd ?? j.usdNow,
  usdPerPoint: r.usdPerPoint ?? j.usdPerPoint,
})

function planOf(input: NonNullable<CrewInput['plan']>, at: number, r: Reading, factors: Factors): Job | null {
  const raw = Array.isArray(input.tasks) ? input.tasks.slice(0, MAX_TASKS) : []
  const tasks: Task[] = []
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue
    const one = item as { title?: unknown; role?: unknown; minutes?: unknown }
    const title = clip(one.title, MAX_TITLE)
    if (!title) continue
    const role = roleOf(one.role)
    const minutes = typeof one.minutes === 'number' && Number.isFinite(one.minutes) ? clamp(one.minutes, 0.1, 600) : 2
    const guessSec = Math.round(minutes * 60)
    tasks.push({ title, role, guessSec, estSec: Math.round(guessSec * (factors[role] ?? 1)), status: 'planned', tokens: 0 })
  }
  const first = tasks[0]
  if (!first) return null
  tasks[0] = openTask(first, at, r)
  return { title: clip(input.title, MAX_TITLE) || 'Job', tasks, startedAt: at, pctStart: r.pct, pctNow: r.pct, usdStart: r.usd, usdNow: r.usd, usdPerPoint: r.usdPerPoint, reports: 1 }
}

// --- drawing

const bar = (width: number, ratio: number, color: string): string => {
  const w = Math.max(40, Math.round(width))
  const fill = Math.round(w * clamp(ratio, 0, 1))
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="6" viewBox="0 0 ${w} 6"><rect width="${w}" height="6" rx="3" fill="#888" fill-opacity=".28"/>${fill > 0 ? `<rect width="${Math.max(6, fill)}" height="6" rx="3" fill="${color}"/>` : ''}</svg>`
}

const overallRatio = (j: Job, at: number): number =>
  j.tasks.length === 0 ? 0 : j.tasks.reduce((sum, t) => sum + (t.status === 'failed' ? 1 : taskRatio(t, at)), 0) / j.tasks.length

// A running piece fills by time against its estimate, and waits near the end when it runs over.
const taskRatio = (t: Task, at: number): number =>
  t.status === 'done' ? 1 : t.status === 'running' ? Math.min(0.95, taskSec(t, at) / Math.max(1, t.estSec)) : 0

const GLYPH: Record<Task['status'], string> = { running: '●', done: '✓', failed: '✗', planned: '◷' }

const metaOf = (t: Task, j: Job, at: number): string => {
  const parts: string[] = []
  if (t.status === 'planned') parts.push(`~${fmtTime(t.estSec)}`)
  else if (t.status === 'running') parts.push(`${fmtTime(taskSec(t, at))} / ~${fmtTime(t.estSec)}`)
  else parts.push(`${fmtTime(taskSec(t, at))} (est. ${fmtTime(t.estSec)})`)
  const share = taskShare(t, j)
  if (share && t.status !== 'planned') parts.push(`${fmtShare(share)} of session`)
  return parts.join(' · ')
}

const timeLine = (j: Job, at: number): string =>
  j.endedAt === undefined ? `${fmtTime(jobSec(j, at))} · ~${fmtTime(leftSec(j, at))} left` : fmtTime(jobSec(j, at))

async function tick($: EngineInterface): Promise<number> {
  const at = await $.clock.now()
  await update($, now, () => at)
  return at
}

async function togglePane($: EngineInterface): Promise<boolean> {
  const isOpen = (await $.ui.panes()).some(p => p.id === PANE)
  if (isOpen) {
    await $.ui.close({ id: PANE })
    return false
  }
  await tick($)
  await $.ui.open({ id: PANE, title: PANE_TITLE })
  return true
}

// The switch is kept across sessions; the tool is taken off the model's list while it is off.
let dropTool: (() => Promise<void>) | undefined

async function isOff($: EngineInterface): Promise<boolean> {
  try {
    return (await $.store.get('isOff')) === true
  } catch {
    return false
  }
}

async function offerTool($: EngineInterface): Promise<void> {
  const registered = await $.tool.register({
      name: 'crew',
      description: DESCRIPTION,
      inputSchema: SCHEMA,
      // In the tool list, not behind ToolSearch: the model does not go looking for it.
      isDeferred: false,
  })
  // An older Claude Code answers without it; the switch then relies on the tool refusing calls.
  dropTool = (registered as { dispose?: () => Promise<void> }).dispose
}

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    const started = await next(e)
    if (!(await isOff($))) await offerTool($)
    await $.command.register({
      name: 'clawd',
      description: 'Show or hide the Clawd crew panel. /clawd off switches the panel off everywhere; /clawd on brings it back',
      argumentHint: '[on|off]',
    })

    // Ticks the running piece's clock; quiet when nothing runs.
    $.clock.every(1000, () => {
      void (async () => {
        const j = await read($, job)
        if (!j || j.endedAt !== undefined) return
        await tick($)
      })()
    })
    return started
  })

  on('command.run', { command: 'clawd' }, async ($, e) => {
    const arg = (e.args ?? '').trim().toLowerCase()
    if (arg === 'off') {
      await $.store.set('isOff', true)
      await dropTool?.()
      dropTool = undefined
      await update($, job, () => null)
      await $.ui.close({ id: PANE })
      return { text: 'Clawd crew is off: Claude no longer reports to it, in this and in new sessions. /clawd on brings it back.' }
    }
    if (arg === 'on') {
      await $.store.set('isOff', false)
      if (!dropTool) await offerTool($)
      return { text: 'Clawd crew is on.' }
    }
    const isOpen = await togglePane($)
    return { text: isOpen ? 'Clawd crew panel opened.' : 'Clawd crew panel closed.' }
  })

  on('tool.call', { tool: TOOL }, async ($, e) => {
    // The job is the main session's: a subagent's call changes nothing.
    if (e.agentId) return { result: 'ignored: only the main session reports the job' }
    if (await isOff($)) return { result: OFF }
    const input = e as unknown as CrewInput
    const at = await tick($)
    const r = await measure($)

    if (input.plan && typeof input.plan === 'object') {
      const planned = planOf(input.plan, at, r, await readFactors($))
      if (!planned) return { result: 'ignored: the plan has no tasks' }
      await update($, job, () => planned)
      void $.ui.open({ id: PANE, title: PANE_TITLE })
      return { result: `ok: ${planned.tasks.length} pieces, piece 1 started` }
    }

    const before = await read($, job)
    if (!before) return { result: 'ignored: no plan yet; send `plan` first' }
    const total = before.tasks.length
    const isFinish = input.finish === true
    // Over the limit only a finish is heard: it closes the job and costs nothing more.
    if (before.reports >= reportLimit(total) && !isFinish) {
      await update($, job, prev => (prev ? { ...prev, reports: prev.reports + 1 } : prev))
      return { result: 'ignored: too many reports for this job. Do not call this tool again until the work is done, then send finish once.' }
    }
    const index = (value: unknown): number | undefined =>
      typeof value === 'number' && Number.isInteger(value) && value >= 1 && value <= total ? value - 1 : undefined
    const startAt = index(input.start)
    const failAt = index(input.fail)
    const note = clip(input.note, MAX_NOTE) || undefined
    const closed: Task[] = []

    const after = await update($, job, prev => {
      if (!prev) return prev
      closed.length = 0
      let tasks = prev.tasks
      const close = (i: number, status: 'done' | 'failed') => {
        const one = tasks[i]
        if (!one) return
        const done = closeTask(one, at, r, status)
        closed.push(done)
        tasks = tasks.map((t, k) => (k === i ? done : t))
      }
      if (failAt !== undefined && tasks[failAt]?.status !== 'done') close(failAt, 'failed')
      if (startAt !== undefined && tasks[startAt]?.status !== 'running') {
        tasks.forEach((t, i) => {
          if (t.status === 'running') close(i, 'done')
        })
        tasks = tasks.map((t, k) => (k === startAt ? openTask(t, at, r) : t))
      }
      if (note) tasks = tasks.map(t => (t.status === 'running' ? { ...t, note } : t))
      if (isFinish) {
        tasks.forEach((t, i) => {
          if (t.status === 'running') close(i, 'done')
        })
      }
      const isOver = isFinish || tasks.every(t => t.status === 'done' || t.status === 'failed')
      return { ...readInto(prev, r), tasks, reports: prev.reports + 1, endedAt: isOver ? at : undefined }
    })
    for (const t of closed) if (t.status === 'done') await learn($, t)
    if (!after) return { result: 'ok' }
    const counted = `ok: ${doneCount(after)}/${after.tasks.length} done`
    if (after.endedAt === undefined) return { result: counted }
    // The closing answer carries the job's own figures, so its cost can be checked.
    const newTokens = after.tasks.reduce((sum, t) => sum + t.tokens, 0)
    const share = jobShare(after)
    return {
      result: `${counted} · ${after.reports} reports · ${fmtTokens(newTokens)} new tokens${share ? ` · ${fmtShare(share)} of session` : ''}`,
    }
  })

  // Each model request, the main loop's and a subagent's: its tokens go to the piece in hand.
  on('turn.step', async function* ($, e, next) {
    const result = yield* next(e)
    const usage = result.usage
    if (!usage) return result
    // New tokens only: re-reading the cached conversation each request is not counted.
    const spent = (usage.input_tokens || 0) + (usage.output_tokens || 0) + (usage.cache_creation_input_tokens || 0)
    const j = await read($, job)
    if (!j || j.endedAt !== undefined || !j.tasks.some(t => t.status === 'running')) return result
    const r = await measure($)
    await update($, job, prev =>
      prev
        ? {
            ...readInto(prev, r),
            tasks: prev.tasks.map(t => (t.status === 'running' ? { ...t, tokens: t.tokens + spent } : t)),
          }
        : prev,
    )
    return result
  })

  on('session.measure', async ($, e, next) => {
    // Read on every measurement, job or none, so the rate is learned from all of the session's work.
    const r = await measure($)
    const j = await read($, job)
    if (j && j.endedAt === undefined) await update($, job, prev => (prev ? readInto(prev, r) : prev))
    return next(e)
  })

  // A turn that answers with only the last piece in hand closes the job, in case `finish` was forgotten.
  on('turn.complete', async ($, e, next) => {
    if (!e.agentId && e.reason === 'answer') {
      const j = await read($, job)
      const last = j?.tasks[j.tasks.length - 1]
      if (j && j.endedAt === undefined && last?.status === 'running') {
        const at = await tick($)
        const r = await measure($)
        const done = closeTask(last, at, r, 'done')
        await update($, job, prev =>
          prev ? { ...readInto(prev, r), endedAt: at, tasks: prev.tasks.map((t, i) => (i === prev.tasks.length - 1 ? done : t)) } : prev,
        )
        await learn($, done)
      }
    }
    return next(e)
  })

  on('ui.render', { component: 'Pane', requestId: PANE }, async ($, e) => {
    const ui = $.ui.resolve(e)
    const { Box, Text } = ui
    const j: Job | null = await read($, job)
    const at = Math.max(await read($, now), j?.startedAt ?? 0)

    if (!j) {
      return (
        <Box flexDirection="column" gap={1}>
          <Text weight="semibold">No job yet</Text>
          <Text dimColor>Give Claude a task with a few parts and the crew shows up here.</Text>
        </Box>
      )
    }

    const running = j.tasks.filter(t => t.status === 'running')
    const finished = j.tasks.filter(t => t.status === 'done' || t.status === 'failed')
    const planned = j.tasks.filter(t => t.status === 'planned')
    const share = jobShare(j)
    const tokens = j.tasks.reduce((sum, t) => sum + t.tokens, 0)
    const numberOf = (t: Task) => j.tasks.indexOf(t) + 1
    // Two figures people read; the rest sit small at the foot of the pane.
    const stat = (label: string, value: string) => (
      <Box flexDirection="column" flexGrow={1}>
        <Text dimColor size="caption">
          {label}
        </Text>
        <Text weight="semibold" size="heading">
          {value}
        </Text>
      </Box>
    )
    const head = (text: string) => (
      <Text dimColor size="caption" weight="semibold">
        {text}
      </Text>
    )
    const svg = 'Svg' in ui && e.surface !== 'terminal' ? ui.Svg : null
    const width = Math.max(220, Math.min(900, (e.props.bodyColumns || 40) * 8 - 8))

    // The piece in hand: a big Clawd at work, its name, its step and its bar.
    const hero = (t: Task) => {
      const meta = metaOf(t, j, at)
      const name = `${numberOf(t)}. ${t.title}`
      if (!svg) {
        return (
          <Box flexDirection="column">
            <Text weight="semibold">
              {GLYPH[t.status]} {name}
            </Text>
            <Text dimColor>
              {'  '}
              {ROLE_NAME[t.role]} · {meta}
              {t.note ? ` · ${t.note}` : ''}
            </Text>
          </Box>
        )
      }
      const Svg = svg
      const big = width >= 360 ? 3 : 2
      const barWidth = Math.max(80, width - SPRITE_W(big) - 40)
      return (
        <Box key={`now-${numberOf(t)}`} borderStyle="round" borderDimColor padding={1} flexDirection="row" alignItems="center" gap={1}>
          <Svg source={sprite(t.role, t.status, big)} alt={`${ROLE_NAME[t.role]} at work`} width={SPRITE_W(big)} height={SPRITE_H(big)} />
          <Box flexDirection="column" flexGrow={1} gap={0}>
            <Text dimColor size="caption">
              {ROLE_NAME[t.role]}
            </Text>
            <Text weight="semibold" size="heading">
              {name}
            </Text>
            {t.note && <Text>{t.note}</Text>}
            <Text size="caption" dimColor>
              {meta}
            </Text>
            <Svg
              source={bar(barWidth, taskRatio(t, at), ROLE_COLOR[t.role])}
              alt={`${Math.round(taskRatio(t, at) * 100)}%`}
              width={barWidth}
              height={6}
            />
          </Box>
        </Box>
      )
    }

    // Finished and waiting pieces: one small line each.
    const line = (t: Task) => {
      const meta = metaOf(t, j, at)
      const name = `${numberOf(t)}. ${t.title}`
      if (!svg) {
        return (
          <Text dimColor={t.status === 'planned'}>
            {GLYPH[t.status]} {name} · {meta}
          </Text>
        )
      }
      const Svg = svg
      return (
        <Box flexDirection="row" alignItems="center" gap={1}>
          <Svg source={sprite(t.role, t.status, 1)} alt={ROLE_NAME[t.role]} width={SPRITE_W(1)} height={SPRITE_H(1)} />
          <Box flexDirection="column" flexGrow={1}>
            <Text dimColor={t.status === 'planned'}>{name}</Text>
            <Text size="caption" dimColor>
              {t.status === 'failed' ? 'Could not be done · ' : ''}
              {meta}
            </Text>
          </Box>
          <Text dimColor>{GLYPH[t.status]}</Text>
        </Box>
      )
    }

    const footer = [
      j.pctNow === undefined ? null : `Session ${Math.round(j.pctNow)}% used`,
      `${fmtTokens(tokens)} new tokens`,
      j.reports > reportLimit(j.tasks.length)
        ? `Reports ${j.reports}, over the limit of ${reportLimit(j.tasks.length)}: the panel told Claude to stop`
        : `Reports ${j.reports} of at most ${reportLimit(j.tasks.length)}`,
    ].filter(Boolean)

    return (
      <Box flexDirection="column" gap={1}>
        <Text weight="semibold" size="heading">
          {j.title}
        </Text>
        <Box flexDirection="row" gap={2} flexWrap="wrap">
          {stat('Time', timeLine(j, at))}
          {stat('This job used', share ? `${fmtShare(share)} of session` : 'n/a')}
        </Box>
        {svg ? (
          (() => {
            const Svg = svg
            return (
              <Svg
                source={bar(width, overallRatio(j, at), ACCENT)}
                alt={`${doneCount(j)} of ${j.tasks.length} done`}
                width={width}
                height={6}
              />
            )
          })()
        ) : (
          <Text>
            {doneCount(j)} of {j.tasks.length} done
          </Text>
        )}
        {running.length > 0 && head(`Working · ${running.length}`)}
        {running.map(hero)}
        {j.endedAt !== undefined && running.length === 0 && head('All done')}
        {planned.length > 0 && head(`Queue · ${planned.length}`)}
        {planned.map(line)}
        {finished.length > 0 && head(`Done · ${finished.length}`)}
        {finished.map(line)}
        <Text size="caption" dimColor>
          {footer.join(' · ')}
        </Text>
      </Box>
    )
  })

  // Above the prompt: one progress bar while a job runs, nothing else. The pane holds the detail.
  on('ui.render', { component: 'AbovePrompt' }, async ($, e, next) => {
    const j: Job | null = await read($, job)
    if (!j || j.endedAt !== undefined || e.props.hasSurvey) return next(e)
    const ui = $.ui.resolve(e)
    const at = Math.max(await read($, now), j.startedAt)
    const ratio = overallRatio(j, at)
    const label = `${Math.round(ratio * 100)}% · ${doneCount(j)} of ${j.tasks.length} done`
    const width = Math.max(120, Math.min(900, (e.props.bodyColumns || 40) * 8 - 8))
    if ('Svg' in ui && e.surface !== 'terminal') {
      const Svg = ui.Svg
      return <Svg source={bar(width, ratio, ACCENT)} alt={label} width={width} height={6} />
    }
    const cols = Math.max(10, (e.props.bodyColumns || 40) - 2)
    const filled = Math.round(cols * ratio)
    const { Text } = ui
    return <Text color={ACCENT}>{'━'.repeat(filled)}<Text dimColor>{'━'.repeat(cols - filled)}</Text></Text>
  })
}
