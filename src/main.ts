import { createApp } from 'vue'
import { createRouter, createWebHistory } from 'vue-router'
import App from './App.vue'
import NowPage from './pages/NowPage.vue'
import './style.css'

const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/', component: NowPage },
    { path: '/forecast', component: () => import('./pages/ForecastPage.vue') },
    { path: '/history', component: () => import('./pages/HistoryPage.vue') },
    { path: '/areas', component: () => import('./pages/AreasPage.vue') },
    { path: '/about', component: () => import('./pages/AboutPage.vue') },
    { path: '/:pathMatch(.*)*', redirect: '/' },
  ],
  scrollBehavior: () => ({ top: 0 }),
})

createApp(App).use(router).mount('#app')

// PWA: offline shell + last data. Production only (the dev server serves raw modules).
if ('serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => {})
  })
}
