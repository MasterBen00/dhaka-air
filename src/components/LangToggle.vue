<script setup lang="ts">
import { lang, t } from '../lib/i18n'
</script>

<template>
  <button
    type="button"
    class="btn btn-ghost btn-sm !px-3"
    :aria-label="lang === 'en' ? 'বাংলায় দেখুন' : 'Switch to English'"
    @click="lang = lang === 'en' ? 'bn' : 'en'"
  >
    <span :class="lang === 'en' ? 'font-[Hind_Siliguri] text-[0.9rem]' : 'font-mono text-[0.6875rem] tracking-[0.14em] uppercase'">{{ t('lang') }}</span>
  </button>
</template>
