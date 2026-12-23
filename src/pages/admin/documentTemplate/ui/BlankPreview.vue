<script setup>
  /**
   * Korxona blankasi — hujjat tepasidagi sarlavha (logo, bosh tashkilot, korxona nomi, ko'k chiziq).
   * O'lcham Figma «Organizations list» maketidan (px ichida): standart 654×87.
   * Blanka har doim tabiiy o'lchamida chiziladi va `width` ga moslab kichraytiriladi — hujjatdagidek ko'rinadi.
   * Uzun matn shrifti o'zi kichrayadi va ko'proq qatorga bo'linadi (`blankText.js`); shunda ham sig'masa — `fit` hodisasi.
   * `image` berilsa — tayyor blanka rasmi shu o'lchamda ko'rsatiladi (matn shabloni o'rniga).
   */
  import logoUrl from '@/assets/images/blank/logo.png'
  import lineUrl from '@/assets/images/blank/lineSmall.svg?url'
  import shapeUrl from '@/assets/images/blank/shapeSmall.svg?url'
  import { BLANK_LAYOUT as spec } from '../blankLayouts.js'
  import { layoutBlankText, loadBlankFonts } from '../blankText.js'

  const props = defineProps({
    // Yuqori qator — bosh tashkilot («“Temiryo‘lInfratuzilma” AJ»)
    title: { type: String, default: '' },
    // Pastki qator — korxona nomi («“Buxoro … masofasi” filiali»)
    subtitle: { type: String, default: '' },
    // Tayyor blanka rasmi (URL) — berilsa shablon o'rniga shu chiziladi
    image: { type: String, default: null },
    // Ko'rsatiladigan kenglik (px); null — tabiiy o'lcham
    width: { type: Number, default: null },
    // Tahrir oynasida: matn qismlari bosiladi ('title' | 'subtitle'), tahrirlanayotgani ajratiladi
    interactive: { type: Boolean, default: false },
    active: { type: String, default: null }
  })
  const emits = defineEmits(['fit', 'pick'])

  const partClass = (part) =>
    props.interactive
      ? ['blank-preview__part', { 'blank-preview__part--active': props.active === part }]
      : null
  const pick = (part) => props.interactive && emits('pick', part)

  const scale = computed(() => (props.width ? props.width / spec.width : 1))

  const px = (box) => ({
    left: `${box.left}px`,
    top: `${box.top}px`,
    width: `${box.width}px`,
    height: `${box.height}px`
  })

  const textStyle = (box) => ({
    left: `${box.center - box.width / 2}px`,
    top: `${box.top}px`,
    width: `${box.width}px`,
    height: `${box.height}px`,
    fontSize: `${box.fontSize}px`,
    lineHeight: `${box.lineHeight}px`,
    fontWeight: box.weight
  })

  // Shrift yuklangach qayta hisoblanadi (yuklanmasdan o'lchansa eni noto'g'ri chiqadi).
  const fontsReady = ref(false)
  onMounted(async () => {
    try {
      await loadBlankFonts()
    } finally {
      fontsReady.value = true
    }
  })
  const text = computed(() => {
    void fontsReady.value
    return layoutBlankText({ title: props.title, subtitle: props.subtitle })
  })
  watch([text, fontsReady], () => {
    if (props.image || !fontsReady.value) return
    emits('fit', { title: text.value.title.fits, subtitle: text.value.subtitle.fits })
  })
</script>

<template>
  <div
    class="blank-preview"
    :style="{ width: `${spec.width * scale}px`, height: `${spec.height * scale}px` }"
  >
    <img v-if="image" class="blank-preview__image" :src="image" alt="" />
    <div
      v-else
      class="blank-preview__sheet"
      :style="{ width: `${spec.width}px`, height: `${spec.height}px`, transform: `scale(${scale})` }"
    >
      <img class="blank-preview__img" :src="lineUrl" alt="" :style="px(spec.line)" />
      <img class="blank-preview__img" :src="shapeUrl" alt="" :style="px(spec.shape)" />
      <img class="blank-preview__img blank-preview__logo" :src="logoUrl" alt="" :style="px(spec.logo)" />
      <p
        v-for="part in ['title', 'subtitle']"
        :key="part"
        class="blank-preview__text"
        :class="partClass(part)"
        :style="textStyle(text[part])"
        @click="pick(part)"
      >
        <span v-for="(row, i) in text[part].lines" :key="i" class="blank-preview__row">{{ row }}</span>
      </p>
    </div>
  </div>
</template>

<style scoped>
  /* Blanka — qog'oz: har doim oq fon, dark mode'da ham (hujjatdagidek). */
  .blank-preview {
    position: relative;
    flex: none;
    overflow: hidden;
    background: #fff;
  }

  .blank-preview__sheet {
    position: absolute;
    top: 0;
    left: 0;
    transform-origin: 0 0;
  }

  .blank-preview__img {
    position: absolute;
    display: block;
    max-width: none;
  }

  .blank-preview__logo {
    object-fit: cover;
  }

  /* Tayyor blanka rasmi — 654:87 ga moslangan PNG, butun joyni egallaydi */
  .blank-preview__image {
    display: block;
    width: 100%;
    height: 100%;
    object-fit: contain;
  }

  .blank-preview__text {
    position: absolute;
    margin: 0;
    color: #2f72b9;
    /* Blanka — qog'oz, har doim Poppins (Figma + backend'ga ketadigan PNG ham shu shriftda, blankRender.js).
       Global shrift tanlovi `:where(...) { font-family: var(--app-font) !important }` uni almashtirib yuborardi →
       oyna ko'rinishi PNG bilan farq qilardi. :where() ning og'irligi 0, shuning uchun bu !important yutadi. */
    font-family: 'BlankPoppins', 'Poppins', sans-serif !important;
    text-align: center;
    white-space: nowrap;
  }

  /* Qatorlar `blankText.js` da bo'lingan — brauzer o'zi ko'chirmaydi */
  .blank-preview__row {
    display: block;
  }

  /* Tahrir oynasida: qism ustiga kelinsa / tahrirlanayotgan bo'lsa — uzuq chiziqli ramka.
     Ramka blanka bilan birga kichrayadi, shuning uchun qalinroq (2px ≈ ekranda 1–2px). */
  .blank-preview__part {
    min-height: 1em;
    border-radius: 4px;
    cursor: pointer;
    outline: 2px dashed transparent;
    outline-offset: 3px;
    transition: outline-color 0.15s ease;
  }

  .blank-preview__part:hover {
    outline-color: rgb(47 114 185 / 35%);
  }

  .blank-preview__part--active,
  .blank-preview__part--active:hover {
    outline-color: rgb(47 114 185 / 80%);
  }
</style>

<!-- Blanka shrifti — Poppins Bold / ExtraBold (Google'dan faqat 400–700 yuklanadi, 800 yo'q). -->
<style>
  @font-face {
    font-family: 'BlankPoppins';
    font-weight: 700;
    font-display: swap;
    src: url('@/assets/fonts/Poppins-Bold.ttf') format('truetype');
  }

  @font-face {
    font-family: 'BlankPoppins';
    font-weight: 800;
    font-display: swap;
    src: url('@/assets/fonts/Poppins-ExtraBold.ttf') format('truetype');
  }
</style>
