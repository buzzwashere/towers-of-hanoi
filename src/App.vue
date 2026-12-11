<script setup lang="ts">
import { computed } from 'vue'
import HanoiBoard from './components/HanoiBoard.vue'
import { MAX_DISKS, useHanoi } from './composables/useHanoi'

const {
  diskCount,
  moveCount,
  solving,
  demoUsed,
  speed,
  notice,
  isSolved,
  minimumMoves,
  reset,
  stop,
  showSolution,
} = useHanoi()

const diskOptions = Array.from({ length: MAX_DISKS }, (_, i) => i + 1)

const selectedCount = computed({
  get: () => diskCount.value,
  set: (n: number) => reset(n),
})

const status = computed(() => {
  if (solving.value) return 'Showing the solution…'
  if (!isSolved.value) return 'Move every disk to the right-hand peg.'
  if (demoUsed.value) return `Solution shown: ${moveCount.value} moves.`
  return moveCount.value === minimumMoves.value
    ? `Solved in ${moveCount.value} moves — a perfect game!`
    : `Solved in ${moveCount.value} moves. The minimum is ${minimumMoves.value}.`
})
</script>

<template>
  <main>
    <h1>Towers of Hanoi</h1>
    <p class="rules">
      Drag the top disk of any peg onto another peg. A disk can never sit on a smaller one.
    </p>

    <div class="controls">
      <label>
        Disks
        <select v-model.number="selectedCount">
          <option v-for="n in diskOptions" :key="n" :value="n">{{ n }}</option>
        </select>
      </label>
      <button type="button" @click="reset()">Reset</button>
      <button v-if="!solving" type="button" class="primary" @click="showSolution">
        Show Solution
      </button>
      <button v-else type="button" class="primary" @click="stop">Stop</button>
      <label>
        Speed
        <input v-model.number="speed" type="range" min="1" max="10" />
      </label>
    </div>

    <HanoiBoard />

    <div class="status">
      <span :class="{ won: isSolved && !solving }">{{ status }}</span>
      <span class="count">Moves: {{ moveCount }} · Minimum: {{ minimumMoves }}</span>
    </div>
    <p class="notice" aria-live="polite">{{ notice }}</p>
  </main>
</template>

<style scoped>
main {
  max-width: 900px;
  margin: 0 auto;
  padding: 32px 16px;
}

h1 {
  margin: 0 0 4px;
  font-size: 2rem;
}

.rules {
  margin: 0 0 20px;
  color: #a5adc0;
}

.controls {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 12px 16px;
  margin-bottom: 16px;
}

label {
  display: flex;
  align-items: center;
  gap: 8px;
  color: #c3c9d8;
}

select,
button {
  font: inherit;
  color: inherit;
  background: #232a3b;
  border: 1px solid #39425a;
  border-radius: 8px;
  padding: 6px 12px;
}

button {
  cursor: pointer;
}
button:hover {
  background: #2c3549;
}
button.primary {
  background: #3b6fd8;
  border-color: #3b6fd8;
  color: #fff;
}
button.primary:hover {
  background: #4a7ce2;
}

.status {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  gap: 8px;
  margin-top: 14px;
}

.won {
  color: #6fdc8c;
  font-weight: 600;
}

.count {
  color: #a5adc0;
  font-variant-numeric: tabular-nums;
}

.notice {
  min-height: 1.5em;
  margin: 8px 0 0;
  color: #f08080;
}
</style>
