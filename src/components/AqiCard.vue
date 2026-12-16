<script setup lang="ts">
import { computed } from 'vue'
import { POLLUTANTS, aqiCategory, mainPollutant, type PollutantId } from '../../shared/aqi'
import type { Hour, StationReading } from '../../shared/types'
import { digits, num, t, type I18nKey } from '../lib/i18n'
import { aqiColor, catColor } from '../lib/ui'

const props = defineProps<{ hour: Hour; station: StationReading | null }>()

// A missing AQI must not read as "Good": no category, neutral colour.
const cat = computed(() => (props.hour.aqi == null ? null : aqiCategory(props.hour.aqi)))
const color = computed(() => (cat.value ? catColor(cat.value.id) : 'var(--c-faint)'))
const main = computed(() =>
  mainPollutant({
    pm25: props.hour.aqi_pm25,
    pm10: props.hour.aqi_pm10,
    no2: props.hour.aqi_no2,
    o3: props.hour.aqi_o3,
    co: props.hour.aqi_co,
    so2: props.hour.aqi_so2,
  }),
)
const subIndex = (id: PollutantId) =>
  ({ pm25: props.hour.aqi_pm25, pm10: props.hour.aqi_pm10, no2: props.hour.aqi_no2, o3: props.hour.aqi_o3, co: props.hour.aqi_co, so2: props.hour.aqi_so2 })[id]
const pollutants = computed(() =>
  POLLUTANTS.map((p) => ({ ...p, value: props.hour[p.id] as number | null, sub: subIndex(p.id) })),
)
/** Position of the marker on the 0–300+ scale bar. */
const scalePos = computed(() => Math.min(100, ((props.hour.aqi ?? 0) / 350) * 100))
</script>

<template>
  <section class="card card-glow overflow-hidden p-5 sm:p-7">
    <div
      class="pointer-events-none absolute -top-24 -left-16 size-72 rounded-full opacity-25 blur-3xl"
      :style="{ background: color }"
      aria-hidden="true"
    />
    <div class="relative flex flex-wrap items-start justify-between gap-2">
      <div>
        <p class="eyebrow">{{ t('usAqi') }} <span v-if="main === 'pm25' || main === 'pm10'">· {{ t('pmWindow') }}</span></p>
        <p class="mt-1 text-xs text-faint">{{ t('modelled') }}</p>
      </div>
      <span class="chip whitespace-nowrap !text-fg" :style="{ borderColor: `color-mix(in oklab, ${color} 50%, transparent)` }">
        <span class="size-2 rounded-full" :style="{ background: color }" />
        {{ t('mainPollutant') }}: {{ main ? POLLUTANTS.find((p) => p.id === main)!.label : '—' }}
      </span>
    </div>

    <div class="relative mt-4 flex flex-wrap items-end gap-x-5 gap-y-2">
      <span class="num text-[5.5rem] leading-[0.85] font-semibold tracking-tighter sm:text-[7rem]" :style="{ color }">{{ num(hour.aqi) }}</span>
      <div class="pb-2">
        <p class="font-display text-2xl leading-tight font-semibold sm:text-3xl">{{ cat ? t(`cat.${cat.id}` as I18nKey) : '—' }}</p>
        <p class="num mt-1 text-sm text-muted">PM2.5 {{ num(hour.pm25, 1) }} µg/m³</p>
      </div>
    </div>

    <!-- AQI scale -->
    <div class="relative mt-5">
      <div class="flex h-2 overflow-hidden rounded-full">
        <span class="flex-[50]" style="background: var(--aqi-good)" />
        <span class="flex-[50]" style="background: var(--aqi-moderate)" />
        <span class="flex-[50]" style="background: var(--aqi-usg)" />
        <span class="flex-[50]" style="background: var(--aqi-unhealthy)" />
        <span class="flex-[100]" style="background: var(--aqi-very-unhealthy)" />
        <span class="flex-[50]" style="background: var(--aqi-hazardous)" />
      </div>
      <span
        v-if="hour.aqi != null"
        class="absolute -top-1 size-4 -translate-x-1/2 rounded-full border-[3px] border-ink bg-fg shadow"
        :style="{ left: `${scalePos}%` }"
        aria-hidden="true"
      />
      <div class="num mt-1.5 flex justify-between text-[0.625rem] text-faint">
        <span>{{ digits(0) }}</span><span>{{ digits(100) }}</span><span>{{ digits(200) }}</span><span>{{ digits(300) }}+</span>
      </div>
    </div>

    <p v-if="cat" class="relative mt-4 text-[0.95rem] leading-relaxed text-fg/90">{{ t(`health.${cat.id}` as I18nKey) }}</p>

    <div class="relative mt-5 grid grid-cols-3 gap-2 sm:grid-cols-6">
      <div
        v-for="p in pollutants"
        :key="p.id"
        class="rounded-2xl border border-line bg-surface-2/70 px-3 py-2.5"
        :class="p.id === main ? 'ring-1 ring-line-strong' : ''"
      >
        <p class="font-mono text-[0.625rem] tracking-wider text-muted uppercase">{{ p.label }}</p>
        <p class="num mt-0.5 text-base font-semibold">{{ num(p.value, p.value != null && p.value < 10 ? 1 : 0) }}</p>
        <div class="mt-1.5 h-1 overflow-hidden rounded-full bg-line">
          <div class="h-full rounded-full" :style="{ width: `${Math.min(100, ((p.sub ?? 0) / 200) * 100)}%`, background: aqiColor(p.sub) }" />
        </div>
      </div>
    </div>
    <p class="relative mt-3 text-[0.6875rem] text-faint">µg/m³ · {{ t('aqiNote') }}</p>

    <a
      v-if="station"
      :href="station.url"
      target="_blank"
      rel="noopener"
      class="relative mt-4 flex items-center justify-between gap-3 rounded-2xl border border-line bg-surface-2/70 px-4 py-3 text-sm transition hover:border-line-strong"
    >
      <span>
        <span class="eyebrow block">{{ t('station') }}</span>
        <span class="text-xs text-muted">{{ station.name }} · {{ t('stationNote') }}</span>
      </span>
      <span class="num text-2xl font-semibold" :style="{ color: aqiColor(station.aqi) }">{{ num(station.aqi) }}</span>
    </a>
  </section>
</template>
