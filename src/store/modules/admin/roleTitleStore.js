import { defineStore } from 'pinia'
import i18n from '@/i18n/index.js'

let pending = null

// Rollarning ko'rinadigan nomlari (roles.title); topilmasa key ko'rsatiladi.
export const useRoleTitleStore = defineStore('roleTitleStore', {
  state: () => ({
    byId: {},
    byName: {}
  }),
  actions: {
    // Bir marta yuklanadi; force — rol formasidan saqlangandan keyin.
    ensure(force = false) {
      if (pending && !force) return pending
      pending = $ApiService.userRoleService
        ._titles()
        .then((res) => {
          const byId = {}
          const byName = {}
          for (const r of res.data?.data ?? res.data ?? []) {
            byId[r.id] = r.title
            byName[r.name] = r.title
          }
          this.byId = byId
          this.byName = byName
        })
        .catch(() => {
          pending = null
        })
      return pending
    },
    // role — {id, name} obyekt yoki key satri.
    label(role) {
      if (!role) return ''
      const name = typeof role === 'string' ? role : role.key ?? role.name
      const title = this.byName[name] ?? (typeof role === 'object' && role.id != null && !name ? this.byId[role.id] : null)
      const loc = i18n.global.locale
      const lang = loc === 'ru' || loc === 'en' ? loc : 'uz'
      return title?.[lang] || title?.uz || (typeof role === 'object' ? role.name : name) || ''
    }
  }
})
