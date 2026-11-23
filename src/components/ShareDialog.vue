<script setup lang="ts">
import { computed, nextTick, onMounted, ref } from 'vue'
import { aqiCategory, type AqiCategoryId } from '../../shared/aqi'
import type { RideScore, Verdict } from '../../shared/ride'
import { digits, fmtDate, lang, t, type I18nKey } from '../lib/i18n'
import { areaName } from '../lib/ui'

const props = defineProps<{ aqi: number; ride: RideScore; date: string; area: string }>()
const emit = defineEmits<{ close: [] }>()

// The card is always dark, so use the dark-theme AQI colours directly.
const AQI_HEX: Record<AqiCategoryId, string> = {
  good: '#4ade80',
  moderate: '#facc15',
  usg: '#fb923c',
  unhealthy: '#f87171',
  'very-unhealthy': '#c084fc',
  hazardous: '#f0517f',
}
const VERDICT_HEX: Record<Verdict, string> = { great: '#4ade80', ok: '#facc15', mask: '#fb923c', caution: '#fb923c', avoid: '#f87171' }

const cat = computed(() => aqiCategory(props.aqi))
const place = computed(() => (props.area === 'dhaka' ? '' : ` (${areaName(props.area)})`))
const text = computed(
  () =>
    `${t('todayIn')}${place.value}: AQI ${digits(props.aqi)} ${t(`cat.${cat.value.id}` as I18nKey)} · ${t('rideScore')} ${digits(props.ride.score)} (${t(`verdict.${props.ride.verdict}` as I18nKey)}) · https://air.baniamin.com`,
)

const canvas = ref<HTMLCanvasElement | null>(null)
const copied = ref(false)
const canShareFiles = ref(false)

async function draw() {
  const c = canvas.value
  if (!c) return
  const W = 1200
  const H = 630
  c.width = W
  c.height = H
  const ctx = c.getContext('2d')!
  const bn = lang.value === 'bn'
  const body = bn ? '"Hind Siliguri", "Inter Variable", sans-serif' : '"Inter Variable", sans-serif'
  const display = bn ? '"Hind Siliguri", "Bricolage Grotesque Variable", sans-serif' : '"Bricolage Grotesque Variable", sans-serif'
  const mono = '"JetBrains Mono Variable", monospace'
  await Promise.all(
    [`700 40px ${display}`, `600 40px ${body}`, `700 40px ${mono}`, `500 20px ${mono}`].map((f) => document.fonts.load(f).catch(() => null)),
  )

  // background
  ctx.fillStyle = '#07080d'
  ctx.fillRect(0, 0, W, H)
  const glow = (x: number, y: number, r: number, color: string) => {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r)
    g.addColorStop(0, color)
    g.addColorStop(1, 'transparent')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, W, H)
  }
  glow(220, 80, 520, 'rgba(124,108,255,0.30)')
  glow(1050, 40, 460, 'rgba(34,211,238,0.18)')
  glow(330, 470, 360, AQI_HEX[cat.value.id] + '30')
  ctx.strokeStyle = 'rgba(238,240,248,0.05)'
  ctx.lineWidth = 1
  for (let x = 0; x <= W; x += 48) {
    ctx.beginPath()
    ctx.moveTo(x + 0.5, 0)
    ctx.lineTo(x + 0.5, H)
    ctx.stroke()
  }
  for (let y = 0; y <= H; y += 48) {
    ctx.beginPath()
    ctx.moveTo(0, y + 0.5)
    ctx.lineTo(W, y + 0.5)
    ctx.stroke()
  }

  // logo
  const grad = ctx.createLinearGradient(64, 56, 120, 112)
  grad.addColorStop(0, '#7c6cff')
  grad.addColorStop(0.5, '#5b8cff')
  grad.addColorStop(1, '#22d3ee')
  ctx.fillStyle = grad
  ctx.beginPath()
  ctx.roundRect(64, 56, 56, 56, 16)
  ctx.fill()
  ctx.strokeStyle = '#fff'
  ctx.lineWidth = 4
  ctx.lineCap = 'round'
  ctx.beginPath()
  ctx.moveTo(75, 78)
  ctx.lineTo(100, 78)
  ctx.moveTo(75, 87)
  ctx.lineTo(107, 87)
  ctx.moveTo(75, 96)
  ctx.lineTo(88, 96)
  ctx.stroke()
  ctx.fillStyle = '#eef0f8'
  ctx.font = `700 30px ${display}`
  ctx.fillText(t('appName'), 136, 94)

  ctx.textAlign = 'right'
  ctx.fillStyle = '#a4a9c0'
  ctx.font = `500 22px ${body}`
  ctx.fillText(fmtDate(props.date), W - 64, 92)
  ctx.textAlign = 'left'

  // headline
  ctx.fillStyle = '#a4a9c0'
  ctx.font = `600 30px ${body}`
  ctx.fillText(`${t('todayIn')}${place.value}`, 64, 196)

  // AQI block
  const aqiColor = AQI_HEX[cat.value.id]
  ctx.fillStyle = aqiColor
  ctx.font = `700 190px ${mono}`
  const aqiText = digits(props.aqi)
  ctx.fillText(aqiText, 56, 380)
  const aqiW = ctx.measureText(aqiText).width
  ctx.font = `500 20px ${mono}`
  ctx.fillStyle = '#a4a9c0'
  ctx.fillText('US AQI', 66 + aqiW + 18, 260)
  ctx.fillStyle = '#eef0f8'
  ctx.font = `700 40px ${display}`
  wrap(ctx, t(`cat.${cat.value.id}` as I18nKey), 66 + aqiW + 18, 312, 600 - aqiW, 46)

  // ride score panel
  const px = 760
  const py = 160
  ctx.fillStyle = 'rgba(15,17,27,0.85)'
  ctx.strokeStyle = 'rgba(238,240,248,0.12)'
  ctx.lineWidth = 2
  ctx.beginPath()
  ctx.roundRect(px, py, 376, 300, 32)
  ctx.fill()
  ctx.stroke()
  const vColor = VERDICT_HEX[props.ride.verdict]
  ctx.fillStyle = '#a4a9c0'
  ctx.font = `500 20px ${mono}`
  ctx.fillText(t('rideScore').toUpperCase(), px + 32, py + 50)
  ctx.fillStyle = '#eef0f8'
  ctx.font = `700 120px ${mono}`
  ctx.fillText(digits(props.ride.score), px + 26, py + 170)
  const scoreW = ctx.measureText(digits(props.ride.score)).width
  ctx.fillStyle = '#6c718b'
  ctx.font = `500 26px ${mono}`
  ctx.fillText(`/ ${digits(100)}`, px + 26 + scoreW + 12, py + 170)
  ctx.fillStyle = vColor
  ctx.font = `700 42px ${display}`
  ctx.fillText(t(`verdict.${props.ride.verdict}` as I18nKey), px + 32, py + 232)
  // bar
  ctx.fillStyle = 'rgba(238,240,248,0.1)'
  ctx.beginPath()
  ctx.roundRect(px + 32, py + 256, 312, 10, 5)
  ctx.fill()
  ctx.fillStyle = vColor
  ctx.beginPath()
  ctx.roundRect(px + 32, py + 256, Math.max(10, (312 * props.ride.score) / 100), 10, 5)
  ctx.fill()

  if (props.ride.mask) {
    ctx.fillStyle = 'rgba(251,146,60,0.14)'
    ctx.strokeStyle = 'rgba(251,146,60,0.5)'
    ctx.beginPath()
    ctx.roundRect(64, 430, 360, 52, 26)
    ctx.fill()
    ctx.stroke()
    ctx.fillStyle = '#eef0f8'
    ctx.font = `600 24px ${body}`
    ctx.fillText(t('mask'), 88, 464)
  }

  // footer
  ctx.fillStyle = '#eef0f8'
  ctx.font = `600 24px ${mono}`
  ctx.fillText('air.baniamin.com', 64, 574)
  ctx.textAlign = 'right'
  ctx.fillStyle = '#6c718b'
  ctx.font = `500 18px ${body}`
  ctx.fillText(`${t('modelled')} · Open-Meteo (CC BY 4.0)`, W - 64, 572)
  ctx.textAlign = 'left'
}

