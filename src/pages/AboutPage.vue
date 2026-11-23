<script setup lang="ts">
import { onMounted } from 'vue'
import { useRoute } from 'vue-router'
import { AQI_CATEGORIES } from '../../shared/aqi'
import { AREAS } from '../../shared/areas'
import { CURVES, MAX_PENALTY, VERDICT_THRESHOLDS } from '../../shared/ride'
import { lang, t, type I18nKey } from '../lib/i18n'
import { VERDICT_COLOR, catColor } from '../lib/ui'

const route = useRoute()
onMounted(() => {
  if (route.hash) document.querySelector(route.hash)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
})

const pts = (p: [number, number][], unit: string) => p.map(([x, y]) => `${x}${unit} → ${y}`).join(' · ')

const factors = [
  { id: 'air', input: "AQI from this hour's PM2.5 (EPA 2024 breakpoints); US AQI if PM2.5 is missing", curve: pts(CURVES.air, '') },
  { id: 'rain', input: 'Rain probability % plus rain amount mm/h, capped together', curve: `${pts(CURVES.rainProb, '%')}  +  ${pts(CURVES.rainAmount, ' mm')}` },
  { id: 'heat', input: 'Feels-like temperature °C (hot side, and a small cold side)', curve: `${pts(CURVES.heat, '°')}  ·  cold: ${pts(CURVES.cold, '°')}` },
  { id: 'wind', input: 'Wind gusts km/h (1.5 × mean wind if gusts are missing)', curve: pts(CURVES.wind, ' km/h') },
  { id: 'visibility', input: 'Visibility m (winter fog and haze)', curve: pts(CURVES.visibility, ' m') },
  { id: 'uv', input: 'UV index, daytime only (you are exposed on a bike)', curve: pts(CURVES.uv, '') },
  { id: 'night', input: 'Is it dark? (is_day = 0)', curve: `dark → ${MAX_PENALTY.night}` },
] as const

const verdicts = [
  { id: 'great', rule: `score ≥ ${VERDICT_THRESHOLDS.great}` },
  { id: 'ok', rule: `${VERDICT_THRESHOLDS.ok}–${VERDICT_THRESHOLDS.great - 1}` },
  { id: 'mask', rule: `${VERDICT_THRESHOLDS.careful}–${VERDICT_THRESHOLDS.ok - 1}, and the mask flag is on` },
  { id: 'caution', rule: `${VERDICT_THRESHOLDS.careful}–${VERDICT_THRESHOLDS.ok - 1}, mask flag off (weather is the issue)` },
  { id: 'avoid', rule: `score < ${VERDICT_THRESHOLDS.careful}` },
] as const
</script>

