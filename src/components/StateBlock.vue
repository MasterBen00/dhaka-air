<script setup lang="ts">
import { t } from '../lib/i18n'

defineProps<{ loading?: boolean; error?: string | null; empty?: boolean }>()
const emit = defineEmits<{ retry: [] }>()
</script>

<template>
  <div class="card grid min-h-56 place-items-center p-8 text-center">
    <div v-if="loading" class="space-y-3">
      <div class="mx-auto size-10 animate-spin rounded-full border-[3px] border-line border-t-signal" />
      <p class="text-sm text-muted">{{ t('loading') }}</p>
    </div>
    <div v-else-if="error" class="space-y-3">
      <p class="font-semibold">{{ t('error') }}</p>
      <p class="font-mono text-xs text-faint">{{ error }}</p>
      <button type="button" class="btn btn-ghost btn-sm" @click="emit('retry')">{{ t('retry') }}</button>
    </div>
    <p v-else-if="empty" class="text-sm text-muted">{{ t('noData') }}</p>
  </div>
</template>
