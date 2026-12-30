// Faqat lokal: 43 «Mehnat ta'tilini uzaytirish» formasi namunasi, login va serversiz.
import '../../src/style.css'
import '../../src/assets/index.scss'
import { createApp } from 'vue'
import naive from 'naive-ui'
import i18n from '@/i18n/index.js'
import pinia from '@/store/index.js'
import MockExtend from './MockExtend.vue'

i18n.global.locale = 'uz'
const meta = document.createElement('meta')
meta.name = 'naive-ui-style'
document.head.appendChild(meta)
createApp(MockExtend).use(naive).use(pinia).use(i18n).mount('#app')
