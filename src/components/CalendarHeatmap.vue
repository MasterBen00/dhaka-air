<script setup lang="ts">
import { computed } from 'vue'
import { addDays } from '../../shared/time'
import type { HistoryDay } from '../../shared/types'
import { fmtDate, fmtWeekday, num } from '../lib/i18n'
import { aqiColor } from '../lib/ui'

const props = defineProps<{ daily: HistoryDay[]; from: string; to: string }>()

const byDate = computed(() => new Map(props.daily.map((d) => [d.date, d])))

/** Columns are weeks (Sunday first), rows are weekdays. */
const weeks = computed(() => {
  const start = new Date(`${props.from}T00:00:00Z`)
  let d = addDays(props.from, -start.getUTCDay())
  const out: { date: string; inRange: boolean; day: HistoryDay | undefined }[][] = []
  while (d <= props.to) {
    const col = []
    for (let i = 0; i < 7; i++) {
      col.push({ date: d, inRange: d >= props.from && d <= props.to, day: byDate.value.get(d) })
      d = addDays(d, 1)
    }
    out.push(col)
  }
  return out
})
/** Label a column with the month when it holds the 1st; the first column too unless a 1st is right next to it. */
function monthLabel(ci: number): string {
  const col = weeks.value[ci]
  const first = col.find((c) => c.inRange && c.date.endsWith('-01'))
  if (first) return fmtDate(first.date, false)
  if (ci === 0) {
    const soon = weeks.value.slice(1, 3).some((w) => w.some((c) => c.inRange && c.date.endsWith('-01')))
    const firstIn = col.find((c) => c.inRange)
    return soon || !firstIn ? '' : fmtDate(firstIn.date, false)
  }
  return ''
}
const weekdays = ['2026-11-22', '2026-11-24', '2026-11-26', '2026-11-28'] // Sun, Tue, Thu, Sat
</script>

<template>
  <div class="scroll-thin flex gap-2 overflow-x-auto pb-1">
    <div class="grid shrink-0 grid-rows-7 gap-1 pt-5 text-[0.625rem] text-faint">
      <span v-for="i in 7" :key="i" class="flex h-4 items-center sm:h-5">{{ i % 2 === 1 ? fmtWeekday(weekdays[(i - 1) / 2]) : '' }}</span>
    </div>
    <div class="flex gap-1">
      <div v-for="(col, ci) in weeks" :key="ci" class="flex flex-col gap-1">
        <span class="h-4 text-[0.625rem] whitespace-nowrap text-faint">{{ monthLabel(ci) }}</span>
        <span
          v-for="c in col"
          :key="c.date"
          class="size-4 rounded-[5px] sm:size-5"
          :style="{
            background: c.day ? aqiColor(c.day.avg) : 'var(--c-nodata)',
            opacity: c.inRange ? 1 : 0.15,
          }"
          :title="c.day ? `${fmtDate(c.date)} · AQI ${num(c.day.avg)} (${num(c.day.min)}–${num(c.day.max)})` : fmtDate(c.date)"
        />
      </div>
    </div>
  </div>
</template>
