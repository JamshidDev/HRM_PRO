<script setup>
  import {
    Desktop20Regular,
    Dismiss16Regular,
    Eraser20Regular,
    ImageAdd24Regular,
    Notepad20Regular,
    Phone20Regular
  } from '@vicons/fluent'

  import validationRules from '@/utils/validationRules.js'

  const formRef = ref(null)
  import { useComponentStore, useNotificationStore } from '@/store/modules/index.js'
  import { notificationTypes } from '@utils'
  import { notificationBanner } from '@/components/notify/notificationKind.js'
  import { UICropper } from '@/components/index.js'
  import UserRoleInfiniteSelect from '@pages/chat/notification/ui/UserRoleInfiniteSelect.vue'
  import { notificationTemplates } from './notificationTemplates.js'
  import { pickI18nText } from '@/utils/i18nText.js'
  import i18n from '@/i18n/index.js'

  const { t } = i18n.global

  const store = useNotificationStore()
  const componentStore = useComponentStore()

  // Ko'p tilli — title/message {uz, ru, en}. Til tab bilan almashadi; faqat uz majburiy.
  // O'zbekcha BITTA — yangi alifboda yoziladi (`uz` kalitida, tab «ÖZB»): uz, uz_kr, uz_new tilidagilar shuni ko'radi.
  const activeLang = ref('uz')
  const langs = [
    { key: 'uz', label: t('content.langUzNew') },
    { key: 'ru', label: t('content.ru') },
    { key: 'en', label: t('content.en') }
  ]
  const langFilled = (lang) =>
    Boolean(store.payload.title?.[lang]?.trim() || store.payload.message?.[lang]?.trim())

  // Tayyor xabarlar — tanlansa sarlavha + matn 3 tilda birdan to'ladi (keyin tahrirlash mumkin).
  const selectedTemplate = ref(null)
  const templateOptions = computed(() =>
    notificationTemplates.map((tpl) => ({
      label: tpl.label ? pickI18nText(tpl.label) : t(`notificationPage.templates.${tpl.key}`),
      value: tpl.key
    }))
  )
  // Tayyor hisobot tanlangan — matn/rasm/vaqt yo'q, faqat qabul qiluvchilar (qo'lda rejim).
  const reportTpl = computed(
    () => notificationTemplates.find((i) => i.key === selectedTemplate.value && i.report) || null
  )
  watch(
    () => store.mode,
    (mode) => {
      if (mode !== 'manual' && reportTpl.value) selectedTemplate.value = null
    }
  )
  const applyTemplate = (key) => {
    const tpl = notificationTemplates.find((i) => i.key === key)
    if (!tpl) return
    if (tpl.report) {
      store.mode = 'manual'
      store.payload.scheduled_at = null
      formRef.value?.restoreValidation()
      return
    }
    store.payload.title = { ...tpl.title }
    store.payload.message = { ...tpl.message }
    // Avvalgi «majburiy» xatosi qolib ketmasin — matn endi to'la.
    formRef.value?.restoreValidation()
  }
  // Sarlavha boshqa bo'lib qolsa (qo'lda o'zgartirildi yoki forma tozalandi) — tanlov bo'shaydi.
  watch(
    () => store.payload.title?.uz,
    (uz) => {
      const tpl = notificationTemplates.find((i) => i.key === selectedTemplate.value)
      if (tpl && !tpl.report && tpl.title.uz !== uz) selectedTemplate.value = null
    }
  )

  // «Tozalash» — sarlavha + matn barcha tillarda va «Tayyor xabar» tanlovi.
  const hasTexts = computed(() => langs.some((l) => langFilled(l.key)))
  const clearTexts = () => {
    store.payload.title = { uz: '', ru: '', en: '' }
    store.payload.message = { uz: '', ru: '', en: '' }
    selectedTemplate.value = null
    activeLang.value = 'uz'
    formRef.value?.restoreValidation()
  }

  const onSubmit = () => {
    // uz majburiy — bo'sh bo'lsa uz tabiga qaytaramiz.
    if (!store.payload.title?.uz?.trim() || !store.payload.message?.uz?.trim()) {
      activeLang.value = 'uz'
    }
    formRef.value?.validate((error) => {
      if (!error && reportTpl.value) {
        store._send_report(reportTpl.value.report)
        return
      }
      if (!error) {
        // Topic rejimi (FCM: all/hr/economist) yoki qo'lda userlarga.
        if (store.mode === 'topic') {
          store._send_topic()
        } else {
          store._send()
        }
      }
    })
  }

  // FCM topic'lari — backend `send-topic` (all/hr/economist/turnstile).
  const topicOptions = computed(() => [
    { label: t('notificationPage.topics.all'), value: 'all' },
    { label: t('notificationPage.topics.hr'), value: 'hr' },
    { label: t('notificationPage.topics.economist'), value: 'economist' },
    { label: t('notificationPage.topics.turnstile'), value: 'turnstile' }
  ])

  // Yuborish rejimi — select (topic / qo'lda).
  const modeOptions = computed(() => [
    { label: t('notificationPage.byTopic'), value: 'topic' },
    { label: t('notificationPage.byUser'), value: 'manual' }
  ])

  // Sarlavha / tavsif uchun til bo'yicha example (placeholder).
  const titleExamples = {
    uz: 'Masalan: Tizimda yangilanmoqda..',
    ru: 'Например: Идёт обновление системы..',
    en: 'e.g. System is updating..'
  }
  const messageExamples = {
    uz: 'Masalan: Iltimos, biroz kuting, tizim tez orada tayyor böladi.',
    ru: 'Например: Пожалуйста, подождите, система скоро будет готова.',
    en: 'e.g. Please wait, the system will be ready soon.'
  }

  // Qurilma turi — faqat qo'lda yuborishda tanlanadi; topic rejimida ikkalasi ham qat'iy.
  const isTopicMode = computed(() => store.mode === 'topic')
  const platformOptions = computed(() => [
    { value: 'mobile', label: t('notificationPage.platformMobile'), icon: Phone20Regular },
    { value: 'web', label: t('notificationPage.platformWeb'), icon: Desktop20Regular }
  ])

  const isPlatformOn = (value) =>
    isTopicMode.value || store.payload.platforms.includes(value)

  const togglePlatform = (value) => {
    if (isTopicMode.value) return
    const list = store.payload.platforms
    if (list.includes(value)) {
      // Kamida bittasi qolishi shart
      if (list.length === 1) return
      store.payload.platforms = list.filter((i) => i !== value)
    } else {
      store.payload.platforms = [...list, value]
    }
  }

  // Xabar turi — oddiy select (faqat matn).
  const typeOptions = computed(() =>
    Object.values(notificationTypes).map((i) => ({ label: i.label, value: i.value }))
  )

  // Rasm: chapda — tanlangan turdagi standart rasm (qabul qiluvchida shu chiqadi),
  // o'ngda — o'rniga o'z rasmini yuklash. O'z rasmi bo'lsa standart ishlatilmaydi.
  const defaultBanner = computed(() => notificationBanner({ alert: store.payload.action.type }))
  const IMAGE_TYPES = ['image/png', 'image/jpeg', 'image/webp']
  // Asl fayl chegarasi; qirqilgandan keyin rasm standart rasm o'lchamiga (1200 × 509) keltiriladi.
  const IMAGE_MAX_MB = 10
  // Backend `POST /v1/notifications/image` 2 MB dan katta faylni qabul qilmaydi (422) — tayyor 1200 × 509 fayl
  // shundan katta bo'lsa (detali ko'p PNG ~2.3 MB), WEBP qilib siqiladi.
  const UPLOAD_MAX_BYTES = 2 * 1024 * 1024
  const IMAGE_SIZE = { width: 1200, height: 509 }
  const IMAGE_EXT = { 'image/png': 'png', 'image/jpeg': 'jpg', 'image/webp': 'webp' }
  const cropperRef = ref(null)
  const imagePreview = ref(null)

  watch(
    () => store.payload.image,
    (file) => {
      if (imagePreview.value) URL.revokeObjectURL(imagePreview.value)
      imagePreview.value = file ? URL.createObjectURL(file) : null
    },
    // Rasm store'da qoladi (tab almashsa forma qayta yaratiladi) — ochilganda ham ko'rinsin, aks holda yashirin rasm yuborilardi.
    { immediate: true }
  )
  onBeforeUnmount(() => {
    if (imagePreview.value) URL.revokeObjectURL(imagePreview.value)
  })

  const pickImage = () => {
    if (store.saveLoading) return
    cropperRef.value?.openFile()
  }
  // Nisbati allaqachon to'g'ri rasm (1200 × 509 va shunga o'xshash) qirqilmaydi — faqat o'lchami keltiriladi.
  const ASPECT = IMAGE_SIZE.width / IMAGE_SIZE.height
  const useWithoutCrop = async (file) => {
    const bmp = await createImageBitmap(file)
    if (Math.abs(bmp.width / bmp.height - ASPECT) > 0.01) {
      bmp.close()
      return false
    }
    if (bmp.width === IMAGE_SIZE.width && bmp.height === IMAGE_SIZE.height) {
      await onCropped({ blob: file })
    } else {
      const canvas = document.createElement('canvas')
      canvas.width = IMAGE_SIZE.width
      canvas.height = IMAGE_SIZE.height
      const ctx = canvas.getContext('2d')
      ctx.imageSmoothingQuality = 'high'
      ctx.drawImage(bmp, 0, 0, IMAGE_SIZE.width, IMAGE_SIZE.height)
      const blob = await new Promise((r) => canvas.toBlob(r, file.type, 0.92))
      await onCropped({ blob })
    }
    bmp.close()
    return true
  }

  // Fayl tanlangach — qirqish oynasi ochilishidan oldin tur va hajm tekshiruvi.
  // Nisbati to'g'ri bo'lsa oyna ochilmaydi; aks holda qirqish oynasi o'zi ochiladi.
  const checkImage = (file) => {
    if (!IMAGE_TYPES.includes(file.type)) {
      $Toast.error(t('notificationPage.image.wrongType'))
      return false
    }
    if (file.size > IMAGE_MAX_MB * 1024 * 1024) {
      $Toast.error(t('notificationPage.image.tooBig', { n: IMAGE_MAX_MB }))
      return false
    }
    useWithoutCrop(file)
      .then((done) => {
        if (!done) cropperRef.value?.openWith(file)
      })
      .catch(() => cropperRef.value?.openWith(file))
    return false
  }
  // 2 MB dan katta bo'lsa — WEBP qilib, sifatni pasaytirib siqadi (0.9 → 0.5), sig'guncha.
  const fitUploadLimit = async (blob) => {
    if (blob.size <= UPLOAD_MAX_BYTES) return blob
    const bmp = await createImageBitmap(blob)
    const canvas = document.createElement('canvas')
    canvas.width = bmp.width
    canvas.height = bmp.height
    canvas.getContext('2d').drawImage(bmp, 0, 0)
    bmp.close()
    let out = blob
    for (const q of [0.9, 0.8, 0.7, 0.6, 0.5]) {
      out = (await new Promise((r) => canvas.toBlob(r, 'image/webp', q))) || out
      if (out.size <= UPLOAD_MAX_BYTES) break
    }
    return out
  }
  // Qirqilgan natija — aniq 1200 × 509, ≤ 2 MB.
  const onCropped = async ({ blob }) => {
    if (!blob) return
    const fitted = await fitUploadLimit(blob)
    const type = fitted.type || 'image/png'
    store.payload.image = new File([fitted], `notification.${IMAGE_EXT[type] || 'png'}`, { type })
  }
  const removeImage = () => {
    store.payload.image = null
  }

  onMounted(() => {
    if (componentStore.roles.length === 0) {
      componentStore._enums()
    }
  })
