<script setup>
  /* «Hujjatda ko'rish»: blanka haqiqiy buyruqning birinchi varag'i (A4) tepasida qanday turishi.
     Varaq PDF'dagidek: tepada blanka, ostida sana / BUYRUQ № / shahar qatori, sarlavha, matn va imzo.
     Matn — kulrang chiziqlar (namuna), faqat blanka haqiqiy. Ro'yxatdan ham, tahrir oynasidan ham ochiladi. */
  import { UIModal } from '@/components/index.js'
  import BlankPreview from './BlankPreview.vue'

  defineProps({
    title: { type: String, default: '' },
    subtitle: { type: String, default: '' },
    image: { type: String, default: null },
    // Kimning blankasi — oyna sarlavhasi ostida
    organizationName: { type: String, default: '' }
  })
  const visible = defineModel('visible', { type: Boolean, default: false })

  // A4 varaq (210 × 297). Blanka matn eni bo'ylab, PDF'dagidek.
  const PAGE_W = 520
  const PAGE_H = Math.round((PAGE_W * 297) / 210)
  const PAD_X = 40
  const BLANK_W = PAGE_W - PAD_X * 2

  // Matn qatorlari (namuna): har xil uzunlik — haqiqiy matnga o'xshasin
  const paragraphs = [
    [100, 100, 100, 62],
    [100, 100, 84],
    [100, 100, 100, 100, 46]
  ]
</script>

<template>
  <UIModal v-model:visible="visible" :title="$t('documentsMenu.blanks.page.title')" width="640" height="min(88vh, 900px)">
    <div class="flex h-full min-h-0 flex-col gap-3">
      <div class="min-w-0">
        <p v-if="organizationName" class="truncate text-sm font-semibold text-textColor0" :title="organizationName">
          {{ organizationName }}
        </p>
        <p class="text-xs text-textColor3">{{ $t('documentsMenu.blanks.page.hint') }}</p>
      </div>

      <div class="bp-desk">
        <div class="bp-page" :style="{ width: `${PAGE_W}px`, height: `${PAGE_H}px`, padding: `28px ${PAD_X}px` }">
          <BlankPreview :title="title" :subtitle="subtitle" :image="image" :width="BLANK_W" />

          <!-- Sana · BUYRUQ № · shahar -->
          <div class="bp-head">
            <span class="bp-bar" style="width: 96px" />
            <div class="flex flex-col items-center gap-1">
              <span class="bp-doc">BUYRUQ</span>
              <span class="bp-bar" style="width: 36px" />
            </div>
            <span class="bp-bar" style="width: 72px" />
          </div>

          <!-- Sarlavha -->
          <div class="flex flex-col items-center gap-1.5">
            <span class="bp-bar bp-bar--bold" style="width: 62%" />
            <span class="bp-bar bp-bar--bold" style="width: 34%" />
          </div>

          <!-- Matn -->
          <div class="mt-5 flex flex-col gap-4">
            <div v-for="(p, i) in paragraphs" :key="i" class="flex flex-col gap-1.5">
              <span v-for="(w, j) in p" :key="j" class="bp-bar" :style="{ width: `${w}%`, marginLeft: j ? 0 : '6%' }" />
            </div>
          </div>

          <!-- Imzo -->
          <div class="bp-sign">
            <span class="bp-bar bp-bar--bold" style="width: 110px" />
            <span class="bp-bar bp-bar--bold" style="width: 90px" />
          </div>
        </div>
      </div>
    </div>
  </UIModal>
</template>

<style scoped>
  /* Varaq turgan joy: kulrang stol, varaq o'rtada; sig'masa shu yer aylanadi */
  .bp-desk {
    display: flex;
    flex: 1;
    min-height: 0;
    justify-content: center;
    overflow: auto;
    padding: 20px;
    border-radius: 12px;
    background: var(--fig-bg-secondary);
  }

  /* Varaq — dark mode'da ham oq qog'oz */
  .bp-page {
    display: flex;
    flex: none;
    flex-direction: column;
    background: #fff;
    border-radius: 2px;
    box-shadow:
      0 1px 3px rgb(16 24 40 / 0.1),
      0 8px 24px rgb(16 24 40 / 0.08);
  }

  .bp-head {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    margin: 18px 0 16px;
  }

  .bp-doc {
    font-family: 'Times New Roman', Times, serif;
    font-size: 13px;
    font-weight: 700;
    line-height: 1;
    letter-spacing: 0.04em;
    color: #111;
  }

  /* Namuna matn qatori — qog'ozdagi kulrang chiziq */
  .bp-bar {
    display: block;
    height: 5px;
    border-radius: 3px;
    background: #e3e6ec;
  }

  .bp-bar--bold {
    height: 6px;
    background: #cfd4dd;
  }

  .bp-sign {
    display: flex;
    justify-content: space-between;
    margin-top: 36px;
  }
</style>
