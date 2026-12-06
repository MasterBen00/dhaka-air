<script setup lang="ts">
import { onMounted, ref } from 'vue'
import AqiCard from '../components/AqiCard.vue'
import HourlyChart from '../components/HourlyChart.vue'
import RideCard from '../components/RideCard.vue'
import ShareDialog from '../components/ShareDialog.vue'
import StateBlock from '../components/StateBlock.vue'
import WeatherCard from '../components/WeatherCard.vue'
import WindowsCard from '../components/WindowsCard.vue'
import { ago, fmtDate, fmtHour, t } from '../lib/i18n'
import { current, dashboard, hourExtremes, loadDashboard, loadError, loading, sunToday, upcoming, windows } from '../lib/store'
import { areaName } from '../lib/ui'

const sharing = ref(false)
onMounted(() => loadDashboard())
</script>

<template>
  <StateBlock v-if="!dashboard || !current" :loading="loading" :error="loadError" :empty="!!dashboard && !current" @retry="loadDashboard(true)" />

  <div v-else class="space-y-4 sm:space-y-5">
    <div class="rise flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 class="font-display text-3xl font-semibold tracking-tight sm:text-4xl">
          {{ areaName(dashboard.area) }}
          <span class="text-gradient">· {{ fmtHour(dashboard.now) }}</span>
        </h1>
        <p class="mt-1 text-sm text-muted">
          {{ fmtDate(dashboard.now) }} · {{ t('updated') }} {{ ago(dashboard.updatedAt) }}
        </p>
      </div>
      <button type="button" class="btn btn-primary btn-sm" @click="sharing = true">
        <svg viewBox="0 0 24 24" class="size-4" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v13M7 8l5-5 5 5" /><path d="M5 14v5a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-5" /></svg>
        {{ t('share') }}
      </button>
    </div>

    <div class="grid gap-4 sm:gap-5 lg:grid-cols-2">
      <AqiCard class="rise" :hour="current" :station="dashboard.station" />
      <RideCard class="rise [animation-delay:60ms]" :ride="current.ride" />
    </div>

    <section class="card rise p-5 [animation-delay:120ms] sm:p-7">
      <div class="mb-4 flex items-center justify-between gap-3">
        <p class="eyebrow">{{ t('next48') }}</p>
        <RouterLink to="/forecast" class="text-sm font-semibold text-signal hover:underline">{{ t('seeForecast') }} →</RouterLink>
      </div>
      <HourlyChart :hours="upcoming" compact :best="hourExtremes.best?.ts" :worst="hourExtremes.worst?.ts" />
    </section>

    <div class="grid gap-4 sm:gap-5 lg:grid-cols-2">
      <WindowsCard class="rise [animation-delay:160ms]" :windows="windows" :forecast="upcoming" :today="dashboard.now.slice(0, 10)" />
      <WeatherCard class="rise [animation-delay:200ms]" :hour="current" :sun="sunToday" />
    </div>

    <ShareDialog
      v-if="sharing"
      :aqi="current.aqi ?? 0"
      :ride="current.ride"
      :date="dashboard.now.slice(0, 10)"
      :area="dashboard.area"
      @close="sharing = false"
    />
  </div>
</template>
