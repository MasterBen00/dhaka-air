<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { aqiCategory } from '../../shared/aqi'
import { isTypicalRush, SATURDAY_RUSH, WEEKDAY_RUSH } from '../../shared/rush'
import HourlyChart from '../components/HourlyChart.vue'
import StateBlock from '../components/StateBlock.vue'
import WeatherIcon from '../components/WeatherIcon.vue'
import { ago, digits, fmtDate, fmtHour, fmtWeekday, num, t, type I18nKey } from '../lib/i18n'
import { dashboard, hourExtremes, loadDashboard, loadError, loading, upcoming } from '../lib/store'
import { aqiColor, areaName, scoreColor } from '../lib/ui'

onMounted(() => loadDashboard())

const daylightOnly = ref(false)
const tableHours = computed(() => daylightOnly.value ? upcoming.value.filter(hour => hour.is_day === 1) : upcoming.value)
const byTs = computed(() => new Map(upcoming.value.map((h) => [h.ts, h])))
const best = computed(() => (hourExtremes.value.best ? byTs.value.get(hourExtremes.value.best.ts) : null))
const worst = computed(() => (hourExtremes.value.worst ? byTs.value.get(hourExtremes.value.worst.ts) : null))
const band = (b: { from: number; to: number }) => `${digits(String(b.from).padStart(2, '0'))}–${digits(String(b.to).padStart(2, '0'))}`
const quantity = (value: number | null, unit: string) => value === null ? num(null) : `${num(value)}${unit}`
</script>

