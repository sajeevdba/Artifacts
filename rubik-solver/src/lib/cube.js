// Cube model helpers: colors, faces, validation, plain-English moves, 3D geometry.
import Cube from 'cubejs/lib/cube.js'

// Sticker colors the user can pick. Ids are single letters.
export const COLORS = {
  W: { name: 'White', hex: '#ffffff' },
  Y: { name: 'Yellow', hex: '#ffd500' },
  R: { name: 'Red', hex: '#d0102b' },
  O: { name: 'Orange', hex: '#ff6a00' },
  G: { name: 'Green', hex: '#00a651' },
  B: { name: 'Blue', hex: '#0057d9' },
}
export const COLOR_IDS = Object.keys(COLORS)

// Kociemba facelet order used by cubejs.
export const KOCIEMBA_ORDER = ['U', 'R', 'F', 'D', 'L', 'B']

// The order we ask the user to scan, with how to hold the cube for each.
// The grid on screen always maps to cubejs's facelet layout for that face.
export const SCAN_STEPS = [
  {
    face: 'F',
    title: 'Front',
    how: 'Pick any side to be the front. Hold it facing the camera. Remember which side is on top.',
  },
  {
    face: 'R',
    title: 'Right side',
    how: 'Turn the whole cube a quarter turn to the left, so its right side now faces you. Keep the top on top.',
  },
  {
    face: 'B',
    title: 'Back',
    how: 'Turn the whole cube left again. The back now faces you. Top stays on top.',
  },
  {
    face: 'L',
    title: 'Left side',
    how: 'Turn the whole cube left once more. The left side now faces you.',
  },
  {
    face: 'U',
    title: 'Top',
    how: 'Turn left once more so the front faces you again. Then tip the top toward you so it faces the camera.',
  },
  {
    face: 'D',
    title: 'Bottom',
    how: 'Tip the cube back so the front faces you, then tip the bottom up toward you so it faces the camera.',
  },
]

export const FACE_NAMES = {
  U: 'Top',
  D: 'Bottom',
  F: 'Front',
  B: 'Back',
  L: 'Left side',
  R: 'Right side',
}

export function emptyFaces() {
  const f = {}
  for (const k of KOCIEMBA_ORDER) f[k] = Array(9).fill(null)
  return f
}

// Rotate a 3x3 grid 90 degrees clockwise.
export function rotateGrid(g) {
  const out = Array(9)
  for (let r = 0; r < 3; r++)
    for (let c = 0; c < 3; c++) out[c * 3 + (2 - r)] = g[r * 3 + c]
  return out
}

// faces: { U: [9 color ids], ... } -> map of face letter -> color id of its center
export function centerColors(faces) {
  const m = {}
  for (const k of KOCIEMBA_ORDER) m[k] = faces[k][4]
  return m
}

export function facesToString(faces) {
  const centers = centerColors(faces)
  const colorToFace = {}
  for (const k of KOCIEMBA_ORDER) colorToFace[centers[k]] = k
  return KOCIEMBA_ORDER.map((k) => faces[k].map((c) => colorToFace[c] ?? '?').join('')).join('')
}

function permParity(p) {
  let parity = 0
  const seen = Array(p.length).fill(false)
  for (let i = 0; i < p.length; i++) {
    if (seen[i]) continue
    let len = 0
    for (let j = i; !seen[j]; j = p[j]) {
      seen[j] = true
      len++
    }
    parity += len - 1
  }
  return parity % 2
}

// Facelet positions of each corner and edge, as [face, index] pairs.
const CORNERS = [
  [['U', 8], ['R', 0], ['F', 2]],
  [['U', 6], ['F', 0], ['L', 2]],
  [['U', 0], ['L', 0], ['B', 2]],
  [['U', 2], ['B', 0], ['R', 2]],
  [['D', 2], ['F', 8], ['R', 6]],
  [['D', 0], ['L', 8], ['F', 6]],
  [['D', 6], ['B', 8], ['L', 6]],
  [['D', 8], ['R', 8], ['B', 6]],
]
const EDGES = [
  [['U', 5], ['R', 1]], [['U', 7], ['F', 1]], [['U', 3], ['L', 1]], [['U', 1], ['B', 1]],
  [['D', 5], ['R', 7]], [['D', 1], ['F', 7]], [['D', 3], ['L', 7]], [['D', 7], ['B', 7]],
  [['F', 5], ['R', 3]], [['F', 3], ['L', 5]], [['B', 5], ['L', 3]], [['B', 3], ['R', 5]],
]
const ALL_CORNERS = CORNERS.flat()
const ALL_EDGES = EDGES.flat()

