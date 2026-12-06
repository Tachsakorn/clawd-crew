// The six Clawd characters, drawn as pixel art: one SVG per role and state.
// Our own drawings. A sprite's source depends only on (role, state, size), so
// the panel can redraw its words every second without restarting the animation.
//
// Each picture is put together from layers on a 40 by 28 grid: the prop, the
// body, the face, the hat, the arms, the legs and an effect. Every drawn shape
// then gets a dark one-pixel outline, so white props still read on a light
// panel and nothing depends on knowing the app's theme.

import type { Role } from '../types'
export type { Role }
export type SpriteState = 'planned' | 'running' | 'done' | 'failed'

export const ROLES: readonly Role[] = ['planner', 'detective', 'artist', 'developer', 'tester', 'writer']

export const ROLE_NAME: Record<Role, string> = {
  planner: 'Clawd Planner',
  detective: 'Clawd Detective',
  artist: 'Clawd Artist',
  developer: 'Clawd Developer',
  tester: 'Clawd Tester',
  writer: 'Clawd Writer',
}

// The role's bar takes this colour. Mid tones, so a bar reads on light and dark.
export const ROLE_COLOR: Record<Role, string> = {
  planner: '#5b8def',
  detective: '#c8963e',
  artist: '#e06c9f',
  developer: '#4caf7d',
  tester: '#3fb6c6',
  writer: '#9b7ede',
}

const GRID_W = 40
const GRID_H = 28
const OUTLINE = '#3b2b24'

// One letter, one colour. '.' is empty.
const PALETTE: Record<string, string> = {
  o: '#d97757', // body
  s: '#b85f43', // body shade
  e: '#2b1a14', // eyes, ink
  w: '#ffffff',
  k: '#f0a08a', // blush
  m: '#8a2f22', // mouth
  t: '#5bb8f0', // tear, rain
  b: '#5b8def',
  B: '#3d6bc7',
  d: '#a5773f',
  D: '#7a5530',
  p: '#e06c9f',
  P: '#f59bc1',
  h: '#3a4048',
  H: '#23282e',
  g: '#4caf7d',
  y: '#f2c230',
  Y: '#d9a81a',
  c: '#9fe3ec',
  C: '#2c8f9c',
  u: '#6d4fc2',
  U: '#9b7ede',
  q: '#e8b93a',
  K: '#8c8f94',
  W: '#f4f1ea',
  L: '#bfe6ff',
  R: '#9aa3ad',
  n: '#8a6238',
  G: '#2fa866',
  r: '#e0524f',
  l: '#6f7680',
  x: '#1f2329',
  z: '#ffd34d',
  a: '#7d8691',
  A: '#a9b1ba',
}

type Art = readonly string[]
type Layer = { art: Art; x: number; y: number }
type Grid = (string | undefined)[][]

const put = (grid: Grid, { art, x, y }: Layer): void => {
  art.forEach((line, dy) => {
    ;[...line].forEach((ch, dx) => {
      const gx = x + dx
      const gy = y + dy
      if (ch === '.' || gx < 0 || gy < 0 || gx >= GRID_W || gy >= GRID_H) return
      grid[gy]![gx] = PALETTE[ch] ?? OUTLINE
    })
  })
}

// Empty cells that touch a drawn cell side-on become the outline.
const outline = (grid: Grid): void => {
  const filled = grid.map(row => row.map(c => c !== undefined))
  for (let y = 0; y < GRID_H; y++) {
    for (let x = 0; x < GRID_W; x++) {
      if (filled[y]![x]) continue
      const near = [filled[y - 1]?.[x], filled[y + 1]?.[x], filled[y]?.[x - 1], filled[y]?.[x + 1]].some(Boolean)
      if (near) grid[y]![x] = OUTLINE
    }
  }
}

// --- the body, standing with its top-left at (9, 12); 20 wide, 12 tall.

const BX = 9
const BY = 12

const BODY: Art = [
  '.oooooooooooooooooo.',
  'oooooooooooooooooooo',
  'oooooooooooooooooooo',
  'oooooooooooooooooooo',
  'oooooooooooooooooooo',
  'oooooooooooooooooooo',
  'oooooooooooooooooooo',
  'oooooooooooooooooooo',
  'oooooooooooooooooooo',
  'oooooooooooooooooooo',
  'oooooooooooooooooooo',
  'ssssssssssssssssssss',
]

