import { defineStore } from 'pinia'
import Utils from '@/utils/Utils.js'

export const HOLIDAY_PUBLIC = 1

export const useHolidayStore = defineStore('holidayStore', {
  state: () => ({
    list: [],
    loading: false,
    saveLoading: false,
    deleteLoading: false,
    deleteVisible: false,
    visible: false,
    visibleType: true,
    elementId: null,
    deleteItem: null,
    year: new Date().getFullYear(),
    payload: {
      name: null,
      name_ru: null,
      name_en: null,
      holiday_date: null,
      end_date: null,
      type: HOLIDAY_PUBLIC
    }
  }),
  getters: {
    // «YYYY-MM-DD» → bayram: kalendar katakchasi uchun.
    byDate: (state) => new Map(state.list.map((v) => [v.date, v]))
  },
  actions: {
    _index() {
      const year = this.year
      this.loading = true
      $ApiService.holidayService
        ._index({ params: { year, page: 1, per_page: 100 } })
        .then((res) => {
          // Yil tez almashtirilsa, kechikkan javob yangisini bosib ketmasin.
          if (year !== this.year) return
          this.list = res.data.data.data.map((v) => ({ ...v, date: v.holiday_date.slice(0, 10) }))
        })
        .finally(() => {
          if (year === this.year) this.loading = false
        })
    },
    changeYear(step) {
      this.year += step
      this.list = []
      this._index()
    },
    _save() {
      this.saveLoading = true
      const { holiday_date, end_date, ...rest } = this.payload
      const data = { ...rest, holiday_date: Utils.timeToZone(holiday_date) }
      if (this.visibleType && end_date) data.end_date = Utils.timeToZone(end_date)
      const request = this.visibleType
        ? $ApiService.holidayService._create({ data })
        : $ApiService.holidayService._update({ data, id: this.elementId })
      request
        .then(() => {
          this.visible = false
          this.year = new Date(holiday_date).getFullYear()
          this._index()
        })
        .finally(() => {
          this.saveLoading = false
        })
    },
    _delete() {
      this.deleteLoading = true
      $ApiService.holidayService
        ._delete({ id: this.deleteItem.id })
        .then(() => {
          this.deleteVisible = false
          this._index()
        })
        .finally(() => {
          this.deleteLoading = false
        })
    },
    openCreate(date = null) {
      this.elementId = null
      this.payload = {
        name: null,
        name_ru: null,
        name_en: null,
        holiday_date: date ? new Date(`${date}T00:00:00`).getTime() : null,
        end_date: null,
        type: HOLIDAY_PUBLIC
      }
      this.visibleType = true
      this.visible = true
    },
    openEdit(v) {
      this.elementId = v.id
      this.payload = {
        name: v.name,
        name_ru: v.name_ru,
        name_en: v.name_en,
        holiday_date: new Date(`${v.date}T00:00:00`).getTime(),
        end_date: null,
        type: v.type?.id
      }
      this.visibleType = false
      this.visible = true
    },
    openDelete(v) {
      this.deleteItem = v
      this.deleteVisible = true
    }
  }
})
