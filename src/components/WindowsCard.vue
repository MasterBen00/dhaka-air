<script setup lang="ts">
import type { RideWindow } from '../../shared/ride'
import { isTypicalRush } from '../../shared/rush'
import { addHours } from '../../shared/time'
import { fmtDate, fmtHour, num, t } from '../lib/i18n'
import { scoreColor } from '../lib/ui'

const props = defineProps<{ windows: RideWindow[]; today: string }>()

const overlapsRush = (w: RideWindow) => {
  for (let ts = w.start; ts <= w.end; ts = addHours(ts, 1)) if (isTypicalRush(ts)) return true
  return false
}
const dayLabel = (ts: string) => (ts.slice(0, 10) === props.today ? t('today') : fmtDate(ts, true))
</script>

<template>
  <section class="card p-5 sm:p-7">
    <p class="eyebrow">{{ t('bestWindows') }}</p>
    <p class="mt-1 text-xs text-faint">{{ t('bestWindowsSub') }}</p>
    <p v-if="!windows.length" class="mt-4 text-sm text-muted">{{ t('noWindows') }}</p>
    <ol v-else class="mt-4 space-y-2.5">
      <li
        v-for="(w, i) in windows"
        :key="w.start"
        class="flex items-center gap-3 rounded-2xl border border-line bg-surface-2/60 px-3.5 py-3"
      >
        <span class="num grid size-7 shrink-0 place-items-center rounded-full text-xs font-bold" :class="i === 0 ? 'bg-signal text-white' : 'bg-raised text-muted'">{{ num(i + 1) }}</span>
        <div class="min-w-0 flex-1">
          <p class="font-semibold">
            {{ fmtHour(w.start) }} – {{ fmtHour(addHours(w.end, 1)) }}
            <span v-if="dayLabel(w.start)" class="ml-1 text-sm font-normal text-muted">· {{ dayLabel(w.start) }}</span>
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