type Face = 'calm' | 'focus' | 'happy' | 'sad'
// Positions are from the body's top-left.
const FACE: Record<Face, readonly [Art, number, number][]> = {
  calm: [
    [['eee'], 4, 4],
    [['eee'], 13, 4],
    [['e..e', '.ee.'], 8, 7],
  ],
  focus: [
    [['ew', 'ee', 'ee'], 6, 3],
    [['ew', 'ee', 'ee'], 14, 3],
  ],
  happy: [
    [['.ee.', 'e..e'], 4, 3],
    [['.ee.', 'e..e'], 12, 3],
    [['e..e', '.mm.'], 8, 7],
    [['kk'], 2, 6],
    [['kk'], 16, 6],
  ],
  sad: [
    [['ee', 'ee'], 5, 4],
    [['ee', 'ee'], 13, 4],
    [['t', 't'], 5, 6],
    [['.mm.', 'm..m'], 8, 8],
  ],
}

const HAT: Record<Role, Layer> = {
  // Blue cap, the visor to the right.
  planner: {
    x: 1,
    y: -4,
    art: ['....bbbbbbbbbb....', '..bbbbbbwwbbbbbb..', '.bbbbbbbwwbbbbbbb.', 'BBBBBBBBBBBBBBBBBBBBBB'],
  },
  // Deerstalker with ear flaps.
  detective: {
    x: 0,
    y: -5,
    art: [
      '.....dddddddddd.....',
      '...dDddDddDddDddd...',
      '..ddddddddddddddddd.',
      'DDDDDDDDDDDDDDDDDDDD',
      'DD................DD',
      'DD................DD',
    ],
  },
  // Beret, tipped over one side.
  artist: {
    x: 1,
    y: -4,
    art: ['..........p.......', '...pppppppppppp...', '.pppppPPpppppppppp.', 'pppppppppppppppppppp'],
  },
  // Headphones.
  developer: {
    x: -2,
    y: -2,
    art: [
      '...hhhhhhhhhhhhhhhhhh...',
      '..h..................h..',
      '.h....................h.',
      'HH....................HH',
      'Hg....................gH',
      'Hg....................gH',
      'HH....................HH',
    ],
  },
  // Hard hat with goggles pushed up on it.
  tester: {
    x: 0,
    y: -5,
    art: [
      '.......yyyyyy.......',
      '.....yyyYYyyyyy.....',
      '....CccCyyyyCccC....',
      '...yCccCyyyyCccCy...',
      'YYYYYYYYYYYYYYYYYYYY',
    ],
  },
  // Mortarboard with a gold tassel.
  writer: {
    x: -1,
    y: -5,
    art: [
      '..........uu..........',
      '.....uuuuuuuuuuuu.....',
      'uuuuuuuuuuuuuuuuuuuuuu',
      '....UUUUUUUUUUUUUU..q.',
      '....UUUUUUUUUUUUUU..q.',
      '....................q.',
      '...................qqq',
    ],
  },
}

type Arms = 'down' | 'up' | 'hold' | 'reach' | 'type' | 'tap'
const ARMS: Record<Arms, readonly [Art, number, number][]> = {
  down: [
    [['oo', 'oo'], -2, 6],
    [['oo', 'oo'], 20, 6],
  ],
  up: [
    [['oo', 'oo', 'oo', 'oo', 'oo'], -2, -2],
    [['oo', 'oo', 'oo', 'oo', 'oo'], 20, -2],
  ],
  hold: [
    [['oo', 'oo'], -2, 6],
    [['ooo', 'ooo'], 20, 5],
  ],
  reach: [
    [['oo', 'oo'], -2, 6],
    [['ooo', 'ooo'], 20, 4],
  ],
  type: [
    [['oo', 'oo'], -2, 6],
    [['oo', 'oo'], 20, 8],
  ],
  tap: [
    [['oo', 'oo'], -2, 6],
    [['oo', 'oo'], 20, 7],
  ],
}

// Legs from the body's top-left. A walking frame lifts the body one pixel and lengthens one pair.
const LEGS_STAND: Art = ['..oo..oo....oo..oo..', '..oo..oo....oo..oo..', '..oo..oo....oo..oo..']
const LEGS_STEP: Art = [
  '..oo..oo....oo..oo..',
  '..oo..oo....oo..oo..',
  '..oo..oo....oo..oo..',
  '..oo........oo......',
]
const FEET_SIT: Art = ['ooo....................ooo']

// --- props, on the grid itself; `b` is the second frame of a working Clawd.

type Prop = { a: Layer[]; b: Layer[]; arms: [Arms, Arms] }

const easelLegs = (x: number, y: number, rows: number): Layer => ({
  x,
  y,
  art: Array.from({ length: rows }, (_, i) => (i < rows / 2 ? '.n...n.' : 'n.....n')),
})

