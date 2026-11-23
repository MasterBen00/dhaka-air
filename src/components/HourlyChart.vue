<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { aqiCategory } from '../../shared/aqi'
import { isTypicalRush } from '../../shared/rush'
import { fmtDate, fmtHour, num, t, type I18nKey } from '../lib/i18n'
import type { ScoredHourFull } from '../lib/store'
import { aqiColor, scoreColor } from '../lib/ui'

const props = withDefaults(defineProps<{ hours: ScoredHourFull[]; compact?: boolean; best?: string | null; worst?: string | null }>(), {
  compact: false,
  best: null,
  worst: null,
})

const box = ref<HTMLElement | null>(null)
const width = ref(640)
let ro: ResizeObserver | null = null
onMounted(() => {
  if (!box.value) return
  ro = new ResizeObserver(([e]) => (width.value = Math.max(280, e.contentRect.width)))
  ro.observe(box.value)
})
onBeforeUnmount(() => ro?.disconnect())

const n = computed(() => props.hours.length)
const colW = computed(() => Math.max(props.compact ? 9 : 15, width.value / Math.max(1, n.value)))
const svgW = computed(() => colW.value * n.value)

// vertical layout
const TOP = 22
const aqiH = computed(() => (props.compact ? 92 : 150))
const rainTop = computed(() => TOP + aqiH.value + 10)
const RAIN_H = 30
const scoreTop = computed(() => rainTop.value + RAIN_H + 8)
const SCORE_H = 12
const rushTop = computed(() => scoreTop.value + SCORE_H + 4)
const labelsTop = computed(() => rushTop.value + (props.compact ? 2 : 8))
const svgH = computed(() => labelsTop.value + 26)

const aqiMax = computed(() => Math.max(200, ...props.hours.map((h) => (h.aqi ?? 0) * 1.12)))
const temps = computed(() => props.hours.map((h) => h.temp).filter((v): v is number => v != null))
const tMin = computed(() => Math.min(...temps.value) - 1.5)
const tMax = computed(() => Math.max(...temps.value) + 1.5)
const ty = (v: number) => TOP + aqiH.value - ((v - tMin.value) / Math.max(1, tMax.value - tMin.value)) * (aqiH.value - 10) - 5

const x = (i: number) => i * colW.value
const tempPath = computed(() =>
  props.hours
    .map((h, i) => (h.temp == null ? null : `${x(i) + colW.value / 2},${ty(h.temp).toFixed(1)}`))
    .filter(Boolean)
    .join(' '),
)
const labelEvery = computed(() => (colW.value < 12 ? 6 : 3))
const indexOf = (ts: string | null) => (ts ? props.hours.findIndex((h) => h.ts === ts) : -1)

// interaction
const active = ref<number | null>(null)
function onMove(e: PointerEvent) {
  const svg = e.currentTarget as SVGSVGElement
  const r = svg.getBoundingClientRect()
  const i = Math.floor(((e.clientX - r.left) / r.width) * n.value)
  active.value = i >= 0 && i < n.value ? i : null
}
const tip = computed(() => (active.value == null ? null : props.hours[active.value]))
const tipLeft = computed(() => {
  if (active.value == null) return 0
  const scroller = box.value?.querySelector('.chart-scroll') as HTMLElement | null
  const sl = scroller?.scrollLeft ?? 0
  const px = x(active.value) + colW.value / 2 - sl
  return Math.min(Math.max(px, 90), width.value - 90)
})
</script>

