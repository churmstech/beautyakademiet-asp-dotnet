import './app.css'
import axios from 'axios'
import { createApp, h } from 'vue'
import { createPinia } from 'pinia'
import Dashboard from './Pages/Admin/Dashboard.vue'
import Section from './Pages/Admin/Section.vue'

axios.defaults.baseURL = '/api'
axios.defaults.headers.common.Accept = 'application/json'

const validSections = new Set(['content', 'products', 'clinics', 'users', 'messages', 'taxonomy', 'settings'])
const section = window.location.pathname.replace(/^\/+|\/+$/g, '')
const rootComponent = validSections.has(section)
  ? { render: () => h(Section, { section }) }
  : { render: () => h(Dashboard) }

createApp(rootComponent)
  .use(createPinia())
  .mount('#app')