const sq = ([face, i]) => ({ face, i })
const sideList = (fs) => {
  const names = [...new Set(fs)].map((f) => FACE_NAMES[f])
  return names.length <= 1 ? names.join('') : names.slice(0, -1).join(', ') + ' and ' + names[names.length - 1]
}
const POS_NAMES = ['top-left', 'top-middle', 'top-right', 'middle-left', 'center', 'middle-right', 'bottom-left', 'bottom-middle', 'bottom-right']
export const squareName = (face, i) => `${FACE_NAMES[face]}, ${POS_NAMES[i]} square`

// Checks the scanned colors and explains what is wrong, where.
// Returns { ok, state, problems: [{ title, detail, squares: [{face, i}] }] }.
export function diagnoseFaces(faces) {
  const problems = []

  // 1. Unset squares
  const unset = []
  for (const k of KOCIEMBA_ORDER) faces[k].forEach((c, i) => !c && unset.push({ face: k, i }))
  if (unset.length) {
    problems.push({
      title: `Missing colors on: ${sideList(unset.map((s) => s.face))}`,
      detail: 'Tap the grey squares marked with ? and pick their colors.',
      squares: unset,
    })
    return { ok: false, problems }
  }

  // 2. Centers must all differ
  const byCenter = {}
  for (const k of KOCIEMBA_ORDER) (byCenter[faces[k][4]] ||= []).push(k)
  for (const [c, fs] of Object.entries(byCenter)) {
    if (fs.length > 1) {
      problems.push({
        title: `Same center color on ${sideList(fs)}`,
        detail: `Both centers are ${COLORS[c].name}. Every side's center square is a different color, so one of these is wrong, or the same side was scanned twice.`,
        squares: fs.map((f) => ({ face: f, i: 4 })),
      })
    }
  }

  // 3. Color counts
  const where = {}
  for (const k of KOCIEMBA_ORDER) faces[k].forEach((c, i) => (where[c] ||= []).push({ face: k, i }))
  const over = COLOR_IDS.filter((c) => (where[c]?.length || 0) > 9)
  const under = COLOR_IDS.filter((c) => (where[c]?.length || 0) < 9)
  if (over.length || under.length) {
    const fmt = (c) => `${COLORS[c].name} ${where[c]?.length || 0}`
    const parts = []
    if (over.length) parts.push(`too many ${over.map(fmt).join(', ')}`)
    if (under.length) parts.push(`too few ${under.map(fmt).join(', ')}`)
    const hint =
      over.length === 1 && under.length === 1
        ? ` Most likely a ${COLORS[under[0]].name.toLowerCase()} square was read as ${COLORS[over[0]].name.toLowerCase()}. The ${COLORS[over[0]].name.toLowerCase()} squares are highlighted.`
        : ' The colors with too many squares are highlighted.'
    problems.push({
      title: 'Each color should appear 9 times',
      detail: `Counted ${parts.join('; ')}.${hint}`,
      squares: over.flatMap((c) => where[c]).filter((s) => s.i !== 4),
    })
  }
  if (problems.length) return { ok: false, problems }

  // 4. Pieces that can't exist, or appear twice
  const centerFace = {}
  for (const k of KOCIEMBA_ORDER) centerFace[faces[k][4]] = k
  const OPP = { U: 'D', D: 'U', L: 'R', R: 'L', F: 'B', B: 'F' }
  const pieceKey = (pos) => pos.map((p) => centerFace[faces[p[0]][p[1]]]).sort().join('')
  const validKey = (pos) => {
    const fs = pos.map((p) => centerFace[faces[p[0]][p[1]]])
    return new Set(fs).size === fs.length && !fs.some((f) => fs.includes(OPP[f]))
  }
  const seen = {}
  for (const [kind, list] of [['corner', CORNERS], ['edge', EDGES]]) {
    for (const pos of list) {
      const colors = pos.map((p) => COLORS[faces[p[0]][p[1]]].name.toLowerCase())
      if (!validKey(pos)) {
        problems.push({
          title: `Impossible ${kind} between ${sideList(pos.map((p) => p[0]))}`,
          detail: `It reads ${colors.join(' + ')}, and no real ${kind} piece has those colors. One of the highlighted squares is wrong.`,
          squares: pos.map(sq),
        })
      } else {
        const key = kind + pieceKey(pos)
        ;(seen[key] ||= []).push(pos)
      }
    }
  }
  for (const [key, list] of Object.entries(seen)) {
    if (list.length > 1) {
      const kind = key.startsWith('corner') ? 'corner' : 'edge'
      const colors = list[0].map((p) => COLORS[faces[p[0]][p[1]]].name.toLowerCase()).join(' + ')
      problems.push({
        title: `The ${colors} ${kind} appears twice`,
        detail: `It shows up between ${list.map((pos) => sideList(pos.map((p) => p[0]))).join(', and between ')}. One of them should be a different piece, so a color there is wrong.`,
        squares: list.flat().map(sq),
      })
    }
  }
  if (problems.length) return { ok: false, problems }

  // 5. Twist, flip and swap checks (cubejs model)
  const state = facesToString(faces)
  const cube = Cube.fromString(state)
  if (cube.co.reduce((a, b) => a + b, 0) % 3 !== 0) {
    problems.push({
      title: 'A corner is twisted',
      detail: "All corner pieces exist, but one is turned the wrong way. This happens when a side was held rotated while scanning (use Rotate on that side), or two colors on one corner were mixed up. It can't be pinned to one corner, so the corners are highlighted.",
      squares: ALL_CORNERS.map(sq),
    })
  }
  if (cube.eo.reduce((a, b) => a + b, 0) % 2 !== 0) {
    problems.push({
      title: 'An edge is flipped',
      detail: 'All edge pieces exist, but one is flipped. Usually two colors on one edge were swapped, or a side was held rotated while scanning. The edges are highlighted.',
      squares: ALL_EDGES.map(sq),
    })
  }
  if (!problems.length && permParity(cube.cp) !== permParity(cube.ep)) {
    problems.push({
      title: 'Two pieces look swapped',
      detail: 'Every piece exists, but this arrangement is impossible on a real cube. Usually a side was scanned rotated, or two squares were mixed up. Check each side against your cube.',
      squares: [],
    })
  }
  return problems.length ? { ok: false, problems } : { ok: true, state, problems }
}

