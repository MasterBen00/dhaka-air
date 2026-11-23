<script setup lang="ts">
import { computed } from 'vue'
import { weatherKind } from '../lib/ui'

const props = defineProps<{ code: number | null | undefined; day?: boolean }>()
const kind = computed(() => weatherKind(props.code))
const night = computed(() => props.day === false)
</script>

<template>
  <svg viewBox="0 0 48 48" fill="none" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <!-- sun / moon -->
    <g v-if="['clear', 'mostly-clear', 'partly', 'unknown'].includes(kind)">
      <template v-if="!night">
        <circle :cx="kind === 'clear' ? 24 : 19" :cy="kind === 'clear' ? 24 : 18" r="8" fill="var(--c-temp)" />
        <g stroke="var(--c-temp)" stroke-width="2.5" :transform="kind === 'clear' ? '' : 'translate(-5 -6)'">
          <path d="M24 6v4M24 38v4M6 24h4M38 24h4M11.3 11.3l2.8 2.8M33.9 33.9l2.8 2.8M11.3 36.7l2.8-2.8M33.9 14.1l2.8-2.8" />
        </g>
      </template>
      <path v-else :transform="kind === 'clear' ? '' : 'translate(-5 -6)'" d="M31 30.5A11 11 0 1 1 21.5 15a8.5 8.5 0 0 0 9.5 15.5Z" fill="#c7d2fe" />
    </g>
    <!-- cloud -->
    <path
      v-if="kind !== 'clear'"
      d="M15 37h19a8 8 0 0 0 .8-16 11 11 0 0 0-21 2.6A6.8 6.8 0 0 0 15 37Z"
      :fill="kind === 'storm' || kind === 'heavy-rain' ? 'var(--c-faint)' : 'var(--c-muted)'"
      :fill-opacity="kind === 'mostly-clear' || kind === 'partly' ? 0.85 : 1"
      :transform="kind === 'mostly-clear' ? 'translate(6 6) scale(.8)' : kind === 'fog' ? 'translate(0 -5)' : ''"
    />
    <!-- rain -->
    <g v-if="['drizzle', 'rain', 'heavy-rain', 'showers', 'storm'].includes(kind)" stroke="var(--c-rain)" stroke-width="2.5">
      <path d="M18 40l-2 4M26 40l-2 4" />
      <path v-if="kind !== 'drizzle'" d="M34 40l-2 4" />
    </g>
    <path v-if="kind === 'storm'" d="M25 33l-4 7h5l-3 6" stroke="var(--c-temp)" stroke-width="2.5" />
    <!-- fog -->
    <g v-if="kind === 'fog'" stroke="var(--c-muted)" stroke-width="2.5">
      <path d="M10 38h28M14 43h20" />
    </g>
  </svg>
</template>
