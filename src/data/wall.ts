export const WALL_WORDS = [
  'Curiosity',
  'Courage',
  'Kindness',
  'Empathy',
  'Wonder',
  'Imagination',
  'Hope',
  'Forgiveness',
] as const

export const WALL_SEED: [string, string][] = [
  ['Empathy', 'Riya'],
  ['Imagination', 'Kabir'],
  ['Wonder', 'Sana'],
]

export interface WallNote {
  id: string
  word: string
  name: string
  x: number
  y: number
  rotation: number
}

function hashSeed(value: string) {
  let h = 0
  for (let i = 0; i < value.length; i++) h = (h * 31 + value.charCodeAt(i)) >>> 0
  return h
}

/* Leave clear space for the form at the bottom (~18–22% of board height). */
const BOARD_BOUNDS = { minX: 1.5, minY: 2, maxX: 86, maxY: 58 }
const NOTE_SIZE_PCT = { w: 13.5, h: 14 }
const NOTE_GAP = 1.35

function notesOverlap(a: Pick<WallNote, 'x' | 'y'>, b: Pick<WallNote, 'x' | 'y'>, gap = NOTE_GAP) {
  return (
    Math.abs(a.x - b.x) < NOTE_SIZE_PCT.w + gap &&
    Math.abs(a.y - b.y) < NOTE_SIZE_PCT.h + gap
  )
}

function rotationFor(id: string, salt: string) {
  const h = hashSeed(`${id}:${salt}`)
  return -14 + (h % 29)
}

/** Even grid + light jitter — used when random scatter can't fit cleanly. */
function gridPlace(note: WallNote, index: number, total: number): WallNote {
  const spanX = BOARD_BOUNDS.maxX - BOARD_BOUNDS.minX
  const spanY = BOARD_BOUNDS.maxY - BOARD_BOUNDS.minY
  const cols = Math.max(3, Math.ceil(Math.sqrt(total * (spanX / spanY))))
  const rows = Math.max(2, Math.ceil(total / cols))
  const cellW = spanX / cols
  const cellH = spanY / rows
  const col = index % cols
  const row = Math.floor(index / cols)
  const h = hashSeed(`${note.id}:grid:${index}`)
  const jitterX = ((h % 70) / 100 - 0.35) * cellW * 0.45
  const jitterY = ((((h >>> 8) % 70) / 100) - 0.35) * cellH * 0.4

  return {
    ...note,
    x: Math.min(
      BOARD_BOUNDS.maxX,
      Math.max(BOARD_BOUNDS.minX, BOARD_BOUNDS.minX + col * cellW + cellW * 0.12 + jitterX),
    ),
    y: Math.min(
      BOARD_BOUNDS.maxY,
      Math.max(BOARD_BOUNDS.minY, BOARD_BOUNDS.minY + row * cellH + cellH * 0.1 + jitterY),
    ),
    rotation: rotationFor(note.id, `grid:${index}`),
  }
}

function scatterNote(note: WallNote, placed: WallNote[], total: number): WallNote {
  const spanX = BOARD_BOUNDS.maxX - BOARD_BOUNDS.minX
  const spanY = BOARD_BOUNDS.maxY - BOARD_BOUNDS.minY

  let best: WallNote | null = null
  let bestSpread = -1

  for (let attempt = 0; attempt < 120; attempt++) {
    const h = hashSeed(`${note.id}:scatter:${attempt}`)
    const candidate: WallNote = {
      ...note,
      x: BOARD_BOUNDS.minX + ((h % 10000) / 10000) * spanX,
      y: BOARD_BOUNDS.minY + (((h >>> 12) % 10000) / 10000) * spanY,
      rotation: rotationFor(note.id, `scatter:${attempt}`),
    }

    if (placed.some((other) => notesOverlap(candidate, other))) continue
    if (placed.length === 0) return candidate

    const minDist = Math.min(
      ...placed.map((other) => Math.hypot(candidate.x - other.x, candidate.y - other.y)),
    )

    if (minDist > bestSpread) {
      bestSpread = minDist
      best = candidate
    }
  }

  if (best && bestSpread >= Math.min(NOTE_SIZE_PCT.w, NOTE_SIZE_PCT.h) * 0.55) {
    return best
  }

  return gridPlace(note, placed.length, Math.max(total, placed.length + 1))
}

export function scatterWallNotes(notes: WallNote[]): WallNote[] {
  if (notes.length === 0) return notes

  const ordered = [...notes].sort((a, b) => hashSeed(a.id) - hashSeed(b.id))
  const total = ordered.length

  // Prefer an even grid once the board would otherwise pile up.
  if (total > 18) {
    return ordered.map((note, index) => gridPlace(note, index, total))
  }

  return ordered.reduce<WallNote[]>((placed, note) => {
    placed.push(scatterNote(note, placed, total))
    return placed
  }, [])
}

export function placeWallNote(note: WallNote, existing: WallNote[]): WallNote {
  return scatterNote(note, existing, existing.length + 1)
}

export function createWallPlacement(seed: string, index = 0): Pick<WallNote, 'x' | 'y' | 'rotation'> {
  const h = hashSeed(`${seed}:${index}`)
  const x = 4 + (h % 6200) / 100
  const y = 6 + ((h >>> 10) % 5200) / 100
  const rotation = -7 + (h % 15)
  return { x, y, rotation }
}

export function createWallNote(word: string, name: string, index = 0): WallNote {
  const placement = createWallPlacement(`${word}-${name}-${Date.now()}`, index)
  return {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`,
    word,
    name: name || 'Anonymous',
    ...placement,
  }
}

export function createWallNoteFromDb(id: string, word: string, name: string): WallNote {
  return {
    id,
    word,
    name: name || 'Anonymous',
    x: 0,
    y: 0,
    rotation: 0,
  }
}

export function createSeedNotes(): WallNote[] {
  return WALL_SEED.map(([word, name], index) => ({
    id: `seed-${word}-${name}-${index}`,
    word,
    name,
    x: 0,
    y: 0,
    rotation: 0,
  }))
}
