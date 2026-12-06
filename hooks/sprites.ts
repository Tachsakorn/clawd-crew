// The six Clawd characters, drawn as pixel art: one SVG per role and state.
// Our own drawings. A sprite's source depends only on (role, state), so the
// panel can redraw its words every second without restarting the animation.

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

// The bar and the role's name take this colour.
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

const BODY_PX: readonly Px[] = [
  [3, 5, 12, 8, BODY],
  [3, 12, 12, 1, SHADE],
  [1, 8, 2, 2, BODY],
  [15, 8, 2, 2, BODY],
  [5, 7, 1, 2, EYE],
  [12, 7, 1, 2, EYE],
]
// Two leg frames; a running Clawd alternates them.
const LEGS_A: readonly Px[] = [
  [4, 13, 1, 2, BODY],
  [7, 13, 1, 1, BODY],
  [10, 13, 1, 2, BODY],
  [13, 13, 1, 1, BODY],
]
const LEGS_B: readonly Px[] = [
  [4, 13, 1, 1, BODY],
  [7, 13, 1, 2, BODY],
  [10, 13, 1, 1, BODY],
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

const rects = (list: readonly Px[], px: number): string =>
  list.map(([x, y, w, h, c]) => `<rect x="${x * px}" y="${y * px}" width="${w * px}" height="${h * px}" fill="${c}"/>`).join('')

// Each prop moves its own way: a nod, a sweep, a dab, a flicker, a swirl, a scratch.
const PROP_MOVE: Record<Role, string> = {
  planner: '0%,100%{transform:translate(0,0)}50%{transform:translate(0,-P)}',
  detective: '0%,100%{transform:translate(0,0)}25%{transform:translate(-P,0)}75%{transform:translate(0,-P)}',
  artist: '0%,100%{transform:translate(0,0)}33%{transform:translate(0,-P)}66%{transform:translate(P,0)}',
  developer: '0%,100%{opacity:1}50%{opacity:.82}',
  tester: '0%,100%{transform:translate(0,0)}50%{transform:translate(0,-P)}',
  writer: '0%,100%{transform:translate(0,0)}25%{transform:translate(-P,P)}75%{transform:translate(P,0)}',
}

/**
 * The SVG of one Clawd. `px` is the size of one pixel of the drawing, in CSS
 * pixels: 3 gives a sprite of 69 by 48.
 */
export function sprite(role: Role, state: SpriteState, px = 3): string {
  const W = GRID_W * px
  const H = GRID_H * px
  const isRunning = state === 'running'
  const move = PROP_MOVE[role].replace(/P/g, `${px}px`)
  const css = isRunning
    ? `<style>
.b{animation:bob .7s steps(1) infinite}
.p{animation:prop 1.1s steps(1) infinite}
.la{animation:la .7s steps(1) infinite}
.lb{animation:lb .7s steps(1) infinite}
@keyframes bob{0%,100%{transform:translate(0,0)}50%{transform:translate(0,-${px}px)}}
@keyframes prop{${move}}
@keyframes la{0%,100%{opacity:1}50%{opacity:0}}
@keyframes lb{0%,100%{opacity:0}50%{opacity:1}}
@media (prefers-reduced-motion:reduce){.b,.p,.la,.lb{animation:none}.lb{opacity:0}}
</style>`
    : ''
  const dim = state === 'planned' ? ' opacity=".4"' : state === 'failed' ? ' opacity=".55" style="filter:grayscale(1)"' : ''

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" shape-rendering="crispEdges">${css}<g${dim}><g class="b">${rects(BODY_PX, px)}${rects(HAT[role], px)}</g><g class="la">${rects(LEGS_A, px)}</g><g class="lb" opacity="0">${rects(LEGS_B, px)}</g><g class="p">${rects(PROP[role], px)}</g></g></svg>`
}

export const SPRITE_W = (px = 3): number => GRID_W * px
export const SPRITE_H = (px = 3): number => GRID_H * px
