<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { num } from '../lib/i18n'

export interface Bar {
  key: string
  value: number | null
  color: string
  label?: string
  title: string
}

const props = withDefaults(defineProps<{ bars: Bar[]; height?: number; guides?: number[] }>(), { height: 160, guides: () => [50, 100, 150, 200] })

const box = ref<HTMLElement | null>(null)
const width = ref(600)
let ro: ResizeObserver | null = null
onMounted(() => {
  if (!box.value) return
  ro = new ResizeObserver(([e]) => (width.value = Math.max(240, e.contentRect.width)))
  ro.observe(box.value)
})
onBeforeUnmount(() => ro?.disconnect())

const TOP = 8
const LABEL = 20
const max = computed(() => Math.max(props.guides[1] ?? 100, ...props.bars.map((b) => (b.value ?? 0) * 1.1)))
const colW = computed(() => width.value / Math.max(1, props.bars.length))
const y = (v: number) => TOP + props.height - (v / max.value) * props.height
const active = ref<number | null>(null)
</script>

<template>
  <div ref="box" class="relative">
    <svg :width="width" :height="height + TOP + LABEL" class="block" role="img" @pointerleave="active = null">
      <template v-for="g in guides" :key="g">
        <template v-if="g < max">
          <line x1="0" :x2="width" :y1="y(g)" :y2="y(g)" stroke="var(--c-line-strong)" stroke-dasharray="2 4" />
          <text x="2" :y="y(g) - 3" font-size="9" class="num" fill="var(--c-faint)">{{ num(g) }}</text>
        </template>
      </template>
      <g v-for="(b, i) in bars" :key="b.key" @pointerenter="active = i" @pointerdown="active = i">
        <rect :x="i * colW" :y="TOP" :width="colW" :height="height" fill="transparent" />
        <rect
          v-if="b.value != null"
          :x="i * colW + Math.min(2, colW * 0.15)"
          :y="y(b.value)"
          :width="Math.max(1, colW - Math.min(4, colW * 0.3))"
          :height="Math.max(1, TOP + height - y(b.value))"
          :rx="Math.min(4, colW / 4)"
          :fill="b.color"
          :opacity="active == null || active === i ? 0.9 : 0.5"
        />
        <text v-if="b.label" :x="i === 0 ? 0 : i * colW + colW / 2" :y="TOP + height + 14" :text-anchor="i === 0 ? 'start' : 'middle'" font-size="10" class="num" fill="var(--c-faint)">{{ b.label }}</text>
      </g>
    </svg>
    <div
      v-if="active != null && bars[active]"
      class="pointer-events-none absolute top-0 z-10 -translate-x-1/2 rounded-xl border border-line-strong bg-surface/95 px-2.5 py-1.5 text-xs whitespace-nowrap shadow-xl backdrop-blur"
      :style="{ left: `${Math.min(Math.max(active * colW + colW / 2, 70), width - 70)}px` }"
    >
      {{ bars[active].title }}
    </div>
  </div>
</template>
