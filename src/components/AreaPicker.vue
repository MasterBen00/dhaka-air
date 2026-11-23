<script setup lang="ts">
import { AREAS } from '../../shared/areas'
import { lang, t } from '../lib/i18n'
import { area } from '../lib/store'
</script>

<template>
  <label class="relative inline-flex items-center">
    <span class="sr-only">{{ t('area') }}</span>
    <svg viewBox="0 0 24 24" class="pointer-events-none absolute left-3 size-4 text-muted" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
      <path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21Z" /><circle cx="12" cy="9.5" r="2.5" />
    </svg>
    <select
      v-model="area"
      class="appearance-none rounded-full border border-line bg-surface-2 py-2 pr-8 pl-9 text-sm font-semibold text-fg transition hover:border-line-strong focus:border-signal focus:outline-none"
    >
      <option v-for="a in AREAS" :key="a.id" :value="a.id">{{ lang === 'bn' ? a.bn : a.name }}</option>
    </select>
    <svg viewBox="0 0 24 24" class="pointer-events-none absolute right-3 size-3.5 text-muted" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"><path d="m6 9 6 6 6-6" /></svg>
  </label>
</template>
