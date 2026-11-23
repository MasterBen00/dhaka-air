import { computed, ref, shallowRef, watch } from 'vue'
import { DEFAULT_AREA, findArea } from '../../shared/areas'
import { bestWindows, extremes, scoreHour, type RideScore } from '../../shared/ride'
import type { DashboardPayload, Hour } from '../../shared/types'
import { api } from './api'

const AREA_KEY = 'dhaka-air-area'
const savedArea = () => {
  try {
    return findArea(localStorage.getItem(AREA_KEY))?.id ?? DEFAULT_AREA
  } catch {
    return DEFAULT_AREA
  }
}

export const area = ref<string>(savedArea())
watch(area, (a) => {
  try {
    localStorage.setItem(AREA_KEY, a)
  } catch {
    /* ignore */
  }
})

export const dashboard = shallowRef<DashboardPayload | null>(null)
export const loading = ref(false)
export const loadError = ref<string | null>(null)

let inflight: Promise<void> | null = null
export function loadDashboard(force = false): Promise<void> {
  if (!force && dashboard.value?.area === area.value) return Promise.resolve()
  if (inflight) return inflight
  loading.value = true
  loadError.value = null
  const want = area.value
  inflight = api
    .dashboard(want)
    .then((d) => {
      if (want === area.value) dashboard.value = d
    })
    .catch((e) => {
      loadError.value = String(e)
    })
    .finally(() => {
      loading.value = false
      inflight = null
      if (want !== area.value) void loadDashboard()
    })
  return inflight
}
watch(area, () => void loadDashboard())

export interface ScoredHourFull extends Hour {
  ride: RideScore
}

/** Hours with their ride score, from "now" on (next 48 h). */
export const upcoming = computed<ScoredHourFull[]>(() => {
  const d = dashboard.value
  if (!d) return []
  return d.hours.filter((h) => h.ts >= d.now).slice(0, 48).map((h) => ({ ...h, ride: scoreHour(h) }))
})

/** Past 24 h + next 48 h with scores (for charts). */
export const allScored = computed<ScoredHourFull[]>(() => (dashboard.value?.hours ?? []).map((h) => ({ ...h, ride: scoreHour(h) })))

export const current = computed<ScoredHourFull | null>(() => upcoming.value[0] ?? null)

export const windows = computed(() =>
  bestWindows(upcoming.value.map((h) => ({ ts: h.ts, score: h.ride.score, mask: h.ride.mask }))),
)
export const hourExtremes = computed(() =>
  extremes(upcoming.value.map((h) => ({ ts: h.ts, score: h.ride.score, mask: h.ride.mask }))),
)

/** Today's sunrise / sunset. */
export const sunToday = computed(() => {
  const d = dashboard.value
  return d?.sun.find((s) => s.date === d.now.slice(0, 10)) ?? null
})