<template>
  <div ref="box" class="relative">
    <div class="chart-scroll scroll-thin overflow-x-auto overflow-y-hidden pb-1">
      <svg
        :width="svgW"
        :height="svgH"
        :viewBox="`0 0 ${svgW} ${svgH}`"
        class="block touch-pan-x select-none"
        role="img"
        :aria-label="t('next48')"
        @pointermove="onMove"
        @pointerdown="onMove"
        @pointerleave="active = null"
      >
        <!-- night shading -->
        <template v-for="(h, i) in hours" :key="`n${h.ts}`">
          <rect v-if="h.is_day === 0" :x="x(i)" :y="TOP - 4" :width="colW + 0.5" :height="scoreTop + SCORE_H - TOP + 8" fill="var(--c-line)" opacity="0.55" />
        </template>
        <!-- AQI guide lines at 100 / 150 / 200 -->
        <template v-for="g in [100, 150, 200]" :key="`g${g}`">
          <line
            v-if="g <= aqiMax"
            x1="0"
            :x2="svgW"
            :y1="TOP + aqiH - (g / aqiMax) * aqiH"
            :y2="TOP + aqiH - (g / aqiMax) * aqiH"
            stroke="var(--c-line-strong)"
            stroke-dasharray="2 4"
          />
          <text v-if="g <= aqiMax && !compact" x="4" :y="TOP + aqiH - (g / aqiMax) * aqiH - 3" class="num" font-size="9" fill="var(--c-faint)">{{ num(g) }}</text>
        </template>
        <!-- day separators -->
        <template v-for="(h, i) in hours" :key="`d${h.ts}`">
          <template v-if="i > 0 && h.ts.endsWith('T00:00')">
            <line :x1="x(i)" :x2="x(i)" :y1="4" :y2="labelsTop + 4" stroke="var(--c-line-strong)" />
            <text :x="x(i) + 4" y="12" font-size="10" font-weight="600" fill="var(--c-muted)">{{ fmtDate(h.ts) }}</text>
          </template>
        </template>
        <!-- AQI bars -->
        <rect
          v-for="(h, i) in hours"
          :key="`a${h.ts}`"
          :x="x(i) + Math.min(1.5, colW * 0.12)"
          :y="TOP + aqiH - ((h.aqi ?? 0) / aqiMax) * aqiH"
          :width="Math.max(1, colW - Math.min(3, colW * 0.24))"
          :height="Math.max(1, ((h.aqi ?? 0) / aqiMax) * aqiH)"
          :rx="Math.min(3, colW / 4)"
          :fill="aqiColor(h.aqi)"
          :opacity="active == null || active === i ? 0.88 : 0.45"
        />
        <!-- temperature line -->
        <polyline :points="tempPath" fill="none" stroke="var(--c-temp)" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" />
        <!-- rain probability -->
        <rect
          v-for="(h, i) in hours"
          :key="`r${h.ts}`"
          :x="x(i) + Math.min(1.5, colW * 0.12)"
          :y="rainTop + RAIN_H - ((h.pprob ?? 0) / 100) * RAIN_H"
          :width="Math.max(1, colW - Math.min(3, colW * 0.24))"
          :height="((h.pprob ?? 0) / 100) * RAIN_H"
          fill="var(--c-rain)"
          :opacity="0.25 + Math.min(0.6, (h.precip ?? 0) / 4)"
          rx="2"
        />
        <line x1="0" :x2="svgW" :y1="rainTop + RAIN_H + 0.5" :y2="rainTop + RAIN_H + 0.5" stroke="var(--c-line)" />
        <!-- ride score strip -->
        <rect v-for="(h, i) in hours" :key="`s${h.ts}`" :x="x(i)" :y="scoreTop" :width="colW + 0.5" :height="SCORE_H" :fill="scoreColor(h.ride.score)" opacity="0.85" />
        <!-- typical rush (static guide) -->
        <template v-if="!compact">
          <template v-for="(h, i) in hours" :key="`t${h.ts}`">
            <rect v-if="isTypicalRush(h.ts)" :x="x(i)" :y="rushTop" :width="colW + 0.5" height="3" fill="var(--c-faint)" opacity="0.7" />
          </template>
        </template>
        <!-- best / worst markers -->
        <template v-for="m in [{ i: indexOf(best), label: t('bestHour'), c: 'var(--aqi-good)' }, { i: indexOf(worst), label: t('worstHour'), c: 'var(--aqi-unhealthy)' }]" :key="m.label">
          <g v-if="m.i >= 0">
            <rect :x="x(m.i)" :y="scoreTop - 2" :width="colW" :height="SCORE_H + 4" fill="none" :stroke="m.c" stroke-width="2" rx="2" />
            <circle :cx="x(m.i) + colW / 2" :cy="scoreTop + SCORE_H + (compact ? 6 : 10)" r="2.5" :fill="m.c" />
          </g>
        </template>
        <!-- hour labels -->
        <template v-for="(h, i) in hours" :key="`l${h.ts}`">
          <text
            v-if="Number(h.ts.slice(11, 13)) % labelEvery === 0"
            :x="x(i) + colW / 2"
            :y="labelsTop + 16"
            text-anchor="middle"
            font-size="10"
            class="num"
            fill="var(--c-faint)"
          >{{ fmtHour(h.ts, true) }}</text>
        </template>
        <!-- active column -->
        <rect v-if="active != null" :x="x(active)" :y="TOP - 4" :width="colW" :height="scoreTop + SCORE_H - TOP + 6" fill="none" stroke="var(--c-text)" stroke-opacity="0.5" rx="3" />
      </svg>
    </div>

    <!-- tooltip -->
    <div
      v-if="tip"
      class="pointer-events-none absolute top-0 z-10 w-44 -translate-x-1/2 rounded-2xl border border-line-strong bg-surface/95 p-3 text-xs shadow-xl backdrop-blur"
      :style="{ left: `${tipLeft}px` }"
    >
      <p class="font-semibold">{{ fmtHour(tip.ts) }} <span class="font-normal text-muted">· {{ fmtDate(tip.ts) }}</span></p>
      <div class="num mt-1.5 grid grid-cols-[1fr_auto] gap-x-2 gap-y-0.5">
        <span class="text-muted">AQI</span><span :style="{ color: aqiColor(tip.aqi) }" class="font-semibold">{{ num(tip.aqi) }}</span>
        <span class="text-muted">PM2.5</span><span>{{ num(tip.pm25, 1) }}</span>
        <span class="text-muted">{{ t('temp') }}</span><span>{{ num(tip.temp) }}°</span>
        <span class="text-muted">{{ t('rain') }}</span><span>{{ num(tip.pprob) }}% · {{ num(tip.precip ?? 0, 1) }}mm</span>
        <span class="text-muted">{{ t('score') }}</span><span class="font-semibold" :style="{ color: scoreColor(tip.ride.score) }">{{ num(tip.ride.score) }} · {{ t(`verdict.${tip.ride.verdict}` as I18nKey) }}</span>
      </div>
      <p class="mt-1 text-[0.625rem] text-faint">{{ t(`cat.${aqiCategory(tip.aqi ?? 0).id}` as I18nKey) }}</p>
    </div>

    <!-- legend -->
    <div class="mt-3 flex flex-wrap gap-x-4 gap-y-1.5 text-[0.6875rem] text-muted">
      <span class="inline-flex items-center gap-1.5"><span class="h-2.5 w-2.5 rounded-sm" style="background: linear-gradient(var(--aqi-unhealthy), var(--aqi-moderate))" />AQI</span>
      <span class="inline-flex items-center gap-1.5"><span class="h-0.5 w-3.5 rounded" style="background: var(--c-temp)" />{{ t('temp') }}</span>
      <span class="inline-flex items-center gap-1.5"><span class="h-2.5 w-2.5 rounded-sm" style="background: var(--c-rain)" />{{ t('rainChance') }}</span>
      <span class="inline-flex items-center gap-1.5"><span class="h-2.5 w-3.5 rounded-sm" style="background: linear-gradient(90deg, var(--aqi-unhealthy), var(--aqi-usg), var(--aqi-good))" />{{ t('rideScore') }}</span>
      <span v-if="!compact" class="inline-flex items-center gap-1.5"><span class="h-[3px] w-3.5 rounded bg-faint" />{{ t('typicalRush') }}</span>
      <span class="inline-flex items-center gap-1.5"><span class="h-2.5 w-2.5 rounded-sm bg-line-strong" />{{ t('factor.night') }}</span>
    </div>
  </div>
</template>
