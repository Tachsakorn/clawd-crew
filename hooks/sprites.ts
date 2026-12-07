// The six Clawd characters, drawn as pixel art in the classic Clawd shape: one
// SVG per role and state. Our own drawings. A sprite's source depends only on
// (role, state, size), so the panel can redraw its words every second without
// restarting the animation. States are shown by movement, not by a new face:
// a working Clawd walks and works its prop, a finished one hops, a failed one
// shakes and greys out, a waiting one stands faded and blinks now and then.
//
// Also here: the bars, and the band's bar with a small Clawd painting it.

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

// One pixel: x, y, width, height on the grid, and its colour.
type Px = readonly [number, number, number, number, string]

const GRID_W = 23
const GRID_H = 16
const BODY = '#d97757'
const SHADE = '#b85f43'
const EYE = '#2b1a14'
// Drawn around props only, so a white prop still reads on a light panel.
const OUTLINE = '#3b2b24'

const BODY_PX: readonly Px[] = [
  [3, 5, 12, 8, BODY],
  [3, 12, 12, 1, SHADE],
  [1, 8, 2, 2, BODY],
  [15, 8, 2, 2, BODY],
]
const EYES_PX: readonly Px[] = [
  [5, 7, 1, 2, EYE],
  [12, 7, 1, 2, EYE],
]
// Two leg frames; a walking Clawd alternates them.
const LEGS_A: readonly Px[] = [
  [4, 13, 1, 2, BODY],
  [7, 13, 1, 1, BODY],
  [10, 13, 1, 2, BODY],
  [13, 13, 1, 1, BODY],
]
// Frame B is shown while the body is up a pixel, so its legs start a row higher and stay attached.
const LEGS_B: readonly Px[] = [
  [4, 12, 1, 2, BODY],
  [7, 12, 1, 3, BODY],
  [10, 12, 1, 2, BODY],
  [13, 12, 1, 3, BODY],
]
const LEGS_STILL: readonly Px[] = [
  [4, 13, 1, 2, BODY],
  [7, 13, 1, 2, BODY],
  [10, 13, 1, 2, BODY],
  [13, 13, 1, 2, BODY],
]

const HAT: Record<Role, readonly Px[]> = {
  // Blue cap with a visor.
  planner: [
    [5, 2, 8, 1, '#5b8def'],
    [4, 3, 10, 2, '#5b8def'],
    [4, 4, 13, 1, '#3d6bc7'],
    [8, 3, 2, 1, '#ffffff'],
  ],
  // Brown deerstalker with two brims.
  detective: [
    [6, 2, 6, 1, '#8a6238'],
    [4, 3, 10, 2, '#a5773f'],
    [2, 4, 3, 1, '#8a6238'],
    [13, 4, 3, 1, '#8a6238'],
    [8, 1, 2, 1, '#8a6238'],
    [6, 3, 1, 1, '#c8963e'],
    [9, 3, 1, 1, '#c8963e'],
    [12, 3, 1, 1, '#c8963e'],
  ],
  // Tilted beret.
  artist: [
    [6, 2, 9, 1, '#d1487f'],
    [4, 3, 12, 2, '#e06c9f'],
    [10, 1, 1, 1, '#d1487f'],
  ],
  // Headphones.
  developer: [
    [4, 3, 10, 1, '#3a4048'],
    [3, 4, 1, 1, '#3a4048'],
    [14, 4, 1, 1, '#3a4048'],
    [2, 5, 2, 4, '#3a4048'],
    [14, 5, 2, 4, '#3a4048'],
    [2, 6, 1, 2, '#4caf7d'],
    [15, 6, 1, 2, '#4caf7d'],
  ],
  // Yellow hard hat and safety goggles.
  tester: [
    [6, 2, 6, 1, '#f2c230'],
    [4, 3, 10, 2, '#f2c230'],
    [3, 4, 12, 1, '#d9a81a'],
    [8, 2, 2, 2, '#ffe27a'],
    [4, 6, 3, 1, '#3fb6c6'],
    [4, 9, 3, 1, '#3fb6c6'],
    [4, 7, 1, 2, '#3fb6c6'],
    [6, 7, 1, 2, '#3fb6c6'],
    [11, 6, 3, 1, '#3fb6c6'],
    [11, 9, 3, 1, '#3fb6c6'],
    [11, 7, 1, 2, '#3fb6c6'],
    [13, 7, 1, 2, '#3fb6c6'],
    [7, 7, 4, 1, '#2c8f9c'],
  ],
  // Mortarboard with a gold tassel.
  writer: [
    [3, 3, 12, 1, '#6d4fc2'],
    [5, 4, 8, 1, '#9b7ede'],
    [8, 2, 2, 1, '#6d4fc2'],
    [14, 4, 1, 2, '#e8b93a'],
  ],
}

