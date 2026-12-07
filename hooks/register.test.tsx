import { expect, test } from 'claude-code/testing'
import { BAND_H, ROLES, bandSvg, barSvg, sprite } from './sprites'

const PLUGIN = 'clawd-crew'
const TOOL = 'mcp__clawd-crew__crew'

const pane = { title: '', isFocused: false, bodyColumns: 60, placement: 'dock', scroll: { offset: 0, bodyRows: 30 }, view: {} } as const
const band = { hasSurvey: false, isCollapsed: false, isWorking: false, maxRows: 4, bodyColumns: 100, scroll: { offset: 0, bodyRows: 4 }, view: {} }

// Each hook here stands for the engine beneath the mod.
type On = Parameters<Extract<Parameters<typeof test>[1], (...args: never[]) => unknown>>[1]

const engine = (on: On, opened: string[] = []) => {
  let at = 1_000_000
  on('clock.now', () => ({ value: (at += 1000) }))
  on('session.usage', () => ({
    value: { startedAt: 0, context: { window: 200000 }, rateLimits: [{ kind: 'five_hour', percentUsed: 12 + Math.floor((at - 1_000_000) / 3000) }], cost: { usd: (at - 1_000_000) / 10000 } } as never,
  }))
  const kept = new Map<string, unknown>()
  on('store.get', (_$, e) => ({ value: kept.get(e.key) as never }))
  on('store.set', (_$, e) => {
    kept.set(e.key, e.value)
    return { value: { isSet: true } as never }
  })
  on('ui.close', () => ({ value: undefined }))
  on('ui.open', (_$, e) => {
    opened.push(e.id)
    return { value: { isPlaced: true } }
  })
}

const plan = {
  tool: TOOL,
  plan: {
    title: 'Ship the thing',
    tasks: [
      { title: 'Find the cause', role: 'detective', minutes: 2 },
      { title: 'Fix the parser', role: 'developer', minutes: 5 },
      { title: 'Run the tests', role: 'tester', minutes: 1 },
    ],
  },
} as const

for (const surface of ['terminal', 'desktop'] as const) {
  test(`${surface}: a plan opens the panel and queues the pieces`, async ($, on) => {
    const opened: string[] = []
    engine(on, opened)

    expect(await $.tool.call(plan as never)).toMatchObject({ result: 'ok: 3 pieces, piece 1 started' })
    expect(opened).toEqual(['clawd-crew'])

    const ui = await $.ui.mount({ plugin: PLUGIN, surface, component: 'Pane', requestId: 'clawd-crew', props: pane })
    expect(await ui.find({ text: /Ship the thing/ })).toBeDefined()
    expect(await ui.find({ text: /Working · 1/ })).toBeDefined()
    expect(await ui.find({ text: /Queue · 2/ })).toBeDefined()
    expect(await ui.find({ text: /1\. Find the cause/ })).toBeDefined()
    await ui.unmount()
  })

  test(`${surface}: starting a piece closes the one before, and finish closes the job`, async ($, on) => {
    engine(on)
    await $.tool.call(plan as never)

    expect(await $.tool.call({ tool: TOOL, start: 2, note: 'reading the lexer' } as never)).toMatchObject({ result: 'ok: 1/3 done' })
    const mid = await $.ui.mount({ plugin: PLUGIN, surface, component: 'AbovePrompt', props: band })
    if (surface === 'terminal') expect(await mid.find({ type: 'Text', text: /━/ })).toBeDefined()
    else expect(await mid.find({ type: 'Svg' })).toBeDefined()
    expect(await mid.findAll({ type: 'Button' })).toHaveLength(0)
    await mid.unmount()

    const ui = await $.ui.mount({ plugin: PLUGIN, surface, component: 'Pane', requestId: 'clawd-crew', props: pane })
    // Two figures on top; the rest moved to the small line at the foot.
    expect(await ui.find({ text: /^Time$/ })).toBeDefined()
    expect(await ui.find({ text: /^This job used$/ })).toBeDefined()
    expect(await ui.find({ text: /^New tokens$/ })).toBeUndefined()
    expect(await ui.find({ text: /^Session now$/ })).toBeUndefined()
    expect(await ui.find({ text: /Session \d+% used · .* new tokens · Reports 2 of at most 10/ })).toBeDefined()
    if (surface === 'desktop') {
      // The piece in hand gets the big card; the others a small line.
      expect(await ui.find({ key: 'now-2' })).toBeDefined()
      expect(await ui.find({ key: 'now-1' })).toBeUndefined()
      expect(await ui.findAll({ type: 'Svg' })).toHaveLength(5) // the job's bar; the big Clawd and its bar; one small Clawd done, one in the queue
    }
    expect(await ui.find({ text: /Done · 1/ })).toBeDefined()
    expect(await ui.find({ text: /of session/ })).toBeDefined()
    expect(await ui.find({ text: /Queue · 1/ })).toBeDefined()
    await ui.unmount()

    expect(await $.tool.call({ tool: TOOL, fail: 2, start: 3 } as never)).toMatchObject({ result: 'ok: 2/3 done' })
    expect(String((await $.tool.call({ tool: TOOL, finish: true } as never)).result)).toMatch(/^ok: 3\/3 done · 4 reports · 0 new tokens/)

    const bar = await $.ui.mount({ plugin: PLUGIN, surface, component: 'AbovePrompt', props: band })
    expect(await bar.find({ type: 'Text', text: /━/ })).toBeUndefined()
    expect(await bar.find({ type: 'Svg' })).toBeUndefined()
    await bar.unmount()
  })

  test(`${surface}: input outside the schema cannot break the drawing`, async ($, on) => {
    engine(on)
    const tasks = [
      { title: 'Odd role', role: '__proto__', minutes: -5 },
      { title: '', role: 'tester', minutes: 1 },
      'not a task',
      ...Array.from({ length: 200 }, (_, i) => ({ title: `Task ${i}`, role: 'writer', minutes: 1e9 })),
    ]
    expect(await $.tool.call({ tool: TOOL, plan: { title: 'x'.repeat(500), tasks } } as never)).toMatchObject({
      result: 'ok: 28 pieces, piece 1 started',
    })
    expect(await $.tool.call({ tool: TOOL, start: 999 } as never)).toMatchObject({ result: 'ok: 0/28 done' })

    const ui = await $.ui.mount({ plugin: PLUGIN, surface, component: 'Pane', requestId: 'clawd-crew', props: pane })
    expect(await ui.find({ text: /Queue · 27/ })).toBeDefined()
    await ui.unmount()
  })
}

