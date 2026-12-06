export type Role = 'planner' | 'detective' | 'artist' | 'developer' | 'tester' | 'writer'

export type TaskStatus = 'planned' | 'running' | 'done' | 'failed'

export type Task = {
  title: string
  role: Role
  /** Claude's own guess, in seconds. */
  guessSec: number
  /** The guess corrected by how past pieces of this role really went. */
  estSec: number
  status: TaskStatus
  startedAt?: number
  endedAt?: number
  /** The 5-hour window's percent used when the piece started and ended. */
  pctStart?: number
  pctEnd?: number
  /** The session's estimated cost when the piece started and ended: what its share is worked out from. */
  usdStart?: number
  usdEnd?: number
  tokens: number
  note?: string
}

export type Job = {
  title: string
  tasks: Task[]
  startedAt: number
  endedAt?: number
  pctStart?: number
  /** The latest reading of the 5-hour window; absent off a subscription. */
  pctNow?: number
  usdStart?: number
  usdNow?: number
  /** Learned: estimated dollars of work that move the 5-hour window one point. */
  usdPerPoint?: number
  /** How many times the model has reported to the panel in this job. */
  reports: number
}

declare module 'claude-code' {
  interface PluginState {
    'clawd-crew': {
      job: Shaped<Job | null>
      now: number
    }
  }
}
