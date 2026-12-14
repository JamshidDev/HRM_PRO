<script setup>
  import { UIModal } from '@/components/index.js'
  import StoryPreview from './StoryPreview.vue'
  import { useAccountStore, useMobileStoryStore } from '@/store/modules/index.js'
  import {
    Dismiss12Filled,
    FullScreenMaximize16Regular,
    ImageAdd24Regular,
    Phone16Regular,
    Play24Filled
  } from '@vicons/fluent'
  import { confirmDelete } from '@/components/notify/alertDialog.js'
  import i18n from '@/i18n/index.js'

  const { t } = i18n.global

  const store = useMobileStoryStore()
  const accStore = useAccountStore()

  const fileInput = ref(null)
  const previewVisible = ref(false)
  const previewIndex = ref(0)

  /* Vebdagi joylashuv — HAR RASMNING O'ZIDA (bir story'da ikkalasi bo'lishi mumkin): 'full' — rasm kartani butunlay
     to'ldiradi, 'design' — Figma telefon foni (telefon maketdagi joyga suriladi). Yangi rasmda boshlang'ich tanlov
     store'da (aniq Figma o'lchami → maket, qolgani → to'liq), keyin tile pastidagi tugmalar bilan o'zgartiriladi. */
  const fitButtons = computed(() => [
    { key: 'full', icon: FullScreenMaximize16Regular, title: `${t('mobileStoryPage.form.fitFull')}: ${t('mobileStoryPage.form.fitFullHint')}` },
    { key: 'design', icon: Phone16Regular, title: `${t('mobileStoryPage.form.fitDesign')}: ${t('mobileStoryPage.form.fitDesignHint')}` }
  ])
  const canEdit = computed(() => accStore.checkPermission(accStore.pn.mobileStoriesWrite))

  // Story hali yaratilmagan bo'lsa (create) slaydlar lokal to'planadi.
  const isPending = computed(() => !store.elementId)

  const triggerUpload = () => fileInput.value?.click()

  // Yuklangan rasmni qayta tayyorlab bo'lmasa (asl fayl yo'q, server rasmi o'qilmadi) — faylni qayta tanlash so'raladi.
  const replaceInput = ref(null)
  const replaceTarget = ref(null) // { id, fit }
  const onPickSlideFit = async (slide, fit) => {
    if (slide.fit === fit || store.slideReplacingId) return
    const done = await store._changeSlideFit(slide.id, fit)
    if (done) return
    $Alert.validation(t('mobileStoryPage.form.fitPickAgain'))
    replaceTarget.value = { id: slide.id, fit }
    replaceInput.value?.click()
  }
  const onReplaceFile = (e) => {
    const f = e.target.files?.[0]
    e.target.value = ''
    if (f && replaceTarget.value) store._replaceSlide(replaceTarget.value.id, f, replaceTarget.value.fit)
    replaceTarget.value = null
  }

  // Loyihaning umumiy o'chirish tasdig'i.
  const onDeleteSlide = (id) =>
    confirmDelete({ message: t('mobileStoryPage.slideDeleteConfirm'), onConfirm: () => store._deleteSlide(id) })
  // Ketma-ket — siqish async, parallel yuborilsa sort takrorlanadi.
  const onPickFiles = async (e) => {
    const files = Array.from(e.target.files ?? [])
    e.target.value = ''
    for (const f of files) {
      if (isPending.value) await store._addPendingSlide(f)
      else await store._addSlide(f)
    }
  }

  const openPreview = (index) => {
    previewIndex.value = index
    previewVisible.value = true
  }
</script>