<template>
  <StateBlock v-if="!dashboard || !upcoming.length" :loading="loading" :error="loadError" :empty="!!dashboard" @retry="loadDashboard(true)" />

  <div v-else class="space-y-4 sm:space-y-5">
    <div class="rise">
      <h1 class="font-display text-3xl font-semibold tracking-tight sm:text-4xl">{{ t('nav.forecast') }} <span class="text-gradient">· {{ areaName(dashboard.area) }}</span></h1>
      <p class="mt-1 text-sm text-muted">
        {{ t('next48') }} · {{ t('modelled') }}
        <template v-if="dashboard.updatedAt !== null"> · {{ t('updated') }} {{ ago(dashboard.updatedAt) }}</template>
      </p>
    </div>

    <section class="card rise p-5 sm:p-7">
      <HourlyChart :hours="upcoming" :best="best?.ts" :worst="worst?.ts" />
    </section>

    <div class="grid gap-4 sm:grid-cols-2 sm:gap-5">
      <section v-for="m in [{ h: best, label: t('bestHour') }, { h: worst, label: t('worstHour') }]" :key="m.label" class="card rise p-5 sm:p-6">
        <template v-if="m.h">
          <p class="eyebrow">{{ m.label }}</p>
          <div class="mt-2 flex items-end justify-between gap-3">
            <div>
              <p class="font-display text-2xl font-semibold">{{ fmtHour(m.h.ts) }}</p>
              <p class="text-sm text-muted">{{ fmtDate(m.h.ts) }}</p>
            </div>
            <div class="text-right">
              <p class="num text-4xl font-semibold" :style="{ color: scoreColor(m.h.ride.score) }">{{ num(m.h.ride.score) }}</p>
              <p class="text-sm font-semibold" :style="{ color: scoreColor(m.h.ride.score) }">{{ t(`verdict.${m.h.ride.verdict}` as I18nKey) }}</p>
            </div>
          </div>
          <p class="num mt-3 text-xs text-muted">
            AQI {{ num(m.h.aqi) }} · PM2.5 {{ num(m.h.pm25, 1) }} · {{ quantity(m.h.temp, '°') }} · {{ t('rain') }} {{ quantity(m.h.pprob, '%') }}
          </p>
        </template>
      </section>
    </div>

    <section class="card rise overflow-hidden">
      <label class="flex items-center gap-2 border-b border-line px-4 py-3 text-sm sm:px-6">
        <input v-model="daylightOnly" type="checkbox" />
        {{ t('daylightOnly') }}
      </label>
      <p v-if="!tableHours.length" class="px-4 py-5 text-sm text-muted sm:px-6" role="status">{{ t('noDaylightHours') }}</p>
      <div v-else class="scroll-thin max-h-[32rem] overflow-auto">
        <table class="w-full min-w-[40rem] text-sm">
          <thead class="sticky top-0 z-10 bg-surface text-left">
            <tr class="font-mono text-[0.625rem] tracking-wider text-muted uppercase">
              <th class="px-4 py-3 sm:px-6">{{ t('hour') }}</th>
              <th class="px-2 py-3">AQI</th>
              <th class="px-2 py-3">PM2.5</th>
              <th class="px-2 py-3">{{ t('weather') }}</th>
              <th class="px-2 py-3">{{ t('rain') }}</th>
              <th class="px-2 py-3">{{ t('wind') }}</th>
              <th class="px-4 py-3 text-right sm:px-6">{{ t('score') }}</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-line border-t border-line">
            <template v-for="(h, index) in tableHours" :key="h.ts">
              <tr v-if="h.ts.slice(0, 10) !== tableHours[index - 1]?.ts.slice(0, 10)" class="bg-surface-2/60">
                <td colspan="7" class="px-4 py-1.5 text-xs font-semibold text-muted sm:px-6">{{ fmtDate(h.ts) }}</td>
              </tr>
              <tr :class="h.is_day === 0 ? 'bg-surface-2/30' : ''">
                <td class="px-4 py-2.5 whitespace-nowrap sm:px-6">
                  <span class="font-semibold">{{ fmtHour(h.ts) }}</span>
                  <span v-if="isTypicalRush(h.ts)" class="ml-2 inline-block size-1.5 rounded-full bg-faint align-middle" :title="t('rushOverlap')" />
                </td>
                <td class="num px-2 py-2.5" :title="h.aqi === null ? t('forecastMissing') : t(`cat.${aqiCategory(h.aqi).id}` as I18nKey)">
                  <span class="inline-flex items-center gap-1.5"><span class="size-2 rounded-full" :style="{ background: aqiColor(h.aqi) }" />{{ num(h.aqi) }}</span>
                </td>
                <td class="num px-2 py-2.5 text-muted">{{ num(h.pm25, 1) }}</td>
                <td class="px-2 py-2.5">
                  <span class="inline-flex items-center gap-1.5"><WeatherIcon :code="h.wcode" :day="h.is_day !== 0" class="size-5" /><span class="num">{{ quantity(h.temp, '°') }}</span><span v-if="h.feels !== null" class="num text-xs text-faint">({{ quantity(h.feels, '°') }})</span></span>
                </td>
                <td class="num px-2 py-2.5 text-muted">{{ quantity(h.pprob, '%') }} <span class="text-xs text-faint">{{ num(h.precip, 1) }}</span></td>
                <td class="num px-2 py-2.5 text-muted">{{ num(h.gust) }}</td>
                <td class="num px-4 py-2.5 text-right font-semibold sm:px-6" :style="{ color: scoreColor(h.ride.score) }" :title="t(`verdict.${h.ride.verdict}` as I18nKey)">
                  {{ num(h.ride.score) }}
                </td>
              </tr>
            </template>
          </tbody>
        </table>
      </div>
      <p class="border-t border-line px-4 py-2.5 text-xs text-faint sm:px-6">PM2.5 µg/m³ · {{ t('rain') }} %, mm · {{ t('wind') }}: {{ t('gusts') }} km/h · {{ t('forecastMissing') }}</p>
    </section>

    <section class="card rise p-5 sm:p-7">
      <p class="eyebrow">{{ t('typicalRush') }}</p>
      <div class="mt-3 flex flex-wrap gap-2 text-sm">
        <!-- 2026-11-22 is a Sunday: used only to get localised weekday names -->
        <span class="chip !normal-case">{{ fmtWeekday('2026-11-22') }}–{{ fmtWeekday('2026-11-26') }} · {{ WEEKDAY_RUSH.map(band).join(', ') }}</span>
        <span class="chip !normal-case">{{ fmtWeekday('2026-11-28') }} · {{ SATURDAY_RUSH.map(band).join(', ') }}</span>
        <span class="chip !normal-case">{{ fmtWeekday('2026-11-27') }} · —</span>
      </div>
      <p class="mt-3 text-sm leading-relaxed text-muted">{{ t('rushNote') }}</p>
    </section>
  </div>
</template>