// Short form kept for callers that only need pass/fail.
export function validateFaces(faces) {
  const d = diagnoseFaces(faces)
  return d.ok ? { ok: true, state: d.state } : { ok: false, error: d.problems[0].title, problems: d.problems }
}

export function applyMove(state, move) {
  return Cube.fromString(state).move(move).asString()
}

export function randomState() {
  return Cube.random().asString()
}

// cubejs facelet string -> faces of color ids, using standard color scheme.
export function stateToFaces(state, scheme = { U: 'W', R: 'R', F: 'G', D: 'Y', L: 'O', B: 'B' }) {
  const faces = {}
  KOCIEMBA_ORDER.forEach((k, i) => {
    faces[k] = state.slice(i * 9, i * 9 + 9).split('').map((f) => scheme[f])
  })
  return faces
}

// ---------- Plain-English moves ----------
// Directions are described as the user sees them, holding the cube with the
// scanned front facing them and top on top.
const MOVE_TEXT = {
  U: { layer: 'Top layer', cw: 'turn left', ccw: 'turn right' },
  D: { layer: 'Bottom layer', cw: 'turn right', ccw: 'turn left' },
  R: { layer: 'Right side', cw: 'turn up', ccw: 'turn down' },
  L: { layer: 'Left side', cw: 'turn down', ccw: 'turn up' },
  F: { layer: 'Front face', cw: 'turn clockwise', ccw: 'turn counter-clockwise' },
  B: { layer: 'Back face', cw: 'turn counter-clockwise (as seen from the front)', ccw: 'turn clockwise (as seen from the front)' },
}