const PROP: Record<Role, Prop> = {
  // A whiteboard with a small plan; one box turns green.
  planner: (() => {
    const board = (last: string): Layer => ({
      x: 31,
      y: 9,
      art: ['KKKKKKKKK', 'KWWWWWWWK', 'KWbbllGWK', 'KWbbWWGWK', 'KWWWWlWWK', 'KWWWWlWWK', `KWWW${last}WWK`, `KWWW${last}WWK`, 'KKKKKKKKK'],
    })
    const stand: Layer = { x: 31, y: 18, art: [...Array(8).fill('....n....'), '..nnnnn..'] }
    return { a: [board('rr'), stand], b: [board('GG'), stand], arms: ['hold', 'reach'] }
  })(),
  // A magnifying glass, swept across.
  detective: (() => {
    const glass = (dx: number, dy: number, glint: number): Layer[] => [
      {
        x: 32 + dx,
        y: 7 + dy,
        art: ['.RRRRR.', `RL${glint === 0 ? 'w' : 'L'}LLLR`, `RLLL${glint === 1 ? 'w' : 'L'}LR`, 'RLLLLLR', 'RLLLLLR', 'RLLLLLR', '.RRRRR.'],
      },
      { x: 31 + dx, y: 14 + dy, art: ['.n', 'n.'] },
      { x: 30 + dx, y: 16 + dy, art: ['n'] },
    ]
    return { a: glass(0, 0, 0), b: glass(1, -1, 1), arms: ['hold', 'reach'] }
  })(),
  // An easel; the brush dabs and a sun appears.
  artist: (() => {
    const canvas = (sun: boolean): Layer => ({
      x: 33,
      y: 9,
      art: ['nnnnnnn', `nWWbb${sun ? 'y' : 'W'}n`, 'nWbbbWn', 'nWWWWWn', 'nWgggWn', 'nWgggWn', 'nnnnnnn'],
    })
    const legs = easelLegs(33, 16, 11)
    return {
      a: [canvas(false), legs, { x: 31, y: 14, art: ['..p', '.K.', 'n..'] }],
      b: [canvas(true), legs, { x: 31, y: 13, art: ['..p', '.K.', 'n..'] }],
      arms: ['hold', 'reach'],
    }
  })(),
  // A laptop on a small desk; the code scrolls.
  developer: (() => {
    const desk: Layer = { x: 30, y: 21, art: ['nnnnnnnnnn', '.n......n.', '.n......n.', '.n......n.', '.n......n.', '.n......n.'] }
    const base: Layer = { x: 30, y: 20, art: ['RRRRRRRRRR'] }
    const screen = (rows: string[]): Layer => ({ x: 31, y: 14, art: ['hhhhhhhh', ...rows.map(r => `h${r}h`), 'hhhhhhhh'] })
    return {
      a: [desk, base, screen(['xxxxxx', 'ggxbxx', 'xbbbxx', 'xxgpxx'])],
      b: [desk, base, screen(['ggxbxx', 'xbbbxx', 'xxgpgx', 'xwxxxx'])],
      arms: ['type', 'tap'],
    }
  })(),
  // A clipboard checklist; the last box gets its tick.
  tester: (() => {
    const board = (last: string): Layer => ({
      x: 31,
      y: 8,
      art: ['..KKKK..', 'nnnnnnnn', 'nWWWWWWn', 'nWGWllWn', 'nWWWWWWn', 'nWGWllWn', 'nWWWWWWn', `nW${last}WllWn`, 'nWWWWWWn', 'nnnnnnnn'],
    })
    return { a: [board('K')], b: [board('G')], arms: ['hold', 'hold'] }
  })(),
  // A sheet on a desk; the quill writes along the line.
  writer: (() => {
    const desk: Layer = { x: 30, y: 21, art: ['nnnnnnnnnn', '.n......n.', '.n......n.', '.n......n.', '.n......n.', '.n......n.'] }
    const sheet = (line: string): Layer => ({ x: 31, y: 15, art: ['WWWWWWWW', 'WllllllW', 'WWWWWWWW', 'WlllllWW', 'WWWWWWWW', `W${line}W`] })
    const quill = (x: number): Layer => ({ x, y: 13, art: ['....U', '..UUU', '.UUU.', '.K...', 'K....', 'e....'] })
    return {
      a: [desk, sheet('llWWWW'), quill(33)],
      b: [desk, sheet('llllWW'), quill(35)],
      arms: ['type', 'tap'],
    }
  })(),
}