const PROP: Record<Role, readonly Px[]> = {
  // Clipboard.
  planner: [
    [18, 6, 4, 6, '#ece6d8'],
    [19, 5, 2, 1, '#8c8f94'],
    [19, 7, 2, 1, '#5b8def'],
    [19, 9, 2, 1, '#9aa0a8'],
    [19, 10, 1, 1, '#9aa0a8'],
  ],
  // Magnifying glass.
  detective: [
    [18, 3, 3, 1, '#c9ced6'],
    [18, 7, 3, 1, '#c9ced6'],
    [17, 4, 1, 3, '#c9ced6'],
    [21, 4, 1, 3, '#c9ced6'],
    [18, 4, 3, 3, '#9fd3ff'],
    [19, 4, 1, 1, '#e6f5ff'],
    [18, 8, 1, 3, '#8a6238'],
  ],
  // Paint brush with a wet tip.
  artist: [
    [18, 3, 2, 2, '#e06c9f'],
    [18, 2, 1, 1, '#e06c9f'],
    [18, 5, 2, 1, '#c9ced6'],
    [18, 6, 1, 5, '#b98b56'],
    [21, 9, 1, 1, '#5b8def'],
    [20, 11, 1, 1, '#f2c230'],
  ],
  // Laptop.
  developer: [
    [17, 5, 6, 4, '#2d333b'],
    [18, 6, 2, 1, '#4caf7d'],
    [18, 7, 3, 1, '#5b8def'],
    [21, 6, 1, 1, '#e06c9f'],
    [16, 9, 7, 1, '#9aa3ad'],
  ],
  // Flask of something green.
  tester: [
    [19, 3, 2, 3, '#dfe7ee'],
    [18, 6, 4, 1, '#dfe7ee'],
    [17, 7, 6, 4, '#dfe7ee'],
    [18, 8, 4, 2, '#58c27d'],
    [20, 7, 1, 1, '#58c27d'],
    [19, 2, 1, 1, '#58c27d'],
  ],
  // Quill pen.
  writer: [
    [20, 2, 2, 2, '#f2efe6'],
    [19, 3, 2, 3, '#f2efe6'],
    [18, 5, 2, 2, '#dcd6c6'],
    [18, 7, 1, 3, '#8c8f94'],
    [17, 10, 1, 1, '#2b1a14'],
  ],
}

const rects = (list: readonly Px[], px: number, dx = 0, dy = 0): string =>
  list
    .map(([x, y, w, h, c]) => `<rect x="${(x + dx) * px}" y="${(y + dy) * px}" width="${w * px}" height="${h * px}" fill="${c}"/>`)
    .join('')

// The cells around a shape that are not part of it: its one-pixel outline.
const outlineOf = (list: readonly Px[], isClipped = true): Px[] => {
  const on = new Set<string>()
  for (const [x, y, w, h] of list) for (let i = 0; i < w; i++) for (let j = 0; j < h; j++) on.add(`${x + i},${y + j}`)
  const out: Px[] = []
  const seen = new Set<string>()
  for (const cell of on) {
    const [x, y] = cell.split(',').map(Number) as [number, number]
    for (const [nx, ny] of [
      [x + 1, y],
      [x - 1, y],
      [x, y + 1],
      [x, y - 1],
    ] as const) {
      const key = `${nx},${ny}`
      if (on.has(key) || seen.has(key)) continue
      if (isClipped && (nx < 0 || ny < 0 || nx >= GRID_W || ny >= GRID_H)) continue
      seen.add(key)
      out.push([nx, ny, 1, 1, OUTLINE])
    }
  }
  return out
}

// Each prop moves its own way: a nod, a sweep, a dab, a flicker, a swirl, a scratch.
const PROP_MOVE: Record<Role, string> = {
  planner: '0%,100%{transform:translate(0,0)}50%{transform:translate(0,-P)}',
  detective: '0%,100%{transform:translate(0,0)}25%{transform:translate(-P,0)}75%{transform:translate(0,-P)}',
  artist: '0%,100%{transform:translate(0,0)}33%{transform:translate(0,-P)}66%{transform:translate(P,0)}',
  developer: '0%,100%{opacity:1}50%{opacity:.82}',
  tester: '0%,100%{transform:translate(0,0)}50%{transform:translate(0,-P)}',
  writer: '0%,100%{transform:translate(0,0)}25%{transform:translate(-P,P)}75%{transform:translate(P,0)}',
}