<template>
  <div class="mx-auto max-w-3xl space-y-5">
    <div class="rise">
      <h1 class="font-display text-3xl font-semibold tracking-tight sm:text-4xl">{{ t('nav.about') }}</h1>
      <p class="mt-2 leading-relaxed text-muted">
        Dhaka Air shows modelled air quality and weather for Dhaka, and turns them into one number for motorbike riders.
        Everything below is the exact logic the app runs; nothing is hidden or invented.
      </p>
      <p v-if="lang === 'bn'" class="mt-2 leading-relaxed text-muted">
        এই পাতার বিস্তারিত হিসাব ইংরেজিতে রাখা হয়েছে, যাতে সূত্রটি হুবহু কোডের সঙ্গে মেলে।
      </p>
    </div>

    <section id="score" class="card scroll-mt-6 p-5 sm:p-7">
      <p class="eyebrow">{{ t('rideScore') }}</p>
      <h2 class="mt-1 font-display text-2xl font-semibold">How the ride score works</h2>
      <p class="mt-3 rounded-2xl bg-surface-2 px-4 py-3 font-mono text-sm">score = clamp(100 − Σ penalties, 0, 100)</p>
      <p class="mt-3 text-sm leading-relaxed text-muted">
        Each factor is a piecewise-linear curve through the points below (flat outside them), computed per hour. The breakdown on the Now page
        shows each factor's penalty, so you can always see why the score is what it is. The formula is unit-tested.
      </p>
      <div class="scroll-thin mt-4 overflow-x-auto">
        <table class="w-full min-w-[34rem] text-sm">
          <thead class="text-left font-mono text-[0.625rem] tracking-wider text-muted uppercase">
            <tr><th class="py-2 pr-3">Factor</th><th class="py-2 pr-3">Input</th><th class="py-2 pr-3">Curve (value → penalty)</th><th class="py-2 text-right">Max</th></tr>
          </thead>
          <tbody class="divide-y divide-line border-t border-line align-top">
            <tr v-for="f in factors" :key="f.id">
              <td class="py-2.5 pr-3 font-semibold whitespace-nowrap">{{ t(`factor.${f.id}` as I18nKey) }}</td>
              <td class="py-2.5 pr-3 text-muted">{{ f.input }}</td>
              <td class="num py-2.5 pr-3 text-xs text-muted">{{ f.curve }}</td>
              <td class="num py-2.5 text-right font-semibold">−{{ MAX_PENALTY[f.id] }}</td>
            </tr>
          </tbody>
        </table>
      </div>
      <h3 class="eyebrow mt-6 mb-2">Verdicts</h3>
      <ul class="space-y-1.5 text-sm">
        <li v-for="v in verdicts" :key="v.id" class="flex gap-3">
          <span class="w-28 shrink-0 font-semibold" :style="{ color: VERDICT_COLOR[v.id] }">{{ t(`verdict.${v.id}` as I18nKey) }}</span>
          <span class="num text-muted">{{ v.rule }}</span>
        </li>
      </ul>
      <h3 class="eyebrow mt-6 mb-2">Mask flag (N95)</h3>
      <p class="text-sm leading-relaxed text-muted">On when this hour's PM2.5 maps to an AQI above 100 (unhealthy for sensitive groups and worse); the US AQI is used only if PM2.5 is missing. It uses the same input as the air factor, so the flag and the score never disagree. Riders breathe street-level air with no filter, so we flag it early.</p>
      <h3 class="eyebrow mt-6 mb-2">Best riding windows</h3>
      <p class="text-sm leading-relaxed text-muted">
        Over the next 48 hours, skipping 23:00–05:00: take every 2-hour run of consecutive hours, pick the best non-overlapping ones by average score,
        and grow each (up to 4 hours) into neighbouring hours scoring within 5 points of it. Up to three windows are shown, best first.
        Windows that overlap the typical rush-hour guide are tagged, but traffic never changes the score: we have no live traffic data.
      </p>
    </section>

    <section class="card p-5 sm:p-7">
      <p class="eyebrow">US AQI</p>
      <h2 class="mt-1 font-display text-2xl font-semibold">Categories</h2>
      <ul class="mt-3 grid gap-2 sm:grid-cols-2">
        <li v-for="(c, i) in AQI_CATEGORIES" :key="c.id" class="flex items-center gap-3 rounded-2xl border border-line bg-surface-2/60 px-3 py-2 text-sm">
          <span class="size-3 shrink-0 rounded-full" :style="{ background: catColor(c.id) }" />
          <span class="flex-1 font-semibold">{{ t(`cat.${c.id}` as I18nKey) }}</span>
          <span class="num text-muted">{{ i === 0 ? 0 : AQI_CATEGORIES[i - 1].max + 1 }}{{ c.max === Infinity ? '+' : `–${c.max}` }}</span>
        </li>
      </ul>
      <p class="mt-3 text-xs leading-relaxed text-faint">Colours follow the US EPA scale, lifted slightly for legibility on the dark theme.</p>
    </section>

    <section class="card p-5 sm:p-7">
      <p class="eyebrow">{{ t('dataBy') }}</p>
      <h2 class="mt-1 font-display text-2xl font-semibold">Where the data comes from, and its limits</h2>
      <ul class="mt-3 space-y-3 text-sm leading-relaxed text-muted">
        <li>
          <span class="font-semibold text-fg">Air quality:</span>
          <a class="text-signal hover:underline" href="https://open-meteo.com/en/docs/air-quality-api" rel="noopener">Open-Meteo Air Quality API</a>,
          built on the Copernicus Atmosphere Monitoring Service (CAMS) global model. It is a <em>model</em>, not a sensor network, and its grid is
          coarse (kilometres, not streets), so nearby neighbourhoods get the same or very similar values; small differences between them are interpolation, not measurement. Open-Meteo's US AQI uses 24-hour averages for PM, which
          is why the headline AQI moves slowly; the ride score uses this hour's PM2.5 instead.
        </li>
        <li>
          <span class="font-semibold text-fg">Weather:</span>
          <a class="text-signal hover:underline" href="https://open-meteo.com/en/docs" rel="noopener">Open-Meteo Forecast API</a>
          (temperature, feels-like, humidity, rain probability and amount, wind and gusts, UV, visibility, sunrise and sunset), from a blend of national weather models.
        </li>
        <li>
          <span class="font-semibold text-fg">Traffic:</span> there is no free live traffic feed for Dhaka, so the app shows only a static
          “typical rush hours” guide, clearly labelled, and never presents it as live data.
        </li>
        <li>
          <span class="font-semibold text-fg">Measured reference (optional):</span> if the site owner adds a free WAQI token, the Now page also shows the
          US Embassy Dhaka station reading from the World Air Quality Index project. Without it, every number here is modelled.
        </li>
        <li>
          <span class="font-semibold text-fg">Areas:</span> {{ AREAS.map((a) => a.name).join(', ') }}, each by an approximate centre point.
        </li>
      </ul>
      <p class="mt-4 text-xs text-faint">
        Weather and air quality data by <a class="underline" href="https://open-meteo.com/" rel="noopener">Open-Meteo.com</a>, licensed
        <a class="underline" href="https://creativecommons.org/licenses/by/4.0/" rel="noopener">CC BY 4.0</a>. Contains modified Copernicus Atmosphere Monitoring Service information.
        Map tiles © OpenStreetMap contributors.
      </p>
    </section>

    <section class="card p-5 sm:p-7">
      <p class="eyebrow">How it works</p>
      <h2 class="mt-1 font-display text-2xl font-semibold">Architecture</h2>
      <p class="mt-3 text-sm leading-relaxed text-muted">
        One Cloudflare Worker serves this app, a small JSON API and an hourly Cron Trigger. The cron fetches all areas from Open-Meteo in two requests and stores
        every hour in a D1 database, so the app keeps its own history beyond the API window and visitors never hit Open-Meteo directly. API responses are
        cached at the edge for five minutes. No cookies, no tracking, no accounts.
      </p>
    </section>
  </div>
</template>