</script>

<template>
  <n-spin :show="componentStore.enumLoading">
    <n-form
      :disabled="store.saveLoading"
      ref="formRef"
      :rules="validationRules.common"
      :model="store.payload"
      size="medium"
    >
      <!-- Elementlar widthga qarab 2-ustunli grid'ga taqsimlangan.
           col-span-2 = keng (full row), aks holda = yarim (1/2). -->
      <div class="grid grid-cols-2 gap-x-3">
        <!-- Row 1: Yuborish rejimi | Xabar turi -->
        <n-form-item :label="$t('notificationPage.mode')">
          <n-select v-model:value="store.mode" :options="modeOptions" :disabled="!!reportTpl" />
        </n-form-item>
        <n-form-item :label="$t('content.type')">
          <n-select
            v-model:value="store.payload.action.type"
            :options="typeOptions"
            :placeholder="$t('content.type')"
            :disabled="!!reportTpl"
          />
        </n-form-item>

        <!-- Rasm: standart (turga qarab) | o'z rasmini yuklash -->
        <n-form-item
          class="col-span-2"
          :label="$t('notificationPage.image.title')"
          :show-feedback="false"
        >
          <div class="mb-4 grid w-full grid-cols-2 gap-3" :class="{ 'nf-disabled': reportTpl }">
            <div class="nf-img" :class="{ 'is-used': !store.payload.image }">
              <template v-if="defaultBanner">
                <img :src="defaultBanner.light" alt="" class="nf-img__pic nk-theme-light" />
                <img :src="defaultBanner.dark" alt="" class="nf-img__pic nk-theme-dark" />
              </template>
              <span class="nf-img__label">{{ $t('notificationPage.image.default') }}</span>
            </div>

            <div
              class="nf-img nf-img--upload"
              :class="{ 'is-used': store.payload.image, 'is-empty': !imagePreview }"
              role="button"
              tabindex="0"
              @click="pickImage"
              @keydown.enter.prevent="pickImage"
            >
              <template v-if="imagePreview">
                <img :src="imagePreview" alt="" class="nf-img__pic" />
                <span class="nf-img__label">{{ $t('notificationPage.image.custom') }}</span>
                <button
                  type="button"
                  class="nf-img__remove"
                  :title="$t('notificationPage.image.remove')"
                  :disabled="store.saveLoading"
                  @click.stop="removeImage"
                >
                  <n-icon :size="14"><Dismiss16Regular /></n-icon>
                </button>
              </template>
              <div v-else class="nf-img__empty">
                <n-icon :size="24" class="text-primary"><ImageAdd24Regular /></n-icon>
                <span class="nf-img__empty-title">{{ $t('notificationPage.image.upload') }}</span>
                <span class="nf-img__empty-hint">
                  {{ $t('notificationPage.image.hint', { n: IMAGE_MAX_MB }) }}
                </span>
              </div>
            </div>
          </div>
          <UICropper
            ref="cropperRef"
            :aspect-ratio="IMAGE_SIZE.width / IMAGE_SIZE.height"
            :output-size="IMAGE_SIZE"
            :accept="IMAGE_TYPES.join(',')"
            :before-open="checkImage"
            fill-default
            @on-result="onCropped"
          />
        </n-form-item>

        <!-- Row 2: bitta qatorda — o'ngда platforma tanlovi va til tab -->
        <div class="col-span-2 mb-1 flex flex-wrap items-center justify-between gap-2">
          <div class="flex min-w-0 flex-1 flex-wrap items-center gap-2">
            <div class="tg-lang shrink-0" :class="{ 'nf-disabled': reportTpl }">
              <button
                v-for="l in langs"
                :key="l.key"
                type="button"
                :disabled="!!reportTpl"
                class="tg-lang__btn"
                :class="{ 'tg-lang__btn--active': activeLang === l.key }"
                @click="activeLang = l.key"
              >
                {{ l.label }}
                <span v-if="langFilled(l.key)" class="tg-lang__dot" />
              </button>
            </div>

            <!-- Tayyor xabar — Telegram formasidagi bilan bir xil -->
            <n-select
              v-model:value="selectedTemplate"
              class="min-w-[180px] flex-1"
              size="small"
              clearable
              :options="templateOptions"
              :placeholder="$t('telegramBroadcast.templatePlaceholder')"
              @update:value="applyTemplate"
            >
              <template #prefix>
                <n-icon size="15" class="text-textColor3"><Notepad20Regular /></n-icon>
              </template>
            </n-select>
          </div>

          <!-- Topic rejimida platforma qat'iy: ikkalasi ham oladi, o'zgartirilmaydi -->
          <div class="flex items-center gap-1.5 shrink-0">
            <span
              v-for="p in platformOptions"
              :key="p.value"
              @click="togglePlatform(p.value)"
              :class="[
                'flex items-center gap-1 px-2.5 py-1 rounded-full text-xs border transition-colors select-none whitespace-nowrap',
                isTopicMode ? 'cursor-default opacity-70' : 'cursor-pointer',
                isPlatformOn(p.value)
                  ? 'bg-primary/10 border-primary/40 text-primary'
                  : 'bg-surface-ground border-surface-line text-textColor3'
              ]"
            >
              <component :is="p.icon" class="size-3.5" />
              {{ p.label }}
            </span>
          </div>
        </div>

        <!-- Row 3: Sarlavha (full) -->
        <!-- Tayyor hisobot: matn avtomatik — izoh kartasi -->
        <div v-if="reportTpl" class="nf-report col-span-2">
          {{ pickI18nText(reportTpl.hint) }}
        </div>
        <n-form-item
          class="col-span-2 nf-title-item"
          path="title"
          :rule="[
            {
              trigger: ['input', 'blur'],
              validator() {
                return reportTpl || store.payload.title?.uz?.trim() ? true : new Error(t('rules.requiredField'))
              }
            }
          ]"
        >
          <template #label>
            <div class="flex w-full items-center justify-between gap-2">
              <span>{{ $t('content.title') }}</span>
              <button
                type="button"
                class="nf-clear"
                :disabled="!hasTexts || store.saveLoading || !!reportTpl"
                @click="clearTexts"
              >
                <n-icon :size="15"><Eraser20Regular /></n-icon>
                {{ $t('notificationPage.clearTexts') }}
              </button>
            </div>
          </template>
          <!-- `skip-format` (RU): global `inputFormatter` kirill harflarini o'chiradi — ruscha matn uchun o'chiriladi. -->
          <n-input
            v-model:value="store.payload.title[activeLang]"
            :class="{ 'skip-format': activeLang === 'ru' }"
            :disabled="!!reportTpl"
            clearable
            :placeholder="titleExamples[activeLang]"
          />
        </n-form-item>

        <!-- Row 4: Matn — oddiy textarea (full) -->
        <n-form-item
          class="col-span-2"
          :label="$t('content.description')"
          path="message"
          :rule="[
            {
              trigger: ['input', 'blur'],
              validator() {
                return reportTpl || store.payload.message?.uz?.trim() ? true : new Error(t('rules.requiredField'))
              }
            }
          ]"
        >
          <n-input
            v-model:value="store.payload.message[activeLang]"
            :class="{ 'skip-format': activeLang === 'ru' }"
            :disabled="!!reportTpl"
            type="textarea"
            clearable
            :rows="4"
            :placeholder="messageExamples[activeLang]"
          />
        </n-form-item>

        <!-- ── Kimga + qolgan sozlamalar ──────────────────────────── -->
        <!-- TOPIC rejimi: Topic | Ekran  +  Vaqt (full) -->
        <template v-if="store.mode === 'topic'">
          <n-form-item :label="$t('notificationPage.topic')">
            <n-select v-model:value="store.payload.topic" :options="topicOptions" />
          </n-form-item>
          <n-form-item :label="$t('notificationPage.sendTime')">
            <n-date-picker
              class="w-full disable-mask"
              type="datetime"
              clearable
              :actions="['clear', 'confirm']"
              format="dd.MM.yyyy HH:mm"
              value-format="yyyy-MM-dd HH:mm:ss"
              v-model:formatted-value="store.payload.scheduled_at"
              :placeholder="$t('notificationPage.sendTimePlaceholder')"
            />
            <template #feedback>
              <span class="text-xs text-textColor3">{{ $t('notificationPage.sendTimeHint') }}</span>
            </template>
          </n-form-item>
        </template>

        <!-- QO'LDA rejim: forma tor ustunda turadi — foydalanuvchi tanlash va
             rejalashtirish har biri to'liq qatorda (9/3 bo'linish sig'mas edi). -->
        <template v-else>
          <n-form-item
            class="col-span-2"
            :label="$t('content.users')"
            path="userIds"
            :rule="[
              {
                trigger: ['input', 'blur'],
                validator() {
                  return !store.payload.all && !store.payload.userIds.length
                    ? new Error(t('rules.requiredField'))
                    : true
                }
              }
            ]"
          >
            <UserRoleInfiniteSelect />
          </n-form-item>
          <n-form-item class="col-span-2" :label="$t('notificationPage.sendTime')">
            <n-date-picker
              class="w-full disable-mask"
              :disabled="!!reportTpl"
              type="datetime"
              clearable
              :actions="['clear', 'confirm']"
              format="dd.MM.yyyy HH:mm"
              value-format="yyyy-MM-dd HH:mm:ss"
              v-model:formatted-value="store.payload.scheduled_at"
              :placeholder="$t('notificationPage.sendTimePlaceholder')"
            />
            <template #feedback>
              <span class="text-xs text-textColor3">{{ $t('notificationPage.sendTimeHint') }}</span>
            </template>
          </n-form-item>
        </template>
      </div>

      <!-- Row (oxirgi): tugmalar -->
      <div class="mt-2 grid grid-cols-2 gap-3">
        <n-button @click="store.resetForm()" type="error" ghost>
          {{ $t('content.cancel') }}
        </n-button>
        <n-button @click="onSubmit" :loading="store.saveLoading" type="primary">
          {{
            store.payload.scheduled_at ? $t('notificationPage.schedule') : $t('notificationPage.send')
          }}
        </n-button>
      </div>
    </n-form>
  </n-spin>