test('with no plan, later calls change nothing and the panel says so', async ($, on) => {
  engine(on)
  expect(await $.tool.call({ tool: TOOL, start: 2 } as never)).toMatchObject({ result: 'ignored: no plan yet; send `plan` first' })
  const ui = await $.ui.mount({ plugin: PLUGIN, surface: 'desktop', component: 'Pane', requestId: 'clawd-crew', props: pane })
  expect(await ui.find({ text: /No job yet/ })).toBeDefined()
  await ui.unmount()
})

test('past the report limit only a finish is heard', async ($, on) => {
  engine(on)
  await $.tool.call(plan as never)
  // Three pieces allow ten reports; the plan was the first.
  for (let i = 0; i < 9; i++) await $.tool.call({ tool: TOOL, note: 'still going' } as never)
  expect(String((await $.tool.call({ tool: TOOL, start: 2 } as never)).result)).toMatch(/^ignored: too many reports/)

  const ui = await $.ui.mount({ plugin: PLUGIN, surface: 'desktop', component: 'Pane', requestId: 'clawd-crew', props: pane })
  expect(await ui.find({ text: /Working · 1/ })).toBeDefined()
  expect(await ui.find({ text: /over the limit of 10/ })).toBeDefined()
  await ui.unmount()

  expect(String((await $.tool.call({ tool: TOOL, finish: true } as never)).result)).toMatch(/^ok: 1\/3 done · 12 reports/)
})

test('/clawd off stops the panel taking reports, and /clawd on brings it back', async ($, on) => {
  engine(on)
  on('tool.register', () => ({ value: { tool: TOOL } as never }))
  expect((await $.command.run({ command: 'clawd', args: 'off' } as never)).text).toMatch(/is off/)
  expect(String((await $.tool.call(plan as never)).result)).toMatch(/^off:/)

  expect(await $.command.run({ command: 'clawd', args: 'on' } as never)).toMatchObject({ text: 'Clawd crew is on.' })
  expect(await $.tool.call(plan as never)).toMatchObject({ result: 'ok: 3 pieces, piece 1 started' })
})

// The drawings themselves: every role in every state.
test('every Clawd draws within the size a surface takes, and its state shows in how it moves', async () => {
  for (const role of ROLES) {
    for (const px of [2, 3, 4]) {
      for (const state of ['planned', 'running', 'done', 'failed'] as const) {
        const svg = sprite(role, state, px)
        expect(svg.startsWith('<svg')).toBe(true)
        expect(svg.length).toBeLessThan(131072)
        // The outline round the prop keeps a white prop visible on a light panel.
        expect(svg.includes('#3b2b24')).toBe(true)
        // Motion stops for people who ask for less of it.
        expect(svg.includes('prefers-reduced-motion')).toBe(true)
      }
      // Working: walks and works its prop, on and on.
      expect(sprite(role, 'running', px)).toMatch(/\.b\{animation:bob[^}]*infinite/)
      // Done: two hops, then still. Failed: one shake, then grey.
      expect(sprite(role, 'done', px)).toMatch(/animation:hop [^}]* 2\}/)
      expect(sprite(role, 'failed', px)).toMatch(/animation:shake [^}]* 1\}/)
      expect(sprite(role, 'failed', px)).toContain('grayscale(1)')
      // Waiting: faded, and only the eyes move.
      expect(sprite(role, 'planned', px)).toContain('opacity=".5"')
      expect(sprite(role, 'planned', px)).not.toContain('animation:bob')
    }
    // Same inputs, same markup: a redraw never restarts the animation.
    expect(sprite(role, 'running')).toBe(sprite(role, 'running'))
  }
})

test('the band paints its bar: a small Clawd with a roller at the end of the fill, light running behind it', () => {
  const half = bandSvg(400, 0.5, 'artist')
  expect(half).toContain(`height="${BAND_H}"`)
  expect(half).toContain('#e06c9f') // the working role's colour
  expect(half).toContain('<rect y="14" width="200"') // half of 400 is filled
  expect(half).toContain('animation:sw') // the light
  expect(half).toContain('prefers-reduced-motion')
  // The bar moves in whole percents, so small steps do not redraw it.
  expect(bandSvg(400, 0.501, 'artist')).toBe(half)
  expect(bandSvg(400, 0.52, 'artist')).not.toBe(half)
  // At the very start there is nothing to shine yet.
  expect(bandSvg(400, 0, 'tester')).not.toContain('animation:sw 1')
  // A plain bar shines only while live.
  expect(barSvg(300, 0.4, '#4caf7d', true)).toContain('animation:sw')
  expect(barSvg(300, 0.4, '#4caf7d')).not.toContain('animation')
})
