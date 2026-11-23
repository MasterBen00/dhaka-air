<script setup lang="ts">
import { computed } from 'vue'
import type { Factor, RideScore } from '../../shared/ride'
import { num, t, type I18nKey } from '../lib/i18n'
import { VERDICT_COLOR } from '../lib/ui'
import ScoreRing from './ScoreRing.vue'

const props = defineProps<{ ride: RideScore }>()
const color = computed(() => VERDICT_COLOR[props.ride.verdict])

function describe(f: Factor): string {
  switch (f.id) {
    case 'air':
      return t('factorDesc.air', { v: num(f.value), x: num(f.extra ?? null, 1) })
    case 'rain':
      return t('factorDesc.rain', { v: num(f.value), x: num(f.extra ?? 0, 1) })
    case 'heat':
      return t('factorDesc.heat', { v: num(f.value) })
    case 'wind':
      return t('factorDesc.wind', { v: num(f.value) })
    case 'visibility':
      return t('factorDesc.visibility', { v: f.value == null ? '—' : num(f.value / 1000, f.value < 10000 ? 1 : 0) })
    case 'uv':
      return t('factorDesc.uv', { v: num(f.value, 1) })
    case 'night':
      return f.value === 0 ? t('factorDesc.night') : t('factorDesc.day')
  }
}
/** Sorted: biggest penalty first, so "why" reads top-down. */
const factors = computed(() => [...props.ride.factors].sort((a, b) => b.penalty - a.penalty || b.max - a.max))
</script>

<template>
  <section class="card overflow-hidden p-5 sm:p-7">
    <div class="flex items-start justify-between gap-3">
      <div>
        <p class="eyebrow">{{ t('rideScore') }} · {{ t('rideNow') }}</p>
        <h2 class="mt-1 font-display text-xl font-semibold tracking-tight sm:text-2xl">{{ t('shouldRide') }}</h2>
      </div>
      <RouterLink to="/about#score" class="btn btn-ghost btn-sm shrink-0">{{ t('howScored') }}</RouterLink>
    </div>

    <div class="mt-5 flex flex-col items-center gap-5 sm:flex-row sm:items-center">
      <ScoreRing :value="ride.score" :color="color" :size="168" :stroke="13">
        <span class="num block text-5xl font-semibold tracking-tight">{{ num(ride.score) }}</span>
        <span class="num block text-[0.6875rem] tracking-[0.16em] text-faint uppercase">/ {{ num(100) }}</span>
      </ScoreRing>
      <div class="text-center sm:text-left">
        <p class="font-display text-4xl font-semibold tracking-tight" :style="{ color }">{{ t(`verdict.${ride.verdict}` as I18nKey) }}</p>
        <p class="mt-1 text-muted">{{ t(`verdictMsg.${ride.verdict}` as I18nKey) }}</p>
        <p
          class="mt-3 inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-sm font-semibold"
          :class="ride.mask ? 'border-[color-mix(in_oklab,var(--aqi-usg)_45%,transparent)] bg-[color-mix(in_oklab,var(--aqi-usg)_12%,transparent)] text-fg' : 'border-line text-muted'"
        >
          <svg viewBox="0 0 24 24" class="size-4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" :style="ride.mask ? { color: 'var(--aqi-usg)' } : {}">
            <path d="M4 9c3-1 5-2 8-2s5 1 8 2v4c0 3-4 6-8 6s-8-3-8-6V9Z" /><path d="M8 12h8M9 15h6" /><path d="M4 10 2 9M20 10l2-1" />
          </svg>
          {{ ride.mask ? t('mask') : t('noMask') }}
        </p>
      </div>
    </div>

    <h3 class="eyebrow mt-6 mb-3">{{ t('breakdown') }}</h3>
    <ul class="space-y-2.5">
      <li v-for="f in factors" :key="f.id" class="grid grid-cols-[1fr_auto] items-center gap-x-3 gap-y-1">
        <div class="min-w-0">
          <span class="text-sm font-semibold">{{ t(`factor.${f.id}` as I18nKey) }}</span>
          <span class="ml-2 text-xs text-muted">{{ describe(f) }}</span>
        </div>
        <span class="num text-sm font-semibold" :class="f.penalty > 0 ? 'text-fg' : 'text-faint'">
          {{ f.penalty > 0 ? '−' : '' }}{{ num(f.penalty, f.penalty % 1 ? 1 : 0) }}
        </span>
        <div class="col-span-2 h-1.5 overflow-hidden rounded-full bg-line">
          <div
            class="h-full rounded-full transition-[width] duration-700"
            :style="{
              width: `${(f.penalty / f.max) * 100}%`,
              background: f.penalty / f.max > 0.6 ? 'var(--aqi-unhealthy)' : f.penalty / f.max > 0.3 ? 'var(--aqi-usg)' : 'var(--aqi-moderate)',
            }"
          />
        </div>
      </li>
    </ul>
    <p class="mt-3 text-xs text-faint">100 − {{ num(ride.factors.reduce((s, f) => s + f.penalty, 0), 1) }} {{ t('points') }} = {{ num(ride.score) }}</p>
  </section>
</template>
