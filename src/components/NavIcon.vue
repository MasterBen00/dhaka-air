<script setup lang="ts">
defineProps<{ name: 'now' | 'forecast' | 'history' | 'areas' | 'about' }>()
</script>

<template>
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <template v-if="name === 'now'">
      <path d="M4 12h9a3 3 0 1 0-3-3" /><path d="M4 16h13a3 3 0 1 1-3 3" /><path d="M4 8h3" />
    </template>
    <template v-else-if="name === 'forecast'">
      <path d="M3 3v18h18" /><path d="m7 15 4-5 3 3 5-6" />
    </template>
    <template v-else-if="name === 'history'">
      <rect x="3" y="4" width="18" height="17" rx="3" /><path d="M3 9h18M8 2v4M16 2v4" /><path d="M8 13h2M14 13h2M8 17h2" />
    </template>
    <template v-else-if="name === 'areas'">
      <path d="M9 4 3 6v14l6-2 6 2 6-2V4l-6 2-6-2Z" /><path d="M9 4v14M15 6v14" />
    </template>
    <template v-else>
      <circle cx="12" cy="12" r="9" /><path d="M12 11v6M12 7.5v.5" />
    </template>
  </svg>
</template>
