<script setup>
  /* Blankani tahrirlash. Ikki usul (tab): «Matn yozish» — standart shablonga 2 qator matn,
     «Rasm yuklash» — tayyor blanka rasmi (tizim chekkasini kesib, standart o'lchamga moslaydi).
     Tepada doim jonli ko'rinish — hujjatda qanday chiqishi. */
  import { UIModal, UITabs } from '@/components/index.js'
  import { confirmDialog } from '@/components/notify/alertDialog.js'
  import { useDocumentBlankStore } from '@/store/modules/index.js'
  import i18n from '@/i18n/index.js'
  import BlankPreview from './BlankPreview.vue'
  import BlankPageModal from './BlankPageModal.vue'
  import { BLANK_LAYOUT, BLANK_TEXT_MAX } from '../blankLayouts.js'
  import {
    BLANK_IMAGE_ACCEPT,
    BLANK_IMAGE_MAX_MB,
    prepareBlankImage
  } from '../blankImage.js'
  import {
    ArrowSync16Regular,
    Checkmark16Filled,
    Delete16Regular,
    DocumentOnePage20Regular,
    Image24Regular,
    ImageAdd24Regular,
    Sparkle16Regular
  } from '@vicons/fluent'

  const { t } = i18n.global
  const store = useDocumentBlankStore()
  const isImage = computed(() => store.form.mode === 'image')
  // «Rasm yuklash» hozircha yopiq — o'rnida «Tez orada». Tayyor bo'lgach true qilinadi (kod to'liq ishlaydi).
  const IMAGE_UPLOAD_READY = false
  const imageSoon = computed(() => isImage.value && !IMAGE_UPLOAD_READY)

  // Ko'rinish oyna eniga moslanadi (telefonda ham sig'sin). Bo'lim o'lchanadi (qog'oz yashirin bo'lganda ham):
  // eni − qog'oz chekkasi (16 + 16) − chegarasi (1 + 1).
  const sheetRef = ref(null)
  const previewWidth = ref(640)
  let ro = null
  watch(sheetRef, (el) => {
    ro?.disconnect()
    if (!el) return
    ro = new ResizeObserver(([e]) => (previewWidth.value = Math.max(240, Math.floor(e.contentRect.width) - 34)))
    ro.observe(el)
  })
  onBeforeUnmount(() => ro?.disconnect())
  const previewHeight = computed(() => Math.round((previewWidth.value * BLANK_LAYOUT.height) / BLANK_LAYOUT.width))

  /* ——— Matn ——— */
  const fit = ref({ title: true, subtitle: true })
  const onFit = (v) => (fit.value = v)

  // Fokusdagi maydon blankada ajratiladi; blankadagi qism bosilsa — o'sha maydonga o'tiladi.
  const focusPart = ref(null)
  const titleInput = ref(null)
  const subtitleInput = ref(null)
  const onPick = (part) => (part === 'title' ? titleInput : subtitleInput).value?.focus()

  /* ——— Rasm ——— */
  const uploadRef = ref(null)
  const imageBusy = ref(false)
  const openPicker = () => !imageBusy.value && !store.saving && uploadRef.value?.openOpenFileDialog()

  const formatSize = (bytes) => {
    if (!bytes) return ''
    if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`
    return `${(bytes / 1024 / 1024).toFixed(1)} MB`
  }

  /* Talablar — faqat eng muhim 2 tasi (oq fon, nisbat), yuklash maydoni ostida ketma-ket. Yuklangach doira ✓ yashil yoki ! sariq bo'ladi,
     o'ngda o'lchangan qiymat, mos kelmasa izoh o'rnida nima qilish kerakligi yoziladi (alohida ogohlantirish qutisi yo'q). */
  const info = computed(() => store.form.image_new)
  const fmtRatio = (r) => `${r.toFixed(1).replace('.', ',')} : 1`
  const requirements = computed(() => {
    const i = info.value
    const rows = [
      // Fayl hajmi / turi: katta fayl yuklashdan oldin to'xtatiladi, shuning uchun yuklangach doim ✓
      { key: 'file', bad: false, value: i && formatSize(i.size), warn: () => '' },
      { key: 'bg', bad: i && !i.bgWhite, value: null, warn: () => t('documentsMenu.blanks.warn.bg') },
      { key: 'ratio', bad: i?.ratioOff, value: i && fmtRatio(i.ratio), warn: () => t('documentsMenu.blanks.warn.ratio') }
    ]
    return rows.map((r) => {
      const state = !i ? 'idle' : r.bad ? 'warn' : 'ok'
      return {
        key: r.key,
        state,
        value: r.value,
        title: t(`documentsMenu.blanks.req.${r.key}.title`),
        text: state === 'warn' ? r.warn() : t(`documentsMenu.blanks.req.${r.key}.text`, { n: BLANK_IMAGE_MAX_MB })
      }
    })
  })

  const onImagePicked = async ({ file }) => {
    const raw = file?.file
    if (!raw) return
    if (!BLANK_IMAGE_ACCEPT.split(',').includes(raw.type)) {
      $Toast.error(t('documentsMenu.blanks.error.type'))
      return
    }
    if (raw.size > BLANK_IMAGE_MAX_MB * 1024 * 1024) {
      $Toast.error(t('documentsMenu.blanks.error.size', { n: BLANK_IMAGE_MAX_MB, size: formatSize(raw.size) }))
      return
    }
    imageBusy.value = true
    try {
      store.setImage(await prepareBlankImage(raw))
    } catch (e) {
      $Toast.error(t(`documentsMenu.blanks.error.${e?.message === 'empty' ? 'empty' : 'read'}`))
    } finally {
      imageBusy.value = false
    }
  }

  /* ——— Hujjatda ko'rish: blanka A4 varaq tepasida ——— */
  const pageVisible = ref(false)
  const canShowPage = computed(() => (isImage.value ? Boolean(store.shownImage) : true))

  /* ——— Saqlash ——— */
  const canSave = computed(() => {
    if (!store.dirty) return false
    // Backend har saqlashda tayyor PNG kutadi → rasm rejimida yangi tanlangan rasm bo'lishi shart.
    if (isImage.value) return IMAGE_UPLOAD_READY && Boolean(store.form.image_new)
    return (
      Boolean(store.form.title.trim()) &&
      Boolean(store.form.subtitle.trim()) &&
      fit.value.title &&
      fit.value.subtitle
    )
  })

  const onSubmit = () => {
    if (!canSave.value) return
    confirmDialog({
      type: 'confirm',
      title: t('documentsMenu.blanks.confirmTitle'),
      message: t('documentsMenu.blanks.confirmText', { name: store.form.organization_name }),
      confirmText: t('content.save'),
      onConfirm: () => store._save()
    })
  }
</script>

<template>
  <UIModal
    v-model:visible="store.visible"
    :title="$t('documentsMenu.blanks.editTitle')"
    width="760"
    height="min(85vh, 640px)"
  >
    <div :key="store.formKey" class="flex flex-col gap-4">
      <!-- Kimning blankasi (chapda) va usul tanlovi (o'ngda) — bir qatorda -->
      <div class="flex flex-wrap items-center justify-between gap-3">
        <div class="min-w-0 flex-1">
          <p class="truncate text-sm font-semibold text-textColor0" :title="store.form.organization_name">
            {{ store.form.organization_name }}
          </p>
          <p v-if="store.form.parent_name" class="truncate text-xs text-textColor3">
            {{ store.form.parent_name }}
          </p>
        </div>
        <UITabs v-model:value="store.form.mode" type="segment" size="small" class="shrink-0">
          <n-tab name="text">{{ $t('documentsMenu.blanks.modes.text') }}</n-tab>
          <n-tab name="image">{{ $t('documentsMenu.blanks.modes.image') }}</n-tab>
        </UITabs>
      </div>

      <!-- Jonli ko'rinish: hujjatdagidek oq qog'oz. Rasm rejimida rasm yo'q bo'lsa — shu joyning o'zi yuklash maydoni -->
      <!-- Rasm yuklash hali tayyor emas: hamma narsa xira va bosilmaydi, yuklash maydoni ichida «Tez orada» -->
      <div>
        <section ref="sheetRef" :inert="imageSoon || undefined">
          <div class="be-label" :class="{ 'be-soon': imageSoon }">
            <span>
              {{ $t('documentsMenu.blanks.previewLabel') }}
              <span v-if="!isImage" class="be-label__hint">· {{ $t('documentsMenu.blanks.previewHint') }}</span>
            </span>
            <span class="flex items-center gap-2">
              <span class="be-label__hint">{{ $t('documentsMenu.blanks.previewSize') }}</span>
              <n-button
                size="tiny"
                secondary
                type="primary"
                :disabled="!canShowPage"
                @click="pageVisible = true"
              >
                <template #icon><n-icon><DocumentOnePage20Regular /></n-icon></template>
                {{ $t('documentsMenu.blanks.page.title') }}
              </n-button>
            </span>
          </div>

          <!-- n-upload doim turadi (yashirin bo'lsa ham) — «Almashtirish» shu orqali fayl tanlaydi -->
          <n-upload
            v-if="isImage"
            v-show="!store.shownImage"
            ref="uploadRef"
            class="be-upload"
            :class="{ 'be-upload--soon': imageSoon }"
            :accept="BLANK_IMAGE_ACCEPT"
            :file-list="[]"
            :default-upload="false"
            :show-file-list="false"
            :disabled="imageSoon || imageBusy || store.saving"
            @change="onImagePicked"
          >
            <n-upload-dragger
              class="be-upload__drag"
              :class="{ 'be-upload__drag--soon': imageSoon }"
              :style="{ minHeight: `${previewHeight + 34}px` }"
            >
              <template v-if="imageSoon">
                <span class="text-[14px] leading-5 font-semibold text-fig-text-secondary">
                  {{ $t('dashboardPage.comingSoon') }}
                </span>
                <span class="text-[12px] leading-4 text-fig-text-tertiary">
                  {{ $t('documentsMenu.blanks.soonHint') }}
                </span>
              </template>
              <n-spin v-else-if="imageBusy" size="small" />
              <n-icon v-else size="28" class="text-fig-brand"><ImageAdd24Regular /></n-icon>
              <span v-if="!imageSoon" class="text-sm text-textColor1">
                {{ imageBusy ? $t('documentsMenu.blanks.upload.processing') : $t('documentsMenu.blanks.upload.drop') }}
              </span>
              <span v-if="!imageSoon" class="text-xs text-textColor3">
                {{ $t('documentsMenu.blanks.req.file.text', { n: BLANK_IMAGE_MAX_MB }) }}
              </span>
              <span v-if="!imageSoon" class="be-upload__auto">
                <n-icon size="14"><Sparkle16Regular /></n-icon>
                {{ $t('documentsMenu.blanks.req.auto') }}
              </span>
            </n-upload-dragger>
          </n-upload>

          <div v-show="!isImage || store.shownImage" class="blank-sheet">
            <BlankPreview
              v-if="!isImage"
              interactive
              :active="focusPart"
              :title="store.form.title"
              :subtitle="store.form.subtitle"
              :width="previewWidth"
              @fit="onFit"
              @pick="onPick"
            />
            <BlankPreview v-else-if="store.shownImage" :image="store.shownImage" :width="previewWidth" />
          </div>

          <!-- Tanlangan fayl: bitta qator, quti emas -->
          <div v-if="isImage && store.shownImage" class="be-file">
            <n-icon size="18" class="shrink-0 text-textColor3"><Image24Regular /></n-icon>
            <div class="min-w-0 flex-1">
              <p class="truncate text-sm text-textColor0" :title="info?.name">
                {{ info ? info.name : $t('documentsMenu.blanks.upload.saved') }}
              </p>
              <p v-if="info" class="truncate text-xs text-textColor3">
                {{ formatSize(info.size) }} · {{ $t('documentsMenu.blanks.upload.fitted', { w: info.width, h: info.height, size: formatSize(info.blob.size) }) }}
              </p>
            </div>
            <div class="flex shrink-0 items-center gap-1">
              <n-button size="small" quaternary :loading="imageBusy" :disabled="store.saving" @click="openPicker">
                <template #icon><n-icon><ArrowSync16Regular /></n-icon></template>
                {{ $t('documentsMenu.blanks.upload.replace') }}
              </n-button>
              <n-button
                size="small"
                quaternary
                type="error"
                :disabled="store.saving || imageBusy"
                @click="store.removeImage()"
              >
                <template #icon><n-icon><Delete16Regular /></n-icon></template>
                {{ $t('documentsMenu.blanks.upload.remove') }}
              </n-button>
            </div>
          </div>

          <!-- Rasmga talablar — yuklash ostida, birin-ketin -->
          <div v-if="isImage" :class="{ 'be-soon': imageSoon }">
            <div class="be-label mt-4">
              <span>{{ $t('documentsMenu.blanks.req.title') }}</span>
            </div>
            <ol class="be-req">
              <li v-for="r in requirements" :key="r.key" class="be-req__row" :class="`is-${r.state}`">
                <span class="be-req__dot">
                  <n-icon v-if="r.state === 'ok'" size="14"><Checkmark16Filled /></n-icon>
                  <span v-else-if="r.state === 'warn'" class="be-req__mark">!</span>
                </span>
                <span class="min-w-0 flex-1">
                  <span class="be-req__title">{{ r.title }}</span>
                  <span class="be-req__text">{{ r.text }}</span>
                </span>
                <span v-if="r.value" class="be-req__value">{{ r.value }}</span>
              </li>
            </ol>
          </div>
        </section>
      </div>

      <!-- Matn yozish -->
      <template v-if="!isImage">
        <section>
          <div class="be-label">
            <span>{{ $t('documentsMenu.blanks.titleLabel') }}</span>
            <span class="be-label__hint">{{ $t('documentsMenu.blanks.lines.one') }}</span>
          </div>
          <n-input
            ref="titleInput"
            v-model:value="store.form.title"
            :maxlength="BLANK_TEXT_MAX.title"
            show-count
            :input-props="{ spellcheck: false }"
            :status="fit.title ? undefined : 'error'"
            :placeholder="$t('documentsMenu.blanks.titlePlaceholder')"
            @focus="focusPart = 'title'"
            @blur="focusPart = null"
          />
          <p v-if="!fit.title" class="be-error">{{ $t('documentsMenu.blanks.tooLong') }}</p>
        </section>

        <section>
          <div class="be-label">
            <span>{{ $t('documentsMenu.blanks.subtitleLabel') }}</span>
            <span class="be-label__hint">{{ $t('documentsMenu.blanks.lines.two') }}</span>
          </div>
          <n-input
            ref="subtitleInput"
            v-model:value="store.form.subtitle"
            type="textarea"
            :maxlength="BLANK_TEXT_MAX.subtitle"
            show-count
            :autosize="{ minRows: 2, maxRows: 2 }"
            :input-props="{ spellcheck: false }"
            :status="fit.subtitle ? undefined : 'error'"
            :placeholder="$t('documentsMenu.blanks.subtitlePlaceholder')"
            @focus="focusPart = 'subtitle'"
            @blur="focusPart = null"
          />
          <p v-if="!fit.subtitle" class="be-error">{{ $t('documentsMenu.blanks.tooLong') }}</p>
        </section>
      </template>
    </div>

    <BlankPageModal
      v-model:visible="pageVisible"
      :title="store.form.title"
      :subtitle="store.form.subtitle"
      :image="isImage ? store.shownImage : null"
      :organization-name="store.form.organization_name"
    />

    <template #footer>
      <div class="be-footer">
        <n-button type="error" ghost :disabled="store.saving" @click="store.visible = false">
          {{ $t('content.cancel') }}
        </n-button>
        <n-button type="primary" :disabled="!canSave" :loading="store.saving" data-modal-submit @click="onSubmit">
          {{ $t('content.save') }}
        </n-button>
      </div>
    </template>
  </UIModal>
</template>

<style scoped>
  /* Maydon sarlavhasi: chapda nomi, o'ngda qisqa qoida (masalan «Ko'pi bilan 2 qator») */
  .be-label {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: 8px;
    margin-bottom: 6px;
    font-size: 13px;
    font-weight: 500;
    color: var(--textColor1);
  }

  .be-label__hint {
    font-size: 12px;
    font-weight: 400;
    color: var(--textColor3);
    white-space: nowrap;
  }

  .be-error {
    margin-top: 4px;
    font-size: 12px;
    color: var(--fig-text-red);
  }

  /* Blanka — qog'oz: dark mode'da ham oq */
  .blank-sheet {
    display: flex;
    justify-content: center;
    padding: 16px;
    border: 1px solid var(--fig-br-disable);
    border-radius: 12px;
    background: #fff;
  }

  /* Talablar — birin-ketin, doiralar tik chiziq bilan bog'langan */
  .be-req {
    display: flex;
    flex-direction: column;
  }

  .be-req__row {
    position: relative;
    display: flex;
    align-items: flex-start;
    gap: 12px;
    padding-bottom: 12px;
  }

  .be-req__row:last-child {
    padding-bottom: 0;
  }

  /* Tik chiziq — keyingi doiragacha */
  .be-req__row:not(:last-child)::before {
    content: '';
    position: absolute;
    top: 28px;
    bottom: 2px;
    left: 12px;
    width: 2px;
    border-radius: 1px;
    background: var(--fig-br-secondary);
  }

  .be-req__dot {
    display: flex;
    flex: none;
    align-items: center;
    justify-content: center;
    width: 26px;
    height: 26px;
    border: 2px solid var(--fig-br-secondary);
    border-radius: 50%;
    background: var(--surface-section);
    color: #fff;
    transition:
      background-color 0.25s ease,
      border-color 0.25s ease;
  }

  .is-ok .be-req__dot {
    border-color: var(--fig-text-green);
    background: var(--fig-text-green);
  }

  .is-warn .be-req__dot {
    border-color: var(--fig-icon-amber);
    background: var(--fig-icon-amber);
  }

  .be-req__mark {
    font-size: 14px;
    font-weight: 800;
    line-height: 1;
  }

  .be-req__title {
    display: block;
    font-size: 13px;
    font-weight: 600;
    line-height: 18px;
    color: var(--textColor0);
  }

  .be-req__text {
    display: block;
    font-size: 12px;
    line-height: 16px;
    color: var(--textColor3);
  }

  .is-warn .be-req__text {
    color: var(--fig-chip-amber-text);
  }

  .be-req__value {
    flex: none;
    padding-top: 4px;
    font-size: 12px;
    font-weight: 600;
    line-height: 16px;
  }

  .is-ok .be-req__value {
    color: var(--fig-text-green);
  }

  .is-warn .be-req__value {
    color: var(--fig-chip-amber-text);
  }

  /* Yuklash maydoni — ko'rinish (qog'oz) o'rnida, xuddi shu o'lcham va burchak */
  .be-upload,
  .be-upload :deep(.n-upload-trigger) {
    display: block;
    width: 100%;
  }

  .be-upload__auto {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    margin-top: 4px;
    font-size: 12px;
    color: var(--fig-chip-brand-text);
  }

  .be-upload__drag {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 4px;
    padding: 12px 16px;
    border-radius: 12px;
    text-align: center;
  }

  /* Tanlangan fayl — qog'oz ostidagi oddiy qator */
  .be-file {
    display: flex;
    align-items: center;
    gap: 10px;
    margin-top: 8px;
    padding-left: 2px;
  }

  /* «Tez orada»: ostidagi elementlar xira ko'rinadi, ustida yozuv */
  .be-soon {
    opacity: 0.4;
    pointer-events: none;
    user-select: none;
  }

  /* «Tez orada» — yuklash maydoni (yozuvi xira emas, faqat chegarasi och) */
  .be-upload--soon :deep(.n-upload-trigger--disabled) {
    opacity: 1;
  }

  .be-upload__drag--soon {
    background: var(--fig-bg-secondary);
    opacity: 1;
    cursor: default;
  }

  /* Pastki tugmalar — tana bilan bir chetda, ustida ajratuvchi chiziq */
  .be-footer {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 12px;
    margin: 0 -8px -8px;
    padding: 12px 24px;
    border-top: 1px solid var(--surface-line);
  }
</style>
