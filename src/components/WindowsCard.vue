<script setup lang="ts">
import { computed, ref } from 'vue'
import { planWindows, windowDrivers, type RideWindow } from '../../shared/ride'
import { isTypicalRush } from '../../shared/rush'
import { addHours, dhakaMinuteKey } from '../../shared/time'
import { fmtDate, fmtHour, num, t, type I18nKey } from '../lib/i18n'
import type { ScoredHourFull } from '../lib/store'
import { scoreColor } from '../lib/ui'

const props = defineProps<{ windows: RideWindow[]; forecast: ScoredHourFull[]; today: string }>()

const earliest = () => dhakaMinuteKey(Math.ceil(Date.now() / 60_000) * 60_000)
const from = ref(earliest())
const to = ref(props.forecast.length ? addHours(props.forecast.at(-1)!.ts, 1) : '')
const duration = ref(60)
const request = ref<{ from: string; to: string; minutes: number; when: string } | null>(null)
const invalidRange = ref(false)
const results = computed(() => {
  const plan = request.value
  if (plan) return planWindows(props.forecast, plan.from < plan.when ? plan.when : plan.from, plan.to, plan.minutes)
  return props.windows.map((window) => ({ ...window, drivers: windowDrivers(window, props.forecast) }))
})

function findRides() {
  invalidRange.value = from.value >= to.value
  if (invalidRange.value) return
  request.value = { from: from.value, to: to.value, minutes: duration.value, when: earliest() }
}

function reset() {
  request.value = null
  invalidRange.value = false
}

const overlapsRush = (w: RideWindow) => {
  for (let ts = w.start.slice(0, 13) + ':00'; ts < w.endExclusive; ts = addHours(ts, 1)) {
    if (isTypicalRush(ts)) return true
  }
  return false
}
const dayLabel = (ts: string) => (ts.slice(0, 10) === props.today ? t('today') : fmtDate(ts, true))
</script>

<template>
  <section class="card p-5 sm:p-7">
    <p class="eyebrow">{{ t('bestWindows') }}</p>
    <form class="mt-4 grid gap-3 sm:grid-cols-2" @submit.prevent="findRides">
      <p class="text-sm text-muted sm:col-span-2">{{ t('planner.timezone') }}</p>
      <label class="min-w-0 text-xs font-semibold text-muted">
        {{ t('planner.from') }}
        <input v-model="from" type="datetime-local" required class="mt-1 block w-full rounded-lg border border-line bg-surface-2 px-2 py-2 text-sm text-ink">
      </label>
      <label class="min-w-0 text-xs font-semibold text-muted">
        {{ t('planner.to') }}
        <input v-model="to" type="datetime-local" required class="mt-1 block w-full rounded-lg border border-line bg-surface-2 px-2 py-2 text-sm text-ink">
      </label>
      <label class="text-xs font-semibold text-muted">
        {{ t('planner.duration') }}
        <input v-model.number="duration" type="number" min="1" max="2880" step="1" required class="mt-1 block w-full rounded-lg border border-line bg-surface-2 px-2 py-2 text-sm text-ink">
      </label>
      <div class="flex flex-wrap items-end gap-2">
        <button class="btn btn-primary btn-sm" type="submit">{{ t('planner.find') }}</button>
        <button v-if="request || invalidRange" class="btn btn-sm" type="button" @click="reset">{{ t('planner.reset') }}</button>
      </div>
      <p v-if="invalidRange" class="text-sm font-semibold text-muted sm:col-span-2" role="alert">{{ t('planner.invalid') }}</p>
    </form>
    <p class="mt-4 text-xs text-faint" aria-live="polite">{{ request ? t('planner.ranked') : t('bestWindowsSub') }}</p>
    <p v-if="!results.length" class="mt-3 text-sm text-muted">{{ request ? t('planner.empty') : t('noWindows') }}</p>
    <ol v-else class="mt-4 space-y-2.5">
      <li
        v-for="(w, i) in results"
        :key="w.start"
        class="flex items-center gap-3 rounded-2xl border border-line bg-surface-2/60 px-3.5 py-3"
      >
        <span class="num grid size-7 shrink-0 place-items-center rounded-full text-xs font-bold" :class="i === 0 ? 'bg-signal text-white' : 'bg-raised text-muted'">{{ num(i + 1) }}</span>
        <div class="min-w-0 flex-1">
          <p class="font-semibold">
            {{ fmtHour(w.start) }} – {{ fmtHour(w.endExclusive) }}
            <span v-if="dayLabel(w.start)" class="ml-1 text-sm font-normal text-muted">· {{ dayLabel(w.start) }}</span>
            <span v-if="w.start.slice(0, 10) !== w.endExclusive.slice(0, 10)" class="ml-1 text-sm font-normal text-muted">→ {{ dayLabel(w.endExclusive) }}</span>
          </p>
          <p class="mt-1 text-xs text-muted">
            <template v-if="w.drivers.length">
              {{ t('planner.drivers') }}
              {{ w.drivers.map(factor => `${t(`factor.${factor.id}` as I18nKey)} −${num(factor.penalty, factor.penalty % 1 ? 1 : 0)}`).join(' · ') }}
            </template>
            <template v-else>{{ t('planner.noPenalties') }}</template>
          </p>
          <p class="mt-0.5 flex flex-wrap gap-x-3 gap-y-1 text-xs text-muted">
            <span v-if="w.mask" class="inline-flex items-center gap-1"><span class="size-1.5 rounded-full" style="background: var(--aqi-usg)" />N95</span>
            <span v-if="overlapsRush(w)" class="inline-flex items-center gap-1"><span class="size-1.5 rounded-full bg-faint" />{{ t('rushOverlap') }}</span>
          </p>
        </div>
        <div class="text-right">
          <span class="num text-xl font-semibold" :style="{ color: scoreColor(w.avg) }">{{ num(w.avg) }}</span>
          <span class="block font-mono text-[0.625rem] tracking-wider text-faint uppercase">{{ t('avg') }}</span>
        </div>
      </li>
    </ol>
  </section>
</template>
