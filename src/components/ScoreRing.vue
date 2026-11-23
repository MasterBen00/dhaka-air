<script setup lang="ts">
import { computed } from 'vue'

const props = withDefaults(defineProps<{ value: number; max?: number; color: string; size?: number; stroke?: number }>(), {
  max: 100,
  size: 160,
  stroke: 12,
})
const r = computed(() => (props.size - props.stroke) / 2)
const c = computed(() => 2 * Math.PI * r.value)
// 270° arc, gap at the bottom
const arc = computed(() => c.value * 0.75)
const filled = computed(() => arc.value * Math.min(1, Math.max(0, props.value / props.max)))
</script>

<template>
  <div class="relative grid place-items-center" :style="{ width: `${size}px`, height: `${size}px` }">
    <svg :width="size" :height="size" :viewBox="`0 0 ${size} ${size}`" class="absolute inset-0 rotate-[135deg]" aria-hidden="true">
      <circle :cx="size / 2" :cy="size / 2" :r="r" fill="none" stroke="var(--c-line)" :stroke-width="stroke" stroke-linecap="round" :stroke-dasharray="`${arc} ${c}`" />
      <circle
        :cx="size / 2"
        :cy="size / 2"
        :r="r"
        fill="none"
        :stroke="color"
        :stroke-width="stroke"
        stroke-linecap="round"
        :stroke-dasharray="`${filled} ${c}`"
        class="transition-[stroke-dasharray] duration-700 ease-out"
        :style="{ filter: `drop-shadow(0 0 10px color-mix(in oklab, ${color} 45%, transparent))` }"
      />
    </svg>
    <div class="relative text-center"><slot /></div>
  </div>
</template>
