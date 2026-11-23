<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { aqiCategory } from '../../shared/aqi'
import { findArea } from '../../shared/areas'
import type { CompareRow } from '../../shared/types'
import { lang, num, t, type I18nKey } from '../lib/i18n'
import { areaName } from '../lib/ui'

const props = defineProps<{ rows: CompareRow[]; selected: string }>()
const emit = defineEmits<{ select: [id: string] }>()

const el = ref<HTMLElement | null>(null)
let map: import('leaflet').Map | null = null
let layer: import('leaflet').LayerGroup | null = null
let L: typeof import('leaflet') | null = null

const cssVar = (name: string) => getComputedStyle(document.documentElement).getPropertyValue(name).trim() || '#888'

function render() {
  if (!map || !L || !layer) return
  layer.clearLayers()
  for (const r of props.rows) {
    const a = findArea(r.area)
    if (!a) continue
    const aqi = r.current?.aqi ?? null
    const color = aqi == null ? cssVar('--c-faint') : cssVar(`--aqi-${aqiCategory(aqi).id}`)
    const m = L.circleMarker([a.lat, a.lon], {
      radius: r.area === props.selected ? 15 : 12,
      color: r.area === props.selected ? cssVar('--c-text') : color,
      weight: r.area === props.selected ? 3 : 1.5,
      fillColor: color,
      fillOpacity: 0.75,
    })
    m.bindTooltip(`<b>${areaName(r.area)}</b><br>AQI ${num(aqi)} · ${aqi == null ? '' : t(`cat.${aqiCategory(aqi).id}` as I18nKey)}`, { direction: 'top', offset: [0, -10] })
    m.on('click', () => emit('select', r.area))
    m.addTo(layer)
  }
}

onMounted(async () => {
  L = await import('leaflet')
  await import('leaflet/dist/leaflet.css')
  if (!el.value) return
  map = L.map(el.value, { zoomControl: true, attributionControl: true, scrollWheelZoom: false }).setView([23.79, 90.37], 11)
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 18,
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
  }).addTo(map)
  layer = L.layerGroup().addTo(map)
  render()
})
watch(() => [props.rows, props.selected, lang.value], render)
onBeforeUnmount(() => map?.remove())
</script>

<template>
  <div ref="el" class="area-map h-[26rem] w-full overflow-hidden rounded-[22px] border border-line sm:h-[30rem]" />
</template>

<style>
.area-map .leaflet-tile-pane {
  filter: var(--map-filter, none);
}
:root[data-theme='dark'] .area-map .leaflet-tile-pane,
:root:not([data-theme]) .area-map .leaflet-tile-pane {
  --map-filter: invert(1) hue-rotate(180deg) brightness(0.9) contrast(0.85) saturate(0.6);
}
.area-map.leaflet-container {
  background: var(--c-surface-2);
  font-family: var(--font-sans);
}
.area-map .leaflet-control-attribution {
  background: color-mix(in oklab, var(--c-surface) 85%, transparent);
  color: var(--c-muted);
}
.area-map .leaflet-control-attribution a {
  color: var(--c-text);
}
</style>