</template>

<style scoped>
  /* Label slot'i to'liq kenglikda bo'lsin — «Tozalash» o'ng chetga. */
  .nf-title-item :deep(.n-form-item-label) {
    width: 100%;
  }

  .nf-title-item :deep(.n-form-item-label__text) {
    flex: 1;
  }

  /* Tayyor hisobotda o'zgartirilmaydigan bloklar. */
  .nf-disabled {
    opacity: 0.5;
    pointer-events: none;
  }
  .nf-report {
    margin-bottom: 16px;
    padding: 12px 14px;
    border: 1px solid color-mix(in srgb, #7a5af8 30%, transparent);
    border-radius: 12px;
    background: color-mix(in srgb, #7a5af8 8%, transparent);
    color: var(--textColor2);
    font-size: 13px;
    line-height: 20px;
  }
  .nf-clear {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    padding: 2px 8px;
    border: 0;
    border-radius: 8px;
    background: transparent;
    color: var(--color-danger, #e5484d);
    font-size: 12px;
    font-weight: 500;
    line-height: 18px;
    cursor: pointer;
    transition: background 0.15s ease;
  }

  .nf-clear:hover:not(:disabled) {
    background: color-mix(in srgb, var(--color-danger, #e5484d) 10%, transparent);
  }

  .nf-clear:disabled {
    color: var(--textColor3);
    cursor: default;
    opacity: 0.6;
  }

  /* Rasm plitkalari — standart rasm nisbati (1200 × 509). */
  .nf-img {
    position: relative;
    aspect-ratio: 1200 / 509;
    overflow: hidden;
    border-radius: 12px;
    background: var(--surface-ground);
    transition: opacity 0.15s ease;
  }

  /* Ingichka ichki chegara — rasm ustida turadi, burchaklar toza qoladi. */
  .nf-img::after {
    content: '';
    position: absolute;
    inset: 0;
    border: 1px solid var(--surface-line);
    border-radius: inherit;
    pointer-events: none;
    transition:
      border-color 0.15s ease,
      box-shadow 0.15s ease;
  }

  /* Yuboriladigan rasm — ichkarida ko'k chegara (tashqarida chizilsa ota-element kesib qo'yadi);
     ishlatilmaydigani xiraroq. */
  .nf-img.is-used::after {
    border-color: var(--color-primary);
    box-shadow: inset 0 0 0 1px var(--color-primary);
  }

  .nf-img:not(.is-used):not(.is-empty) {
    opacity: 0.55;
  }

  .nf-img__pic {
    width: 100%;
    height: 100%;
    object-fit: cover;
    display: block;
  }

  .nf-img__label {
    position: absolute;
    left: 6px;
    bottom: 6px;
    padding: 2px 8px;
    border-radius: 999px;
    background: rgb(0 0 0 / 55%);
    color: #fff;
    font-size: 11px;
    line-height: 16px;
    /* Faqat hover'da ko'rinadi — rasmni to'sib turmasin. */
    opacity: 0;
    transform: translateY(2px);
    transition:
      opacity 0.15s ease,
      transform 0.15s ease;
    pointer-events: none;
  }

  .nf-img:hover .nf-img__label,
  .nf-img:focus-visible .nf-img__label {
    opacity: 1;
    transform: none;
  }

  .nf-img--upload {
    cursor: pointer;
  }

  .nf-img--upload.is-empty {
    background: transparent;
  }

  .nf-img--upload.is-empty::after {
    border-style: dashed;
    border-color: color-mix(in srgb, var(--textColor3) 45%, transparent);
  }

  .nf-img--upload.is-empty:hover {
    background: color-mix(in srgb, var(--color-primary) 4%, transparent);
  }

  .nf-img--upload.is-empty:hover::after {
    border-color: var(--color-primary);
  }

  .nf-img__empty {
    display: flex;
    height: 100%;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 2px;
    padding: 8px;
    text-align: center;
  }

  .nf-img__empty-title {
    color: var(--textColor1);
    font-size: 12px;
    font-weight: 500;
    line-height: 16px;
  }

  .nf-img__empty-hint {
    color: var(--textColor3);
    font-size: 11px;
    line-height: 14px;
  }

  .nf-img__remove {
    position: absolute;
    top: 6px;
    right: 6px;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 24px;
    height: 24px;
    border: 0;
    border-radius: 999px;
    background: rgb(0 0 0 / 55%);
    color: #fff;
    cursor: pointer;
  }

  .nf-img__remove:hover {
    background: var(--color-danger, #e5484d);
  }

  /* Til almashtirgich — Telegram formasi bilan bir xil segment «pill»lar. */
  .tg-lang {
    display: inline-flex;
    align-items: center;
    gap: 2px;
    padding: 2px;
    border-radius: 999px;
    background: var(--surface-ground, rgb(0 0 0 / 4%));
  }

  .tg-lang__btn {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    padding: 3px 10px;
    border: 0;
    border-radius: 999px;
    background: transparent;
    color: var(--textColor2);
    font-size: 12px;
    font-weight: 500;
    line-height: 1.4;
    cursor: pointer;
    transition:
      background 0.15s ease,
      color 0.15s ease;
  }

  .tg-lang__btn:hover {
    color: var(--textColor0);
  }

  .tg-lang__btn--active {
    background: var(--surface-section, #fff);
    color: var(--color-primary);
    box-shadow: 0 1px 2px rgb(0 0 0 / 8%);
  }

  .tg-lang__dot {
    width: 5px;
    height: 5px;
    border-radius: 999px;
    background: var(--color-success);
  }
</style>
