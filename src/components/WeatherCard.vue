<script setup lang="ts">
import { computed } from 'vue'
import type { Hour } from '../../shared/types'
import { fmtHour, num, t } from '../lib/i18n'
import { weatherKey } from '../lib/ui'
import WeatherIcon from './WeatherIcon.vue'

const props = defineProps<{ hour: Hour; sun: { sunrise: string; sunset: string } | null }>()

const tiles = computed(() => [
  { label: t('feelsLike'), value: `${num(props.hour.feels)}°` },
  { label: t('humidity'), value: `${num(props.hour.rh)}%` },
  { label: t('rainChance'), value: `${num(props.hour.pprob)}%`, sub: `${num(props.hour.precip ?? 0, 1)} mm` },
  { label: t('wind'), value: `${num(props.hour.wind)}`, sub: `km/h · ${t('gusts')} ${num(props.hour.gust)}` },
  { label: t('uv'), value: num(props.hour.uv, 1) },
  { label: t('visibility'), value: props.hour.vis == null ? '—' : `${num(props.hour.vis / 1000, props.hour.vis < 10000 ? 1 : 0)}`, sub: 'km' },
])
</script>

<template>
  <section class="card p-5 sm:p-7">
    <p class="eyebrow">{{ t('weather') }}</p>
    <div class="mt-3 flex items-center gap-4">
      <WeatherIcon :code="hour.wcode" :day="hour.is_day !== 0" class="size-16 shrink-0" />
      <div>
        <p class="num text-5xl leading-none font-semibold tracking-tight">{{ num(hour.temp) }}°<span class="text-2xl text-muted">C</span></p>
        <p class="mt-1 text-muted">{{ t(weatherKey(hour.wcode)) }}</p>
      </div>
    </div>
    <div class="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-3">
      <div v-for="tile in tiles" :key="tile.label" class="rounded-2xl border border-line bg-surface-2/60 px-3.5 py-2.5">
        <p class="font-mono text-[0.625rem] tracking-wider text-muted uppercase">{{ tile.label }}</p>
        <p class="num mt-0.5 text-lg font-semibold">{{ tile.value }}</p>
        <p v-if="tile.sub" class="num text-[0.6875rem] text-faint">{{ tile.sub }}</p>
      </div>
    </div>
    <div v-if="sun" class="mt-3 flex justify-between gap-3 rounded-2xl border border-line bg-surface-2/60 px-4 py-2.5 text-sm">
      <span><span class="text-muted">{{ t('sunrise') }}</span> <span class="num font-semibold">{{ fmtHour(sun.sunrise) }}</span></span>
      <span><span class="text-muted">{{ t('sunset') }}</span> <span class="num font-semibold">{{ fmtHour(sun.sunset) }}</span></span>
    </div>
  </section>
</template>