export function parseMove(m) {
  const face = m[0]
  const mod = m.slice(1)
  const turns = mod === '2' ? 2 : 1
  const prime = mod === "'"
  return { face, turns, prime }
}

export function describeMove(m) {
  const { face, turns, prime } = parseMove(m)
  const t = MOVE_TEXT[face]
  if (turns === 2) {
    return { layer: t.layer, action: 'turn twice (either way)', count: 2, short: `${t.layer} — 2 turns` }
  }
  const dir = prime ? t.ccw : t.cw
  return { layer: t.layer, action: dir, count: 1, short: `${t.layer} ${dir.replace('turn ', '')} — 1 turn` }
}

// ---------- 3D geometry for the cube picture ----------
export const FACE_AXIS = {
  U: [0, 1, 0],
  D: [0, -1, 0],
  R: [1, 0, 0],
  L: [-1, 0, 0],
  F: [0, 0, 1],
  B: [0, 0, -1],
}

// Center of sticker (row r, col c) on face, in a cube spanning -1.5..1.5,
// matching cubejs facelet layout. Returns { p, du, dv } where du/dv are the
// in-plane axes for columns and rows.
export function stickerFrame(face, r, c) {
  const a = c - 1
  const b = r - 1
  switch (face) {
    case 'U': return { p: [a, 1.5, b], du: [1, 0, 0], dv: [0, 0, 1] }
    case 'D': return { p: [a, -1.5, -b], du: [1, 0, 0], dv: [0, 0, -1] }
    case 'F': return { p: [a, -b, 1.5], du: [1, 0, 0], dv: [0, -1, 0] }
    case 'B': return { p: [-a, -b, -1.5], du: [-1, 0, 0], dv: [0, -1, 0] }
    case 'R': return { p: [1.5, -b, -a], du: [0, 0, -1], dv: [0, -1, 0] }
    case 'L': return { p: [-1.5, -b, a], du: [0, 0, 1], dv: [0, -1, 0] }
    default: throw new Error(face)
  }
}

export const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
export const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
export const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]]
export const scale = (a, s) => [a[0] * s, a[1] * s, a[2] * s]
export const norm = (a) => scale(a, 1 / Math.hypot(...a))

// Rodrigues rotation of v around unit axis k by angle t.
export function rotate(v, k, t) {
  const c = Math.cos(t)
  const s = Math.sin(t)
  return add(add(scale(v, c), scale(cross(k, v), s)), scale(k, dot(k, v) * (1 - c)))
}

// Looks for one simple change that makes the cube valid: a side scanned
// turned, or one square read as the wrong color. (Swaps aren't suggested:
// for a twisted corner or flipped edge, many different swaps would "work".)
// Returns { text, faces, squares } or null.
export function suggestFix(faces) {
  const ok = (f) => diagnoseFaces(f).ok
  if (KOCIEMBA_ORDER.some((k) => faces[k].some((c) => !c))) return null
  for (const k of KOCIEMBA_ORDER) {
    let g = faces[k]
    for (let r = 1; r <= 3; r++) {
      g = rotateGrid(g)
      const f = { ...faces, [k]: g }
      if (ok(f)) {
        return {
          text: `The ${FACE_NAMES[k].toLowerCase()} looks like it was scanned turned. Rotating it ${r === 2 ? 'twice' : r === 3 ? 'three times' : 'once'} fixes the cube.`,
          faces: f,
          squares: Array.from({ length: 9 }, (_, i) => ({ face: k, i })),
        }
      }
    }
  }
  for (const k of KOCIEMBA_ORDER) {
    for (let i = 0; i < 9; i++) {
      if (i === 4) continue
      for (const c of COLOR_IDS) {
        if (c === faces[k][i]) continue
        const g = [...faces[k]]
        g[i] = c
        const f = { ...faces, [k]: g }
        if (ok(f)) {
          return {
            text: `The ${squareName(k, i)} is probably ${COLORS[c].name}, not ${COLORS[faces[k][i]].name}.`,
            faces: f,
            squares: [{ face: k, i }],
          }
        }
      }
    }
  }
  return null
}
