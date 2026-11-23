import type { ComparePayload, DashboardPayload, HistoryPayload } from '../../shared/types'

async function get<T>(path: string): Promise<T> {
  const res = await fetch(path, { headers: { accept: 'application/json' } })
  if (!res.ok) throw new Error(`${res.status} ${res.statusText}`)
  return (await res.json()) as T
}

export const api = {
  dashboard: (area: string) => get<DashboardPayload>(`/api/dashboard?area=${encodeURIComponent(area)}`),
  history: (area: string, days: number) => get<HistoryPayload>(`/api/history?area=${encodeURIComponent(area)}&days=${days}`),
  compare: () => get<ComparePayload>('/api/compare'),
}
