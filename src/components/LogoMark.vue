<script setup lang="ts">
import { useId } from 'vue'
const gid = `air-g-${useId()}`
</script>

<template>
  <svg viewBox="0 0 64 64" aria-hidden="true">
    <defs>
      <linearGradient :id="gid" x1="0" y1="0" x2="64" y2="64" gradientUnits="userSpaceOnUse">
        <stop offset="0" stop-color="#7c6cff" />
        <stop offset=".5" stop-color="#5b8cff" />
        <stop offset="1" stop-color="#22d3ee" />
      </linearGradient>
    </defs>
    <rect width="64" height="64" rx="18" :fill="`url(#${gid})`" />
    <g fill="none" stroke="#fff" stroke-width="4.5" stroke-linecap="round">
      <path d="M12 25h25a6.5 6.5 0 1 0-6.5-6.5" />
      <path d="M12 35h33a6.5 6.5 0 1 1-6.5 6.5" />
      <path d="M12 45h14" />
    </g>
    <circle cx="49" cy="20" r="4" fill="#fff" fill-opacity=".9" />
  </svg>
</template>