const SPARKLES: Layer[] = [
  { x: 2, y: 3, art: ['.z.', 'zzz', '.z.'] },
  { x: 24, y: 1, art: ['.z.', 'zzz', '.z.'] },
  { x: 6, y: 9, art: ['z'] },
  { x: 30, y: 4, art: ['z'] },
]
const CLOUD: Layer[] = [
  { x: 13, y: 0, art: ['...aaaa....', '.aaAAAAaaa.', 'aaaaaaaaaaa'] },
  { x: 15, y: 4, art: ['t...t...t'] },
  { x: 17, y: 5, art: ['t...t'] },
]
const BUBBLE: Layer = { x: 24, y: 2, art: ['.WWWWWW.', 'WWKWKWKW', '.WWWWWW.', '.W......'] }

type Pose = { lift: number; legs: Art | null; face: Face; arms: Arms; prop: Layer[]; extra: Layer[] }

const draw = (role: Role, pose: Pose): Grid => {
  const grid: Grid = Array.from({ length: GRID_H }, () => Array<string | undefined>(GRID_W).fill(undefined))
  const bx = BX
  const by = BY + pose.lift
  for (const layer of pose.prop) put(grid, layer)
  if (pose.legs) put(grid, { art: pose.legs, x: bx, y: by + 12 })
  else put(grid, { art: FEET_SIT, x: bx - 3, y: by + 11 })
  put(grid, { art: BODY, x: bx, y: by })
  for (const [art, x, y] of FACE[pose.face]) put(grid, { art, x: bx + x, y: by + y })
  const hat = HAT[role]
  put(grid, { art: hat.art, x: bx + hat.x, y: by + hat.y })
  for (const [art, x, y] of ARMS[pose.arms]) put(grid, { art, x: bx + x, y: by + y })
  for (const layer of pose.extra) put(grid, layer)
  outline(grid)
  return grid
}

// Runs of one colour along a row become one rect, which keeps the markup small.
const rects = (grid: Grid, px: number): string => {
  let out = ''
  grid.forEach((row, y) => {
    let x = 0
    while (x < GRID_W) {
      const c = row[x]
      if (!c) {
        x++
        continue
      }
      let end = x + 1
      while (end < GRID_W && row[end] === c) end++
      out += `<rect x="${x * px}" y="${y * px}" width="${(end - x) * px}" height="${px}" fill="${c}"/>`
      x = end
    }
  })
  return out
}

const poses = (role: Role, state: SpriteState): Pose[] => {
  const prop = PROP[role]
  switch (state) {
    case 'running':
      return [
        { lift: 0, legs: LEGS_STAND, face: 'focus', arms: prop.arms[0], prop: prop.a, extra: [] },
        { lift: -1, legs: LEGS_STEP, face: 'focus', arms: prop.arms[1], prop: prop.b, extra: [] },
      ]
    case 'done':
      return [{ lift: 0, legs: LEGS_STAND, face: 'happy', arms: 'up', prop: prop.b, extra: SPARKLES }]
    case 'failed':
      return [{ lift: 0, legs: LEGS_STAND, face: 'sad', arms: 'down', prop: prop.a, extra: CLOUD }]
    case 'planned':
      return [{ lift: 2, legs: null, face: 'calm', arms: 'down', prop: prop.a, extra: [BUBBLE] }]
  }
}

/**
 * The SVG of one Clawd. `px` is the size of one pixel of the drawing, in CSS
 * pixels: 3 gives a sprite of 120 by 84, 1 one of 40 by 28.
 */
export function sprite(role: Role, state: SpriteState, px = 3): string {
  const W = GRID_W * px
  const H = GRID_H * px
  const frames = poses(role, state).map(p => rects(draw(role, p), px))
  const dim = state === 'planned' ? ' opacity=".8"' : ''
  if (frames.length === 1) {
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" shape-rendering="crispEdges"><g${dim}>${frames[0]}</g></svg>`
  }
  const css = `<style>
.fa{animation:fa .8s steps(1) infinite}
.fb{animation:fb .8s steps(1) infinite}
@keyframes fa{0%,100%{opacity:1}50%{opacity:0}}
@keyframes fb{0%,100%{opacity:0}50%{opacity:1}}
@media (prefers-reduced-motion:reduce){.fa,.fb{animation:none}.fb{opacity:0}}
</style>`
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" shape-rendering="crispEdges">${css}<g class="fa">${frames[0]}</g><g class="fb" opacity="0">${frames[1]}</g></svg>`
}

export const SPRITE_W = (px = 3): number => GRID_W * px
export const SPRITE_H = (px = 3): number => GRID_H * px