<template>
  <div class="flex flex-wrap items-stretch gap-3">
    <input
      ref="fileInput"
      type="file"
      class="hidden"
      multiple
      accept=".png,.jpg,.jpeg,.webp,.mp4,.mov,.webm"
      @change="onPickFiles"
    />
    <input ref="replaceInput" type="file" class="hidden" accept=".png,.jpg,.jpeg,.webp" @change="onReplaceFile" />

    <div v-for="(s, i) in store.displaySlides" :key="s.id" class="slide-tile" @click="openPreview(i)">
      <video v-if="s.media_type === 'video'" :src="s.url" class="slide-media" muted preload="metadata" />
      <img
        v-else
        :src="s.url"
        class="slide-media"
        alt=""
        @load="(e) => store._noteSlideFit(s.id, e.target.naturalWidth, e.target.naturalHeight)"
      />
      <n-icon v-if="s.media_type === 'video'" :component="Play24Filled" :size="20" class="slide-play" />

      <!-- O'chirish: lokal element darhol, yuklangan slayd tasdiq bilan -->
      <button v-if="s.pending" class="slide-remove" @click.stop="store._removePendingSlide(s.id)">
        <n-icon :component="Dismiss12Filled" :size="12" />
      </button>
      <button
        v-else-if="accStore.checkPermission(accStore.pn.mobileStoriesDelete)"
        class="slide-remove"
        @click.stop="onDeleteSlide(s.id)"
      >
        <n-icon :component="Dismiss12Filled" :size="12" />
      </button>

      <!-- Joylashuv (faqat rasm; video har doim kartani to'ldiradi) -->
      <div v-if="s.media_type !== 'video'" class="slide-fit-toggle" @click.stop>
        <n-tooltip v-for="b in fitButtons" :key="b.key" trigger="hover">
          <template #trigger>
            <button
              type="button"
              class="slide-fit-btn"
              :class="{ 'is-active': s.fit === b.key }"
              :disabled="!s.pending && !canEdit"
              @click="onPickSlideFit(s, b.key)"
            >
              <n-icon :component="b.icon" :size="14" />
            </button>
          </template>
          {{ b.title }}
        </n-tooltip>
      </div>

      <div v-if="store.slideDeletingId === s.id || store.slideReplacingId === s.id" class="slide-loading">
        <n-spin :size="16" />
      </div>
    </div>

    <!-- Qo'shish tile -->
    <n-tooltip trigger="hover">
      <template #trigger>
        <button class="slide-add" :disabled="store.slideUploading" @click="triggerUpload">
          <n-spin v-if="store.slideUploading" :size="18" />
          <n-icon v-else :component="ImageAdd24Regular" :size="26" />
        </button>
      </template>
      {{ $t('mobileStoryPage.form.addSlideHint') }}
    </n-tooltip>

    <UIModal
      v-model:visible="previewVisible"
      :title="$t('mobileStoryPage.form.preview')"
      :width="380"
      height="min(94vh, 900px)"
      :persistent="false"
    >
      <StoryPreview :key="previewIndex" :start-index="previewIndex" />
    </UIModal>
  </div>
</template>

<style scoped>
  .slide-tile {
    position: relative;
    width: 92px;
    height: 112px;
    border-radius: 12px;
    overflow: hidden;
    background: var(--surface-ground);
    cursor: pointer;
    transition:
      transform 0.15s,
      box-shadow 0.15s;
  }
  .slide-tile:hover {
    transform: translateY(-2px);
    box-shadow: 0 8px 18px -10px rgba(16, 24, 40, 0.4);
  }
  .slide-media {
    width: 100%;
    height: 100%;
    object-fit: cover;
  }
  .slide-play {
    position: absolute;
    inset: 0;
    margin: auto;
    color: rgba(255, 255, 255, 0.9);
    pointer-events: none;
  }
  .slide-remove {
    position: absolute;
    top: 6px;
    right: 6px;
    display: flex;
    align-items: center;
    justify-content: center;
    width: 20px;
    height: 20px;
    border-radius: 999px;
    background: rgba(52, 64, 84, 0.75);
    color: #fff;
    cursor: pointer;
    transition: background-color 0.15s;
  }
  .slide-remove:hover {
    background: var(--danger-color);
  }
  /* Joylashuv tanlovi — har rasmning o'zida, tile pastida: [⛶ To'liq] [📱 Maket] */
  .slide-fit-toggle {
    position: absolute;
    left: 50%;
    bottom: 6px;
    display: flex;
    gap: 2px;
    padding: 2px;
    border-radius: 999px;
    background: rgba(16, 24, 40, 0.6);
    transform: translateX(-50%);
  }
  .slide-fit-btn {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 30px;
    height: 22px;
    border-radius: 999px;
    color: rgba(255, 255, 255, 0.85);
    cursor: pointer;
    transition:
      background-color 0.15s,
      color 0.15s;
  }
  .slide-fit-btn:hover:not(:disabled):not(.is-active) {
    background: rgba(255, 255, 255, 0.2);
  }
  .slide-fit-btn.is-active {
    background: #fff;
    color: var(--primary-color);
  }
  .slide-fit-btn:disabled {
    cursor: not-allowed;
  }
  .slide-loading {
    position: absolute;
    inset: 0;
    display: flex;
    align-items: center;
    justify-content: center;
    background: rgba(0, 0, 0, 0.45);
  }
  .slide-add {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 92px;
    height: 112px;
    border: 1px dashed var(--surface-line);
    border-radius: 12px;
    background: var(--surface-ground);
    color: var(--textColor3);
    cursor: pointer;
    transition:
      color 0.15s,
      border-color 0.15s;
  }
  .slide-add:hover:not(:disabled) {
    color: var(--primary-color);
    border-color: var(--primary-color);
  }
  .slide-add:disabled {
    cursor: not-allowed;
    opacity: 0.6;
  }
  /* Dropdown teleport qilinadi — scoped emas */
</style>