// A blink: the eyes go for a moment near the end of each cycle.
const BLINK = '@keyframes blink{0%,92%,100%{opacity:1}94%,98%{opacity:0}}'
const REDUCED = (classes: string) => `@media (prefers-reduced-motion:reduce){${classes}{animation:none}.lb{opacity:0}}`

const css = (role: Role, state: SpriteState, px: number): string => {
  const P = `${px}px`
  switch (state) {
    case 'running':
      return `.b{animation:bob .7s steps(1) infinite}
.p{animation:prop 1.1s steps(1) infinite}
.la{animation:la .7s steps(1) infinite}
.lb{animation:lb .7s steps(1) infinite}
.e{animation:blink 3.2s steps(1) infinite}
@keyframes bob{0%,100%{transform:translate(0,0)}50%{transform:translate(0,-${P})}}
@keyframes prop{${PROP_MOVE[role].replace(/P/g, P)}}
@keyframes la{0%,100%{opacity:1}50%{opacity:0}}
@keyframes lb{0%,100%{opacity:0}50%{opacity:1}}
${BLINK}
${REDUCED('.b,.p,.la,.lb,.e')}`
    // Two hops, then still.
    case 'done':
      return `.j{animation:hop .5s steps(4) 2}
@keyframes hop{0%,100%{transform:translate(0,0)}25%{transform:translate(0,-${px * 2}px)}50%{transform:translate(0,-${px * 3}px)}75%{transform:translate(0,-${px}px)}}
${REDUCED('.j')}`
    // A shake, then still and grey.
    case 'failed':
      return `.j{animation:shake .6s steps(1) 1}
@keyframes shake{0%,50%,100%{transform:translate(0,0)}25%{transform:translate(-${P},0)}75%{transform:translate(${P},0)}}
${REDUCED('.j')}`
    // Faded, blinking now and then; the six roles blink out of step.
    case 'planned':
      return `.e{animation:blink 4.5s steps(1) infinite;animation-delay:-${ROLES.indexOf(role) * 0.7}s}
${BLINK}
${REDUCED('.e')}`
  }
}

/**
 * The SVG of one Clawd. `px` is the size of one pixel of the drawing, in CSS
 * pixels: 4 gives a sprite of 92 by 64, 2 one of 46 by 32.
 */
export function sprite(role: Role, state: SpriteState, px = 3): string {
  const W = GRID_W * px
  const H = GRID_H * px
  const prop = PROP[role]
  const propLayer = rects([...outlineOf(prop), ...prop], px)
  const look = state === 'planned' ? ' opacity=".5"' : state === 'failed' ? ' opacity=".6" style="filter:grayscale(1)"' : ''
  const legs =
    state === 'running'
      ? `<g class="la">${rects(LEGS_A, px)}</g><g class="lb" opacity="0">${rects(LEGS_B, px)}</g>`
      : rects(LEGS_STILL, px)
  const body = `${rects(BODY_PX, px)}<g class="e">${rects(EYES_PX, px)}</g>${rects(HAT[role], px)}`
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" shape-rendering="crispEdges"><style>${css(role, state, px)}</style><g${look}><g class="j"><g class="p">${propLayer}</g><g class="b">${body}</g>${legs}</g></g></svg>`
}

export const SPRITE_W = (px = 3): number => GRID_W * px
export const SPRITE_H = (px = 3): number => GRID_H * px

// --- bars

const clamp01 = (n: number): number => Math.min(1, Math.max(0, Number.isFinite(n) ? n : 0))

// The fill moves in whole percents, so the markup, and with it the animation, changes
// only when the bar visibly grows.
const step = (ratio: number): number => Math.round(clamp01(ratio) * 100) / 100

