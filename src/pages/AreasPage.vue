<script setup lang="ts">
import { computed, defineAsyncComponent, onMounted, ref, shallowRef } from 'vue'
import { aqiCategory } from '../../shared/aqi'
import { scoreHour } from '../../shared/ride'
import type { ComparePayload } from '../../shared/types'
import StateBlock from '../components/StateBlock.vue'
import { api } from '../lib/api'
import { ago, fmtHour, num, t, type I18nKey } from '../lib/i18n'
import { area } from '../lib/store'
import { aqiColor, areaName, scoreColor } from '../lib/ui'

const AreaMap = defineAsyncComponent(() => import('../components/AreaMap.vue'))

const data = shallowRef<ComparePayload | null>(null)
const loading = ref(false)
const error = ref<string | null>(null)
const view = ref<'table' | 'map'>('table')

async function load() {
  loading.value = true
  error.value = null
  try {
    data.value = await api.compare()
  } catch (e) {
    error.value = String(e)
  } finally {
    loading.value = false
  }
}
onMounted(load)

const rows = computed(() =>
  (data.value?.rows ?? []).map((r) => ({ ...r, ride: r.current ? scoreHour(r.current) : null })),
)
</script>

<template>
  <div class="space-y-4 sm:space-y-5">
    <div class="rise flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 class="font-display text-3xl font-semibold tracking-tight sm:text-4xl">{{ t('compare') }}</h1>
        <p class="mt-1 text-sm text-muted">
          {{ t('compareSub') }}<template v-if="data"> · {{ fmtHour(data.now) }} · {{ t('updated') }} {{ ago(data.updatedAt) }}</template>
        </p>
      </div>
      <div class="segmented" role="tablist">
        <button type="button" role="tab" class="tab" :aria-selected="view === 'table'" @click="view = 'table'">{{ t('table') }}</button>
        <button type="button" role="tab" class="tab" :aria-selected="view === 'map'" @click="view = 'map'">{{ t('map') }}</button>
      </div>
    </div>

    <StateBlock v-if="!data || !rows.length" :loading="loading" :error="error" :empty="!!data" @retry="load" />

    <template v-else>
      <div class="flex gap-3 rounded-[22px] border border-line bg-surface-2/60 p-4 text-sm leading-relaxed text-muted">
        <svg viewBox="0 0 24 24" class="mt-0.5 size-5 shrink-0 text-signal" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="9" /><path d="M12 11v6M12 7.5v.5" /></svg>
        <p>
          <span class="font-semibold text-fg">{{ t('modelled') }}.</span> {{ t('gridNote') }}
        </p>
      </div>

      <section v-if="view === 'table'" class="card rise overflow-hidden">
        <div class="scroll-thin overflow-x-auto">
          <table class="w-full min-w-[38rem] text-sm">
            <thead class="text-left">
              <tr class="font-mono text-[0.625rem] tracking-wider text-muted uppercase">
                <th class="px-4 py-3 sm:px-6">{{ t('area') }}</th>
                <th class="px-2 py-3">AQI</th>
                <th class="px-2 py-3">PM2.5</th>
                <th class="px-2 py-3">{{ t('todayMax') }}</th>
                <th class="px-2 py-3">{{ t('temp') }}</th>
                <th class="px-2 py-3">{{ t('rain') }}</th>
                <th class="px-4 py-3 text-right sm:px-6">{{ t('rideScore') }}</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-line border-t border-line">
              <tr
                v-for="r in rows"
                :key="r.area"
                class="cursor-pointer transition hover:bg-surface-2/60"
                :class="r.area === area ? 'bg-surface-2/50' : ''"
                @click="area = r.area"
              >
                <td class="px-4 py-3 sm:px-6">
                  <p class="font-semibold">{{ areaName(r.area) }} <span v-if="r.area === area" class="ml-1 text-xs text-signal">●</span></p>
                </td>
                <td class="px-2 py-3">
                  <span class="num inline-flex items-center gap-2 font-semibold">
                    <span class="size-2.5 rounded-full" :style="{ background: aqiColor(r.current?.aqi) }" />{{ num(r.current?.aqi) }}
                  </span>
                  <p v-if="r.current?.aqi != null" class="text-[0.6875rem] text-muted">{{ t(`cat.${aqiCategory(r.current.aqi).id}` as I18nKey) }}</p>
                </td>
                <td class="num px-2 py-3 text-muted">{{ num(r.current?.pm25, 1) }}</td>
                <td class="num px-2 py-3" :style="{ color: aqiColor(r.todayMax) }">{{ num(r.todayMax) }}</td>
                <td class="num px-2 py-3 text-muted">{{ num(r.current?.temp) }}°</td>
                <td class="num px-2 py-3 text-muted">{{ num(r.current?.pprob) }}%</td>
                <td class="px-4 py-3 text-right sm:px-6">
                  <template v-if="r.ride">
                    <span class="num text-lg font-semibold" :style="{ color: scoreColor(r.ride.score) }">{{ num(r.ride.score) }}</span>
                    <p class="text-[0.6875rem] text-muted">{{ t(`verdict.${r.ride.verdict}` as I18nKey) }}</p>
                  </template>
                  <span v-else class="text-faint">—</span>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <section v-else class="card rise p-2 sm:p-3">
        <AreaMap :rows="data.rows" :selected="area" @select="(id: string) => (area = id)" />
        <p class="px-3 pt-2 pb-1 text-[0.6875rem] text-faint">● AQI at each neighbourhood centre (modelled) · Map © OpenStreetMap contributors</p>
      </section>
    </template>
  </div>
</template>
