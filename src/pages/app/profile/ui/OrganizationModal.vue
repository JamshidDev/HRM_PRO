<script setup>
  import { Search20Regular } from '@vicons/fluent'
  import { UIModal, UIChip } from '@/components/index.js'
  import { useAccountStore } from '@/store/modules/index.js'
  import icons from '@/assets/icons'
  // 3D rasmlar (oq fon olib tashlangan), kartaning chap tomonida: faol hisobda — yashil belgi,
  // qolganlarida — xira portfel. Bitta kartada faqat bittasi.
  import AccountBriefcaseImage from '@/assets/images/content/accountBriefcase.png'
  import AccountCurrentImage from '@/assets/images/content/accountCurrent.png'

  /**
   * «Hisoblarim» (DAS-20947): har hisob — bitta karta: rol (asosiy matn), ostida korxona va lavozim.
   * Faol hisob birinchi, ko'k chegara + «✓ Faol» + chapda yashil belgi (boshqalarida — xira portfel). Qidiruv — hisoblar 6 tadan ko'p
   * bo'lsa; ro'yxat balandligi doim qat'iy; ↑/↓ + Enter. Almashtirish — `store.changeAccount` (o'zgarmagan).
   */
  const store = useAccountStore()

  // Qidiruv — hisoblar 6 tadan ko'p bo'lsa.
  const SEARCH_FROM = 7
  const search = ref('')
  const cursor = ref(-1)
  const listRef = ref(null)

  const showSearch = computed(() => store.roleList.length >= SEARCH_FROM)

  // Apostrof turlari (ʻ ' ‘ ’) bir xil hisoblanadi — «O'zbekiston» / «Oʻzbekiston».
  const norm = (v) =>
    String(v ?? '')
      .toLowerCase()
      .replace(/[ʻʼ‘’`']/g, "'")
      .trim()

  // Faol hisob — birinchi; qolganlari backend tartibida. Qidiruv: korxona, rol, lavozim.
  const list = computed(() => {
    const q = norm(search.value)
    const rows = q
      ? store.roleList.filter((v) => [v.name, v.role, v.full_name].some((x) => norm(x).includes(q)))
      : [...store.roleList]
    const i = rows.findIndex((v) => v.key === store.activeRole)
    if (i > 0) rows.unshift(...rows.splice(i, 1))
    return rows
  })

  const isActive = (item) => item.key === store.activeRole

  const onPick = (item) => {
    store.changeAccount(item)
    store.organizationVisible = false
  }

  const onKeydown = (e) => {
    if (!store.organizationVisible || e.isComposing || !list.value.length) return
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault()
      const n = list.value.length
      const step = e.key === 'ArrowDown' ? 1 : -1
      cursor.value = cursor.value < 0 ? (step > 0 ? 0 : n - 1) : (cursor.value + step + n) % n
      nextTick(() =>
        listRef.value?.querySelector(`[data-idx="${cursor.value}"]`)?.scrollIntoView({ block: 'nearest' })
      )
    } else if (e.key === 'Enter' && !(e.ctrlKey || e.metaKey)) {
      const item = list.value[cursor.value]
      if (!item) return
      e.preventDefault()
      onPick(item)
    }
  }

  watch(
    () => store.organizationVisible,
    (v) => {
      if (v) {
        search.value = ''
        cursor.value = -1
        window.addEventListener('keydown', onKeydown)
      } else window.removeEventListener('keydown', onKeydown)
    }
  )
  // Qidirganda kursor birinchi topilganda turadi.
  watch(search, () => (cursor.value = list.value.length ? 0 : -1))
  onBeforeUnmount(() => window.removeEventListener('keydown', onKeydown))
</script>

<template>
  <UIModal
    v-model:visible="store.organizationVisible"
    :width="600"
    :persistent="false"
    :title="$t('content.changeAccount')"
  >
    <div class="flex flex-col gap-3 px-2 pt-3 pb-2">
      <n-input
        v-if="showSearch"
        v-model:value="search"
        clearable
        :placeholder="$t('content.changeAccountSearch')"
      >
        <template #prefix>
          <n-icon><Search20Regular /></n-icon>
        </template>
      </n-input>

      <!-- n-scrollbar: tutqich doim ko'rinadi, ustida kursor «pointer». Balandlik DOIM qat'iy — yuklanganda,
           qidirganda, hisoblar soni har xil bo'lsa ham oyna kattalashmaydi / kichraymaydi
           (qidiruvsiz 482px = qidiruv maydoni 34px + oraliq 12px + 436px). -->
      <n-scrollbar
        class="account-list -mr-3"
        trigger="none"
        :style="{ height: showSearch ? 'min(60vh, 436px)' : 'min(60vh, 482px)' }"
      >
        <div ref="listRef" class="flex flex-col gap-2 pr-3">
          <n-spin v-if="store.roleLoading && !store.roleList.length" class="w-full py-10" />

          <div
            v-else-if="!list.length"
            class="py-10 flex flex-col items-center gap-2 text-sm text-textColor3"
          >
            <n-icon size="28"><Search20Regular /></n-icon>
            {{ $t('content.changeAccountNotFound') }}
          </div>

          <div
            v-for="(item, idx) in list"
            :key="item.key"
            :data-idx="idx"
            class="account-row shrink-0 flex items-center gap-3 rounded-2xl border px-3 py-2.5 cursor-pointer transition-colors"
            :class="[isActive(item) && 'is-active', idx === cursor && 'is-cursor']"
            @mouseenter="cursor = idx"
            @click="onPick(item)"
          >
            <!-- Chapdagi bitta rasm: faol — yashil belgi; boshqasi — portfel, fondek xira (ustiga kelganda yorqinroq) -->
            <img
              :src="isActive(item) ? AccountCurrentImage : AccountBriefcaseImage"
              alt=""
              class="pointer-events-none select-none w-12 h-12 shrink-0 object-contain transition-opacity"
              :class="isActive(item) ? '' : idx === cursor ? 'opacity-80' : 'opacity-50'"
            />

            <span class="flex-1 min-w-0 flex flex-col">
              <span class="flex items-center gap-2 min-w-0">
                <span class="truncate text-[15px] leading-5 font-semibold text-textColor0">{{ item.role }}</span>
                <UIChip
                  v-if="isActive(item)"
                  class="shrink-0"
                  :label="$t('content.active')"
                  tone="green"
                  :icon="icons.figBadgeCheck"
                  compact
                />
              </span>
              <span class="truncate text-[13px] leading-5 text-textColor2" :title="item.name">{{ item.name }}</span>
              <span class="truncate text-xs leading-4 text-textColor3" :title="item.full_name">
                {{ item.full_name }}
              </span>
            </span>
          </div>
        </div>
      </n-scrollbar>
    </div>
  </UIModal>
</template>

<style scoped>
  .account-row {
    border-color: var(--surface-line);
  }

  .account-row.is-cursor {
    border-color: var(--primary-color);
  }

  /* Faol hisob — ko'k chegara + yengil ko'k fon. */
  .account-row.is-active {
    border-color: var(--primary-color);
    background-color: color-mix(in srgb, var(--primary-color) 6%, transparent);
  }

  /* n-scrollbar tutqichi — oddiy element, kursor «pointer». */
  .account-list :deep(.n-scrollbar-rail__scrollbar) {
    cursor: pointer;
  }
</style>