// A soft band of light that runs left to right across the filled part.
const sweep = (fill: number, y: number, h: number, id: string): string => {
  if (fill < 8) return ''
  const w = Math.max(16, Math.round(fill / 4))
  return `<defs><clipPath id="${id}"><rect x="0" y="${y}" width="${fill}" height="${h}" rx="${h / 2}"/></clipPath><linearGradient id="${id}g" x1="0" x2="1" y1="0" y2="0"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#fff" stop-opacity=".55"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient></defs><g clip-path="url(#${id})"><rect class="sw" x="${-w}" y="${y}" width="${w}" height="${h}" fill="url(#${id}g)"/></g>`
}
const sweepCss = (fill: number, w: number): string =>
  `.sw{animation:sw 1.8s linear infinite}@keyframes sw{0%{transform:translate(0,0)}100%{transform:translate(${fill + w}px,0)}}@media (prefers-reduced-motion:reduce){.sw{animation:none;opacity:0}}`

/** A rounded bar, 6 high. With `isLive`, light runs across its filled part. */
export function barSvg(width: number, ratio: number, color: string, isLive = false): string {
  const w = Math.max(40, Math.round(width))
  const fill = Math.round(w * step(ratio))
  const light = isLive ? sweep(fill, 0, 6, 'b') : ''
  const style = isLive && light ? `<style>${sweepCss(fill, Math.max(16, Math.round(fill / 4)))}</style>` : ''
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="6" viewBox="0 0 ${w} 6">${style}<rect width="${w}" height="6" rx="3" fill="#888" fill-opacity=".28"/>${fill > 0 ? `<rect width="${Math.max(6, fill)}" height="6" rx="3" fill="${color}"/>` : ''}${light}</svg>`
}

export const BAND_H = 20

// The small painter: a classic Clawd, one CSS pixel to a grid pixel, in the role's hat,
// pushing a paint roller whose trail is the filled part of the bar.
const PAINTER_LEGS_A: readonly Px[] = LEGS_A
const PAINTER_LEGS_B: readonly Px[] = LEGS_B

/**
 * The band's bar: the track and fill at the foot, light running across the fill,
 * and a small Clawd in the working role's hat rolling paint along it.
 */
export function bandSvg(width: number, ratio: number, role: Role): string {
  const w = Math.max(120, Math.round(width))
  const color = ROLE_COLOR[role]
  const barY = BAND_H - 6
  const fill = Math.round(w * step(ratio))
  // The roller sits at the end of the fill; the painter walks just behind it.
  const rollerX = Math.min(w - 6, Math.max(18, fill - 3))
  const clawdX = rollerX - 18
  const clawdY = barY - 15 // feet on the bar
  const handle: Px[] = [
    [17, 8, 1, 1, '#5a6068'],
    [18, 9, 1, 1, '#5a6068'],
    [19, 10, 1, 1, '#5a6068'],
  ]
  // A roller five wide, outlined so it reads against the fill, with a white stripe that turns.
  const drum: Px[] = [[19, 11, 5, 4, color]]
  const roller = (stripe: number): Px[] => [...outlineOf(drum, false), ...drum, [19 + stripe, 11, 1, 4, '#ffffff']]
  const rollerA = roller(1)
  const rollerB = roller(3)
  const g = (list: readonly Px[]) => rects(list, 1, clawdX, clawdY)
  const light = sweep(fill, barY, 6, 'bd')
  const style = `<style>
.b{animation:bob .5s steps(1) infinite}
.la,.ra{animation:la .5s steps(1) infinite}
.lb,.rb{animation:lb .5s steps(1) infinite}
@keyframes bob{0%,100%{transform:translate(0,0)}50%{transform:translate(0,-1px)}}
@keyframes la{0%,100%{opacity:1}50%{opacity:0}}
@keyframes lb{0%,100%{opacity:0}50%{opacity:1}}
${light ? sweepCss(fill, Math.max(16, Math.round(fill / 4))) : ''}
@media (prefers-reduced-motion:reduce){.b,.la,.lb,.ra,.rb{animation:none}.lb,.rb{opacity:0}}
</style>`
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${BAND_H}" viewBox="0 0 ${w} ${BAND_H}" shape-rendering="crispEdges">${style}<rect y="${barY}" width="${w}" height="6" rx="3" fill="#888" fill-opacity=".28"/>${fill > 0 ? `<rect y="${barY}" width="${Math.max(6, fill)}" height="6" rx="3" fill="${color}"/>` : ''}${light}<g class="b">${g(BODY_PX)}${g(EYES_PX)}${g(HAT[role])}${g(handle)}</g><g class="la">${g(PAINTER_LEGS_A)}</g><g class="lb" opacity="0">${g(PAINTER_LEGS_B)}</g><g class="ra">${g(rollerA)}</g><g class="rb" opacity="0">${g(rollerB)}</g></svg>`
}
