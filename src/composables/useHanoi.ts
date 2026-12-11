import { computed, ref } from 'vue'

export const MAX_DISKS = 10
export const PEG_COUNT = 3

/** Board geometry in pixels, measured upward from the bottom of the board. */
export const LAYOUT = {
  boardHeight: 340,
  baseHeight: 16,
  diskHeight: 24,
  pegHeight: 280,
  liftY: 296,
} as const

/** A disk drawn away from its stack: being dragged, or lifted by the solution demo. */
export interface Floating {
  disk: number
  /** Horizontal centre as a fraction of the board width. */
  x: number
  /** Bottom edge in pixels above the bottom of the board. */
  y: number
}

/** Milliseconds per animation phase, slowest to fastest. */
const STEP_MS = [600, 420, 300, 220, 160, 110, 75, 50, 30, 15] as const

const diskCount = ref(4)
const pegs = ref<number[][]>(initialPegs(diskCount.value))
const moveCount = ref(0)
const solving = ref(false)
const demoUsed = ref(false)
const floating = ref<Floating | null>(null)
const speed = ref(5)
const notice = ref('')
let runId = 0
let noticeTimer: ReturnType<typeof setTimeout> | undefined

const stepMs = computed(() => STEP_MS[speed.value - 1] ?? 160)
const isSolved = computed(() => pegs.value[PEG_COUNT - 1]?.length === diskCount.value)
const minimumMoves = computed(() => 2 ** diskCount.value - 1)

function initialPegs(n: number): number[][] {
  return [Array.from({ length: n }, (_, i) => n - i), [], []]
}

/** Horizontal centre of a peg as a fraction of the board width. */
export function pegX(peg: number): number {
  return (peg * 2 + 1) / (PEG_COUNT * 2)
}

/** Disk width as a percentage of the board width; size 1 is the smallest. */
export function diskWidth(size: number, count: number): number {
  const min = 8
  const max = 30
  if (count <= 1) return 20
  return min + ((size - 1) * (max - min)) / (count - 1)
}

function topDisk(peg: number): number | undefined {
  return pegs.value[peg]?.at(-1)
}

function canMove(from: number, to: number): boolean {
  const disk = topDisk(from)
  if (disk === undefined || from === to) return false
  const target = topDisk(to)
  return target === undefined || disk < target
}

function move(from: number, to: number): boolean {
  if (!canMove(from, to)) return false
  const disk = pegs.value[from]?.pop()
  if (disk === undefined) return false
  pegs.value[to]?.push(disk)
  moveCount.value++
  return true
}

function showNotice(text: string) {
  notice.value = text
  clearTimeout(noticeTimer)
  noticeTimer = setTimeout(() => (notice.value = ''), 2200)
}

function stop() {
  runId++
  solving.value = false
  floating.value = null
}

function reset(n: number = diskCount.value) {
  stop()
  diskCount.value = Math.min(Math.max(Math.round(n), 1), MAX_DISKS)
  pegs.value = initialPegs(diskCount.value)
  moveCount.value = 0
  demoUsed.value = false
  notice.value = ''
}

/**
 * The shortest sequence of moves from the current position to every disk on the last peg.
 * To put disk k on the target, the smaller disks first gather on the third peg.
 */
function planSolution(): Array<[number, number]> {
  const pos: number[] = []
  pegs.value.forEach((peg, p) => peg.forEach((disk) => (pos[disk] = p)))
  const moves: Array<[number, number]> = []
  const solve = (k: number, target: number) => {
    if (k === 0) return
    const at = pos[k] ?? 0
    if (at === target) {
      solve(k - 1, target)
      return
    }
    const other = PEG_COUNT - at - target
    solve(k - 1, other)
    moves.push([at, target])
    pos[k] = target
    solve(k - 1, target)
  }
  solve(diskCount.value, PEG_COUNT - 1)
  return moves
}

async function showSolution() {
  if (solving.value) return
  if (isSolved.value) reset()
  const id = ++runId
  solving.value = true
  demoUsed.value = true
  // Wait for each CSS transition to finish; the duration is read each step so speed can change.
  const phase = () => new Promise<boolean>((r) => setTimeout(() => r(id === runId), stepMs.value + 20))
  for (const [from, to] of planSolution()) {
    const disk = topDisk(from)
    if (disk === undefined) break
    floating.value = { disk, x: pegX(from), y: LAYOUT.liftY }
    if (!(await phase())) return
    floating.value = { disk, x: pegX(to), y: LAYOUT.liftY }
    if (!(await phase())) return
    floating.value = null
    move(from, to)
    if (!(await phase())) return
  }
  if (id === runId) solving.value = false
}

export function useHanoi() {
  return {
    diskCount,
    pegs,
    moveCount,
    solving,
    demoUsed,
    floating,
    speed,
    notice,
    stepMs,
    isSolved,
    minimumMoves,
    canMove,
    move,
    reset,
    stop,
    showSolution,
    showNotice,
  }
}
