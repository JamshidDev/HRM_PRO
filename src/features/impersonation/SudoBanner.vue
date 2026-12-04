<script setup>
  // «User nomidan kirish» rejimi banneri: kim nomidan, qolgan vaqt va «Chiqish»; vaqt tugasa admin'ga qaytadi.
  import dayjs from 'dayjs'
  import { isSudo, sudoInfo } from '@/features/impersonation/sudoState.js'
  import { endImpersonation } from '@/features/impersonation/impersonation.js'

  const active = isSudo()
  const info = sudoInfo()
  const left = ref(0)
  let timer = null

  const tick = () => {
    left.value = Math.max(0, dayjs(info?.expiresAt).diff(dayjs(), 'second'))
    if (left.value <= 0) {
      clearInterval(timer)
      endImpersonation()
    }
  }

  const leftText = computed(() => {
    const m = String(Math.floor(left.value / 60)).padStart(2, '0')
    const s = String(left.value % 60).padStart(2, '0')
    return `${m}:${s}`
  })

  onMounted(() => {
    if (!active) return
    tick()
    timer = setInterval(tick, 1000)
  })
  onBeforeUnmount(() => clearInterval(timer))
</script>

<template>
  <div
    v-if="active"
    class="fixed top-0 left-1/2 -translate-x-1/2 z-[10001] mt-1 flex items-center gap-3 rounded-full bg-danger px-4 py-1 text-xs text-white shadow-lg"
  >
    <span>
      {{ $t('impersonation.banner', { name: info?.name || '' }) }}
    </span>
    <span class="font-semibold tabular-nums">{{ leftText }}</span>
    <n-button size="tiny" round secondary class="!text-white" @click="endImpersonation">
      {{ $t('impersonation.exit') }}
    </n-button>
  </div>
</template>
