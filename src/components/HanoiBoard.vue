<script setup lang="ts">
import { computed, ref } from 'vue'
import { LAYOUT, PEG_COUNT, diskWidth, pegX, useHanoi } from '../composables/useHanoi'

interface DiskView {
  size: number
  peg: number
  index: number
  isTop: boolean
}

interface Drag {
  disk: number
  from: number
  /** Pointer position relative to the disk's centre (x) and bottom edge (y, upward). */
  offsetX: number
  offsetY: number
}

const { diskCount, pegs, floating, solving, stepMs, canMove, move, showNotice } = useHanoi()

const board = ref<HTMLElement | null>(null)
const drag = ref<Drag | null>(null)
const hoverPeg = ref<number | null>(null)

const pegIndexes = Array.from({ length: PEG_COUNT }, (_, i) => i)

const disks = computed<DiskView[]>(() => {
  const list: DiskView[] = []
  pegs.value.forEach((peg, p) =>
    peg.forEach((size, index) =>
      list.push({ size, peg: p, index, isTop: index === peg.length - 1 }),
    ),
  )
  // Keep DOM order stable so each disk element survives moves and its transition plays.
  return list.sort((a, b) => a.size - b.size)
})

const dropAllowed = computed(() => {
  const d = drag.value
  if (!d || hoverPeg.value === null) return false
  return hoverPeg.value === d.from || canMove(d.from, hoverPeg.value)
})

function restingY(index: number): number {
  return LAYOUT.baseHeight + index * LAYOUT.diskHeight
}

function diskStyle(d: DiskView) {
  const f = floating.value?.disk === d.size ? floating.value : null
  const x = f ? f.x : pegX(d.peg)
  const y = f ? f.y : restingY(d.index)
  const hue = ((d.size - 1) * 360) / Math.max(diskCount.value, 1)
  return {
    left: `${x * 100}%`,
    bottom: `${y}px`,
    width: `${diskWidth(d.size, diskCount.value)}%`,
    height: `${LAYOUT.diskHeight - 2}px`,
    background: `hsl(${hue} 70% 55%)`,
    zIndex: f ? 10 : 1,
  }
}

function pegClass(p: number) {
  const d = drag.value
  if (!d || hoverPeg.value !== p || p === d.from) return {}
  return canMove(d.from, p) ? { valid: true } : { invalid: true }
}

function pegAtFraction(x: number): number {
  return Math.min(Math.max(Math.floor(x * PEG_COUNT), 0), PEG_COUNT - 1)
}

function onPointerDown(e: PointerEvent, d: DiskView) {
  if (solving.value || !d.isTop || !board.value || e.button !== 0) return
  e.preventDefault()
  const rect = board.value.getBoundingClientRect()
  const centreX = rect.left + pegX(d.peg) * rect.width
  const bottomUp = restingY(d.index)
  drag.value = {
    disk: d.size,
    from: d.peg,
    offsetX: e.clientX - centreX,
    offsetY: rect.bottom - e.clientY - bottomUp,
  }
  hoverPeg.value = d.peg
  floating.value = { disk: d.size, x: pegX(d.peg), y: bottomUp }
  ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
}

function onPointerMove(e: PointerEvent) {
  const d = drag.value
  if (!d || !board.value) return
  const rect = board.value.getBoundingClientRect()
  const x = Math.min(Math.max((e.clientX - d.offsetX - rect.left) / rect.width, 0), 1)
  const maxY = rect.height - LAYOUT.diskHeight
  const y = Math.min(Math.max(rect.bottom - e.clientY - d.offsetY, 0), maxY)
  floating.value = { disk: d.disk, x, y }
  hoverPeg.value = pegAtFraction(x)
}

function endDrag(commit: boolean) {
  const d = drag.value
  if (!d) return
  const to = hoverPeg.value
  if (commit && to !== null && to !== d.from) {
    if (!move(d.from, to)) showNotice('A disk can’t go on top of a smaller one.')
  }
  // Clearing the float lets the disk transition to its slot, or back where it came from.
  floating.value = null
  drag.value = null
  hoverPeg.value = null
}
</script>

<template>
  <div
    ref="board"
    class="board"
    :class="{ solving }"
    :style="{ height: `${LAYOUT.boardHeight}px`, '--move-ms': `${stepMs}ms` }"
  >
    <div
      v-for="p in pegIndexes"
      :key="`peg-${p}`"
      class="peg-zone"
      :class="pegClass(p)"
      :style="{ left: `${(p * 100) / PEG_COUNT}%`, width: `${100 / PEG_COUNT}%` }"
    >
      <div
        class="rod"
        :style="{ height: `${LAYOUT.pegHeight - LAYOUT.baseHeight}px`, bottom: `${LAYOUT.baseHeight}px` }"
      />
    </div>
    <div class="base" :style="{ height: `${LAYOUT.baseHeight}px` }" />

    <div
      v-for="d in disks"
      :key="d.size"
      class="disk"
      :class="{
        movable: d.isTop && !solving,
        dragging: drag?.disk === d.size,
        blocked: drag?.disk === d.size && !dropAllowed,
      }"
      :style="diskStyle(d)"
      @pointerdown="onPointerDown($event, d)"
      @pointermove="onPointerMove"
      @pointerup="endDrag(true)"
      @pointercancel="endDrag(false)"
      @lostpointercapture="endDrag(false)"
    >
      {{ d.size }}
    </div>
  </div>
</template>

<style scoped>
.board {
  position: relative;
  width: 100%;
  user-select: none;
  border-radius: 12px;
  background: linear-gradient(#1d2333, #151a26);
  overflow: hidden;
}

.peg-zone {
  position: absolute;
  top: 0;
  bottom: 0;
  transition: background-color 120ms;
}
.peg-zone.valid {
  background: rgb(80 200 120 / 0.14);
}
.peg-zone.invalid {
  background: rgb(230 80 80 / 0.16);
}

.rod {
  position: absolute;
  left: 50%;
  width: 10px;
  transform: translateX(-50%);
  border-radius: 5px 5px 0 0;
  background: #8a7356;
}

.base {
  position: absolute;
  left: 2%;
  right: 2%;
  bottom: 0;
  border-radius: 4px 4px 0 0;
  background: #6d5a43;
}

.disk {
  position: absolute;
  transform: translateX(-50%);
  border-radius: 8px;
  box-shadow:
    inset 0 -3px 0 rgb(0 0 0 / 0.25),
    0 2px 4px rgb(0 0 0 / 0.35);
  color: rgb(0 0 0 / 0.55);
  font-size: 12px;
  font-weight: 700;
  display: flex;
  align-items: center;
  justify-content: center;
  touch-action: none;
  transition:
    left var(--move-ms) ease-in-out,
    bottom var(--move-ms) ease-in-out;
}
.disk.movable {
  cursor: grab;
}
.disk.dragging {
  cursor: grabbing;
  transition: none;
  box-shadow:
    inset 0 -3px 0 rgb(0 0 0 / 0.25),
    0 8px 16px rgb(0 0 0 / 0.5);
}
.disk.blocked {
  cursor: not-allowed;
  outline: 2px solid #e65050;
}
</style>
