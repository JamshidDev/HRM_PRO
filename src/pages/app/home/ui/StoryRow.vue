<script setup>
  /**
   * Figma "Story Container" (node 3257:112485) — 90×109 muqovalar qatori.
   *
   * Manba: `GET /v1/mobile/stories`. Server chop etilganlarini o'zi filtrlaydi
   * va tartiblaydi, `title`/`subtitle` ni `Accept-Language` bo'yicha tayyor
   * matn qilib beradi. Muqova — birinchi slayd (`slides[0].url`, MinIO
   * presigned havolasi).
   *
   * Muqovaga bosilganda to'liq ekran ko'ruvchisi ochiladi (`StoryViewer.vue`,
   * Figma node 4054:30039) va story `seen` deb belgilanadi.
   * Hoshiya: ko'rilmagan (`is_seen: false`) — yashil, ko'rilgan — kulrang.
   * Tartib — serverdan kelgani (admin'dagi «Tartib» maydoni bo'yicha).
   */
  import { useHomeStore } from '@/store/modules/index.js'
  import { useAppSetting, Utils } from '@/utils/index.js'
  import { ChevronLeft20Filled, ChevronRight20Filled } from '@vicons/fluent'

  const store = useHomeStore()

  // Ingichka skroll + hover'da ‹ › tugmalar (faqat shu tomonga surish mumkin bo'lsa)
  const scroller = ref(null)
  const canLeft = ref(false)
  const canRight = ref(false)
  const updateArrows = () => {
    const el = scroller.value
    if (!el) return
    canLeft.value = el.scrollLeft > 2
    canRight.value = el.scrollLeft + el.clientWidth < el.scrollWidth - 2
  }
  // Bitta muqovaga surish: muqova eni + oradagi gap
  const scrollByPage = (dir) => {
    const el = scroller.value
    if (!el) return
    const item = el.firstElementChild
    const gap = parseFloat(getComputedStyle(el).columnGap) || 0
    const step = (item?.offsetWidth || 90) + gap
    el.scrollBy({ left: dir * step, behavior: 'smooth' })
  }
  let ro = null
  watch(scroller, (el) => {
    ro?.disconnect()
    if (!el) return
    ro = new ResizeObserver(updateArrows)
    ro.observe(el)
    nextTick(updateArrows)
  })
  watch(
    () => store.stories.length,
    () => nextTick(updateArrows)
  )
  onBeforeUnmount(() => ro?.disconnect())

  const coverOf = (story) => {
    const slides = [...(story.slides ?? [])].sort((a, b) => (a.sort ?? 0) - (b.sort ?? 0))
    return (
      slides.find((s) => s.media_type === 'image')?.url ||
      slides[0]?.url ||
      useAppSetting.noAvailableImage
    )
  }
</script>

<template>
  <!-- Maketda story'lar bitta qatorda. Tor ekranda ular ikkinchi qatorga
       sinib ketmasligi uchun qator gorizontal skroll qilinadi. -->
  <div v-if="store.stories.length" class="story-row group relative">
    <div
      ref="scroller"
      class="nk-scroll story-row__scroller -mx-1 flex items-center gap-4 overflow-x-auto px-1 pt-1 pb-2 sm:gap-5"
      @scroll.passive="updateArrows"
    >
      <div
        v-for="(story, index) in store.stories"
        :key="story.id"
        :title="story.title || ''"
        role="button"
        class="relative h-[109px] w-[90px] shrink-0 cursor-pointer overflow-hidden rounded-2xl border-[3px] bg-fig-blue-100 transition-[transform,border-color] hover:scale-[1.03]"
        :class="story.is_seen ? 'border-fig-br-secondary' : 'border-fig-green-400'"
        @click="store.openStory(index)"
      >
        <!-- Maket (3257:112486): fon `bg-brand-surface` (#d1e9ff), rasm 96px (111:135), vertikal markazda.
           Figma'da hoshiya ICHKARIDA va rasm ramkadan 3px chiqadi; CSS'da hoshiya tashqarida, shuning
           uchun -6px. -->
        <img
          :src="coverOf(story)"
          alt=""
          class="absolute top-1/2 -left-[6px] aspect-[111/135] w-[calc(100%+12px)] max-w-none -translate-y-1/2 object-cover"
          @error="Utils.onImgError"
        />
      </div>
    </div>
    <button
      v-show="canLeft"
      type="button"
      class="story-row__arrow left-0"
      @click="scrollByPage(-1)"
    >
      <n-icon size="18"><ChevronLeft20Filled /></n-icon>
    </button>
    <button
      v-show="canRight"
      type="button"
      class="story-row__arrow right-0"
      @click="scrollByPage(1)"
    >
      <n-icon size="18"><ChevronRight20Filled /></n-icon>
    </button>
  </div>
</template>

<style scoped>
  /* Hover'da chiqadigan yumaloq ‹ › tugmalar — muqovalar ustida, o'rtada */
  .story-row__arrow {
    position: absolute;
    top: calc(50% - 4px);
    z-index: 2;
    display: flex;
    align-items: center;
    justify-content: center;
    width: 32px;
    height: 32px;
    border-radius: 999px;
    transform: translateY(-50%);
    background: var(--surface-section);
    color: var(--textColor0);
    border: 1px solid var(--surface-line);
    box-shadow: 0 4px 12px rgb(0 0 0 / 0.12);
    cursor: pointer;
    opacity: 0;
    transition:
      opacity 0.2s,
      background-color 0.2s;
  }
  .story-row:hover .story-row__arrow {
    opacity: 1;
  }
  .story-row__arrow:hover {
    background: var(--surface-ground);
  }
  /* Telefon: hover yo'q — tugmalar chiqmaydi, barmoq bilan suriladi */
  @media (hover: none) {
    .story-row__arrow {
      display: none;
    }
  }
</style>
