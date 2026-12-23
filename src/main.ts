import { createApp } from 'vue'
import { inject } from '@vercel/analytics'
import App from './App.vue'
import './style.css'

// Vercel Web Analytics: cookieless page views. The framework-neutral entry, because the Vue
// component needs vue-router, which this app doesn't use.
inject({ mode: import.meta.env.PROD ? 'production' : 'development' })

createApp(App).mount('#app')
