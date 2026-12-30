// Faqat lokal: 42 «Mehnat ta'tilini ko'chirish» formasi namunasi, login va serversiz.
import '../../src/style.css'
import '../../src/assets/index.scss'
import { createApp } from 'vue'
import naive from 'naive-ui'
import i18n from '@/i18n/index.js'
import pinia from '@/store/index.js'
import MockMove from './MockMove.vue'

i18n.global.locale = 'uz'
const meta = document.createElement('meta')
meta.name = 'naive-ui-style'
document.head.appendChild(meta)
createApp(MockMove).use(naive).use(pinia).use(i18n).mount('#app')
