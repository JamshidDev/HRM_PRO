// Bildirishnoma drawer holati (global): ro'yxat yoki bitta xabar ({id, created_at, read_at, data}).
import { ref } from 'vue'

const visible = ref(false)
const view = ref('list')
const detail = ref(null)

export const usePushDetail = () => {
  const open = (payload) => {
    detail.value = payload
    view.value = 'detail'
    visible.value = true
  }
  const openList = () => {
    view.value = 'list'
    visible.value = true
  }
  const back = () => {
    view.value = 'list'
  }
  const close = () => {
    visible.value = false
  }
  return { visible, view, detail, open, openList, back, close }
}
