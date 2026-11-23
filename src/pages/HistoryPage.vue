<script setup lang="ts">
import { computed, ref, shallowRef, watch } from 'vue'
import { aqiCategory } from '../../shared/aqi'
import { addDays, dhakaDateKey } from '../../shared/time'
import type { HistoryPayload } from '../../shared/types'
import BarChart, { type Bar } from '../components/BarChart.vue'
import CalendarHeatmap from '../components/CalendarHeatmap.vue'
import StateBlock from '../components/StateBlock.vue'
import { api } from '../lib/api'
import { digits, fmtDate, fmtHour, lang, num, t, type I18nKey } from '../lib/i18n'
import { area } from '../lib/store'
import { aqiColor, areaName } from '../lib/ui'

const RANGES = [7, 30, 90] as const
const days = ref<(typeof RANGES)[number]>(30)
const data = shallowRef<HistoryPayload | null>(null)
const loading = ref(false)
const error = ref<string | null>(null)

let seq = 0
async function load() {
  // Switching area/range quickly must not let an older, slower response win.
  const mine = ++seq
  loading.value = true
  error.value = null
  try {
    const d = await api.history(area.value, days.value)
    if (mine === seq) data.value = d
  } catch (e) {
    if (mine === seq) error.value = String(e)
  } finally {
    if (mine === seq) loading.value = false
  }
}
watch([area, days], load, { immediate: true })

const to = computed(() => dhakaDateKey())
const from = computed(() => addDays(to.value, -(days.value - 1)))

const stats = computed(() => {
  const d = data.value?.daily ?? []
  if (!d.length) return null
  const avg = Math.round(d.reduce((s, x) => s + x.avg, 0) / d.length)
  const worst = d.reduce((a, b) => (b.avg > a.avg ? b : a))
  const best = d.reduce((a, b) => (b.avg < a.avg ? b : a))
  const unhealthy = d.filter((x) => x.avg > 150).length
  return { avg, worst, best, unhealthy, n: d.length }
})

const dailyBars = computed<Bar[]>(() => {
  const d = data.value?.daily ?? []
  const every = d.length > 40 ? 14 : d.length > 10 ? 7 : 1
  return d.map((x, i) => ({
    key: x.date,
    value: x.avg,
    color: aqiColor(x.avg),
    label: i % every === 0 ? fmtDate(x.date, false) : '',
    title: `${fmtDate(x.date)} · AQI ${num(x.avg)} (${num(x.min)}–${num(x.max)})`,
  }))
})
const hourBars = computed<Bar[]>(() =>
  (data.value?.byHour ?? []).map((h) => ({
    key: String(h.hour),
    value: h.avg,
    color: aqiColor(h.avg),
    label: h.hour % 3 === 0 ? fmtHour(`2000-01-01T${String(h.hour).padStart(2, '0')}:00`, true) : '',
    title: `${fmtHour(`2000-01-01T${String(h.hour).padStart(2, '0')}:00`)} · AQI ${num(h.avg)}`,
  })),
)
const peak = computed(() => {
  const hs = (data.value?.byHour ?? []).filter((h) => h.avg != null)
  if (!hs.length) return null
  const hi = hs.reduce((a, b) => (b.avg! > a.avg! ? b : a))
  const lo = hs.reduce((a, b) => (b.avg! < a.avg! ? b : a))
  const k = (h: number) => `2000-01-01T${String(h).padStart(2, '0')}:00`
  return { hi: fmtHour(k(hi.hour)), lo: fmtHour(k(lo.hour)) }
})
void lang
</script>

<template>
  <div class="space-y-4 sm:space-y-5">
    <div class="rise flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 class="font-display text-3xl font-semibold tracking-tight sm:text-4xl">{{ t('history') }} <span class="text-gradient">· {{ areaName(area) }}</span></h1>
        <p class="mt-1 text-sm text-muted">{{ t('historySub') }}</p>
      </div>
      <div class="segmented" role="tablist">
        <button v-for="r in RANGES" :key="r" type="button" role="tab" class="tab" :aria-selected="days === r" @click="days = r">{{ t('days', { n: digits(r) }) }}</button>
      </div>
    </div>

    <StateBlock v-if="!data || !stats" :loading="loading" :error="error" :empty="!!data && !stats" @retry="load" />

    <template v-else>
      <div class="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <div class="card rise p-4 sm:p-5">
          <p class="eyebrow">{{ t('average') }}</p>
          <p class="num mt-1 text-4xl font-semibold" :style="{ color: aqiColor(stats.avg) }">{{ num(stats.avg) }}</p>
          <p class="text-xs text-muted">{{ t(`cat.${aqiCategory(stats.avg).id}` as I18nKey) }}</p>
        </div>
        <div class="card rise p-4 sm:p-5">
          <p class="eyebrow">{{ t('worstDay') }}</p>
          <p class="num mt-1 text-4xl font-semibold" :style="{ color: aqiColor(stats.worst.avg) }">{{ num(stats.worst.avg) }}</p>
          <p class="text-xs text-muted">{{ fmtDate(stats.worst.date) }}</p>
        </div>
        <div class="card rise p-4 sm:p-5">
          <p class="eyebrow">{{ t('bestDay') }}</p>
          <p class="num mt-1 text-4xl font-semibold" :style="{ color: aqiColor(stats.best.avg) }">{{ num(stats.best.avg) }}</p>
          <p class="text-xs text-muted">{{ fmtDate(stats.best.date) }}</p>
        </div>
        <div class="card rise p-4 sm:p-5">
          <p class="eyebrow">{{ t('unhealthyDays') }}</p>
          <p class="num mt-1 text-4xl font-semibold">{{ num(stats.unhealthy) }}<span class="text-lg text-faint">/{{ num(stats.n) }}</span></p>
          <p class="text-xs text-muted">{{ t('unhealthyDaysSub') }}</p>
        </div>
      </div>

      <section class="card rise p-5 sm:p-7">
        <p class="eyebrow mb-4">{{ t('dailyAvg') }}</p>
        <BarChart :bars="dailyBars" :height="170" />
      </section>

      <div class="grid gap-4 sm:gap-5 lg:grid-cols-2">
        <section class="card rise p-5 sm:p-7">
          <p class="eyebrow mb-4">{{ t('calendar') }}</p>
          <CalendarHeatmap :daily="data.daily" :from="from" :to="to" />
          <div class="mt-4 flex flex-wrap gap-x-3 gap-y-1 text-[0.6875rem] text-muted">
            <span v-for="c in ['good', 'moderate', 'usg', 'unhealthy', 'very-unhealthy', 'hazardous']" :key="c" class="inline-flex items-center gap-1.5">
              <span class="size-2.5 rounded-sm" :style="{ background: `var(--aqi-${c})` }" />{{ t(`cat.${c}` as I18nKey) }}
            </span>
          </div>
        </section>
        <section class="card rise p-5 sm:p-7">
          <p class="eyebrow">{{ t('typicalDay') }}</p>
          <p class="mt-1 mb-4 text-xs text-faint">
            {{ t('typicalDaySub') }}<template v-if="peak"> · ↑ {{ peak.hi }} · ↓ {{ peak.lo }}</template>
          </p>
          <BarChart :bars="hourBars" :height="150" />
        </section>
      </div>

      <p class="text-xs leading-relaxed text-faint">
        {{ data.firstTs ? t('historyFrom', { d: fmtDate(data.firstTs) }) : '' }} {{ t('modelled') }}.
      </p>
    </template>
  </div>
</template>
