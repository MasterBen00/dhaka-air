<script setup lang="ts">
import { computed } from 'vue'
import AreaPicker from './components/AreaPicker.vue'
import LangToggle from './components/LangToggle.vue'
import LogoMark from './components/LogoMark.vue'
import NavIcon from './components/NavIcon.vue'
import ThemeToggle from './components/ThemeToggle.vue'
import { t } from './lib/i18n'

const nav = computed(() => [
  { to: '/', name: 'now' as const, label: t('nav.now') },
  { to: '/forecast', name: 'forecast' as const, label: t('nav.forecast') },
  { to: '/history', name: 'history' as const, label: t('nav.history') },
  { to: '/areas', name: 'areas' as const, label: t('nav.areas') },
  { to: '/about', name: 'about' as const, label: t('nav.about') },
])
</script>

<template>
  <div class="mx-auto flex min-h-dvh w-full max-w-6xl flex-col px-4 sm:px-6">
    <header class="flex items-center justify-between gap-3 pt-5 pb-4 sm:pt-7">
      <RouterLink to="/" class="group flex min-w-0 items-center gap-3">
        <LogoMark class="size-9 shrink-0 transition-transform group-hover:-rotate-6" />
        <span class="min-w-0 leading-tight">
          <span class="block font-display text-lg font-semibold tracking-tight">{{ t('appName') }}</span>
          <span class="block truncate font-mono text-[0.625rem] tracking-[0.14em] text-faint uppercase">air.baniamin.com</span>
        </span>
      </RouterLink>
      <div class="flex items-center gap-2">
        <LangToggle />
        <ThemeToggle />
      </div>
    </header>

    <div class="flex flex-wrap items-center justify-between gap-3 pb-5">
      <AreaPicker />
      <nav class="segmented hidden md:inline-flex" aria-label="Main">
        <RouterLink v-for="n in nav" :key="n.to" :to="n.to" custom v-slot="{ isExactActive, href, navigate }">
          <a :href="href" class="tab inline-flex items-center gap-1.5" :aria-current="isExactActive ? 'page' : undefined" @click="navigate">
            <NavIcon :name="n.name" class="size-4" />{{ n.label }}
          </a>
        </RouterLink>
      </nav>
    </div>

    <main class="flex-1 pb-10 md:pb-16">
      <RouterView />
    </main>

    <footer class="mb-24 flex flex-col gap-3 border-t border-line py-6 text-sm text-muted md:mb-0">
      <div class="flex flex-col justify-between gap-2 sm:flex-row">
        <span>
          {{ t('madeBy') }}
          <a href="https://baniamin.com" class="font-medium text-fg underline-offset-4 hover:underline">Baniamin Shams</a>
        </span>
        <span>
          {{ t('dataBy') }}:
          <a href="https://open-meteo.com/" class="underline-offset-4 hover:text-fg hover:underline" rel="noopener">Open-Meteo</a>
          (<a href="https://creativecommons.org/licenses/by/4.0/" class="underline-offset-4 hover:text-fg hover:underline" rel="noopener">CC BY 4.0</a>)
          · CAMS / Copernicus
        </span>
      </div>
      <p class="text-xs leading-relaxed text-faint">{{ t('modelled') }}. {{ t('modelledLong') }}</p>
    </footer>

    <!-- Phone: bottom tab bar (riders check with one thumb) -->
    <nav
      class="fixed inset-x-3 bottom-3 z-40 flex justify-around rounded-[26px] border border-line bg-surface/85 px-1 pt-1.5 shadow-[var(--c-shadow)] backdrop-blur-xl md:hidden"
      style="padding-bottom: max(0.375rem, env(safe-area-inset-bottom))"
      aria-label="Main"
    >
      <RouterLink v-for="n in nav" :key="n.to" :to="n.to" custom v-slot="{ isExactActive, href, navigate }">
        <a
          :href="href"
          class="flex min-w-0 flex-1 flex-col items-center gap-0.5 rounded-2xl py-1 text-[0.6875rem] font-semibold transition"
          :class="isExactActive ? 'text-fg' : 'text-faint'"
          :aria-current="isExactActive ? 'page' : undefined"
          @click="navigate"
        >
          <span class="grid h-7 w-12 place-items-center rounded-full transition" :class="isExactActive ? 'bg-signal text-white' : ''">
            <NavIcon :name="n.name" class="size-[1.15rem]" />
          </span>
          <span class="max-w-full truncate">{{ n.label }}</span>
        </a>
      </RouterLink>
    </nav>
  </div>
</template>