function wrap(ctx: CanvasRenderingContext2D, s: string, x: number, y: number, maxW: number, lh: number) {
  const words = s.split(' ')
  let line = ''
  for (const w of words) {
    const test = line ? `${line} ${w}` : w
    if (ctx.measureText(test).width > maxW && line) {
      ctx.fillText(line, x, y)
      line = w
      y += lh
    } else line = test
  }
  ctx.fillText(line, x, y)
}

const toBlob = () => new Promise<Blob | null>((res) => canvas.value?.toBlob(res, 'image/png') ?? res(null))
const fileName = computed(() => `dhaka-air-${props.date}.png`)

async function share() {
  const blob = await toBlob()
  if (!blob) return
  const file = new File([blob], fileName.value, { type: 'image/png' })
  try {
    await navigator.share({ files: [file], text: text.value, title: t('appName') })
  } catch {
    /* cancelled */
  }
}
async function download() {
  const blob = await toBlob()
  if (!blob) return
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = fileName.value
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 2000)
}
async function copy() {
  try {
    await navigator.clipboard.writeText(text.value)
    copied.value = true
    setTimeout(() => (copied.value = false), 1600)
  } catch {
    /* ignore */
  }
}

onMounted(async () => {
  await nextTick()
  await draw()
  try {
    const probe = new File([new Blob(['x'])], 'x.png', { type: 'image/png' })
    canShareFiles.value = !!navigator.canShare?.({ files: [probe] })
  } catch {
    canShareFiles.value = false
  }
})
</script>

<template>
  <div class="fixed inset-0 z-50 grid place-items-end bg-ink/70 p-3 backdrop-blur-sm sm:place-items-center" role="dialog" aria-modal="true" :aria-label="t('shareTitle')" @click.self="emit('close')" @keydown.esc="emit('close')">
    <div class="card rise w-full max-w-2xl p-4 sm:p-6">
      <div class="mb-3 flex items-center justify-between">
        <h2 class="font-display text-lg font-semibold">{{ t('shareTitle') }}</h2>
        <button type="button" class="btn btn-ghost btn-sm" @click="emit('close')">{{ t('close') }}</button>
      </div>
      <canvas ref="canvas" class="aspect-[1200/630] w-full rounded-2xl border border-line" />
      <p class="mt-3 rounded-2xl bg-surface-2 px-3 py-2 text-sm text-muted">{{ text }}</p>
      <div class="mt-4 flex flex-wrap gap-2">
        <button v-if="canShareFiles" type="button" class="btn btn-primary" @click="share">{{ t('share') }}</button>
        <button type="button" class="btn" :class="canShareFiles ? 'btn-ghost' : 'btn-primary'" @click="download">{{ t('download') }}</button>
        <button type="button" class="btn btn-ghost" @click="copy">{{ copied ? t('copied') : t('copyText') }}</button>
      </div>
    </div>
  </div>
</template>
