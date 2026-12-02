<script setup>
  import { openSafeUrl } from '@/utils/sanitize.js'
  import Utils from '@/utils/Utils.js'
  import icons from '@/assets/icons'
  import i18n from '@/i18n/index.js'
  import { UIDayPicker, UIDeleteConfirm, UIProfileButton, UIFigBlock, UIFigField } from '@/components/index.js'
  import { useWorkerProfileStore } from '@/store/modules/index.js'

  /**
   * Figma "Pasport ma'lumotlar" (node 2609:73390) va "Xorijga chiqish pasporti"
   * (node 2810:73691) bloklari — maydonlar to'plamidan tashqari bir xil.
   */
  const props = defineProps({
    item: { type: Object, required: true },
    foreign: { type: Boolean, default: false }
  })

  const { t } = i18n.global
  const store = useWorkerProfileStore()
  // `item` — store ro'yxatidagi yozuvning o'zi; blok uni joyida tahrirlaydi,
  // shu bois maydonlar shu havola orqali yoziladi (prop'ni to'g'ridan-to'g'ri emas).
  const row = computed(() => props.item)

  const editing = ref(!row.value.exist) // yangi qo'shilgan yozuv darrov tahrirda ochiladi
  const fileRef = ref(null)
  const formRef = ref(null)

  // Majburiy maydonlar — bo'sh qolsa har biri ostida o'z xatosi chiqadi
  // (avval faqat umumiy «Ma'lumotlar yetarli emas!» oynasi chiqardi).
  const TRIGGER = ['input', 'blur', 'change']
  const required = (type) => ({
    required: true,
    type,
    message: t('rules.requiredField'),
    trigger: TRIGGER
  })
  const rules = computed(() => ({
    // Maskali joriy seriya bo'lsa bo'sh qoldirish mumkin (o'zgarmaydi).
    serial_number: row.value.serialMasked ? [] : required('string'),
    given_place: required('string'),
    address: required('string'),
    from_date: required('number'),
    to_date: [
      required('number'),
      {
        validator: (_, value) =>
          !value || !row.value.from_date || value >= row.value.from_date
            ? true
            : new Error(t('rules.endBeforeStart')),
        key: 'endDate',
        trigger: TRIGGER
      }
    ]
  }))
  const deleteVisible = ref(false)

  const loading = computed(() =>
    props.foreign ? store.foreignPassportLoading : store.passportLoading
  )

  const fileLabel = computed(() => {
    const name = row.value.file?.name
    if (!name) return t('universityPage.form.file')
    return row.value.file?.size ? name : Utils.fileNameFromUrl(name)
  })

  const hasStoredFile = computed(() => Boolean(row.value.file?.name && !row.value.file?.size))
  const hasFile = computed(() => Boolean(row.value.file?.name))
  // Serverdagi fayl olib tashlangani — saqlashda backendga bo'sh `file` yuboriladi
  const fileRemoved = ref(false)

  const onPickFile = () => fileRef.value?.click()
  const onFileChange = (e) => {
    const file = e.target.files?.[0]
    if (file) row.value.file = file
    // Bir xil faylni qayta tanlaganda ham `change` ishlashi uchun
    e.target.value = ''
  }

  const onRemoveFile = () => {
    if (hasStoredFile.value) fileRemoved.value = true
    row.value.file = null
  }

  const onFileBoxClick = () => {
    if (editing.value) onPickFile()
    else if (hasStoredFile.value) onDownload()
  }

  const onDownload = () => openSafeUrl(row.value.file.name)

  const onDelete = () => {
    deleteVisible.value = false
    if (!row.value.exist) {
      if (props.foreign) {
        store.foreignPassportList = store.foreignPassportList.filter((x) => x.id !== row.value.id)
      } else {
        store.passportList = store.passportList.filter((x) => x.id !== row.value.id)
      }
      return
    }
    props.foreign ? store._deleteForeignPassport(row.value.id) : store._deletePassport(row.value.id)
  }

  // Boshlanish sanasi o'zgarsa tugash sanasi qoidasi qayta tekshiriladi
  const onFromDateChange = () => {
    if (!row.value.to_date) return
    nextTick(() => formRef.value?.validate(undefined, (r) => r.key === 'endDate').catch(() => {}))
  }

  const onCancel = () => {
    formRef.value?.restoreValidation()
    editing.value = false
    fileRemoved.value = false
    props.foreign ? store._indexForeignPassport() : store._indexPassport()
  }

  const onSave = async () => {
    try {
      await formRef.value?.validate()
    } catch {
      return
    }

    const { serial_number, from_date, to_date, address, given_place, file, exist, id } = row.value
    const secondField = props.foreign ? given_place : address

    const formData = new FormData()
    formData.append('worker_id', store.workerId)
    if (serial_number) formData.append('serial_number', serial_number)
    formData.append('from_date', Utils.timeToZone(from_date))
    formData.append('to_date', Utils.timeToZone(to_date))
    formData.append(props.foreign ? 'given_place' : 'address', secondField)
    if (file?.size) formData.append('file', file)
    else if (exist && fileRemoved.value) formData.append('file', '')

    if (props.foreign) {
      exist ? store._updateForeignPassport(formData, id) : store._storeForeignPassport(formData)
    } else {
      exist ? store._updatePassport(formData, id) : store._storePassport(formData)
    }
    editing.value = false
    fileRemoved.value = false
  }
</script>

<template>
  <UIFigBlock
    :title="
      foreign
        ? $t('createWorkerPage.form.foreignPassportTitle')
        : $t('createWorkerPage.form.passportTitle')
    "
    :icon="icons.figIdCard"
  >
    <n-form ref="formRef" :model="row" :rules="rules" :show-label="false" class="profile-grid">
      <UIFigField
        :label="$t('createWorkerPage.form.serial_number')"
        path="serial_number"
        required
        :value="row.serial_number || row.serialMasked"
        :editing="editing"
      >
        <n-input
          v-model:value="row.serial_number"
          v-mask="`AA #######`"
          :placeholder="row.serialMasked || undefined"
          class="w-full"
        />
      </UIFigField>

      <UIFigField
        v-if="foreign"
        :label="$t('createWorkerPage.form.given_place')"
        path="given_place"
        required
        :value="row.given_place"
        :editing="editing"
      >
        <n-input v-model:value="row.given_place" class="w-full" />
      </UIFigField>

      <UIFigField
        :label="$t('createWorkerPage.form.from_date')"
        path="from_date"
        required
        :value="Utils.timeOnlyDate(row.from_date)"
        :editing="editing"
      >
        <UIDayPicker
          v-model:value="row.from_date"
          mode="day"
          class="w-full"
          @update:value="onFromDateChange"
        />
      </UIFigField>

      <UIFigField
        :label="$t('createWorkerPage.form.to_date')"
        path="to_date"
        required
        :value="Utils.timeOnlyDate(row.to_date)"
        :editing="editing"
      >
        <UIDayPicker
          v-model:value="row.to_date"
          mode="day"
          class="w-full"
        />
      </UIFigField>

      <UIFigField
        v-if="!foreign"
        :label="$t('createWorkerPage.form.citizenship')"
        path="address"
        required
        :value="row.address"
        :editing="editing"
      >
        <n-input v-model:value="row.address" class="w-full" />
      </UIFigField>

      <!-- Maketda oxirgi katak — punktir chegarali fayl qutisi -->
      <!-- Tahrirda maydonlar ostida xato uchun joy (18px) bor — quti inputlar bilan bir qatorda turishi uchun -->
      <div class="relative flex items-end" :class="{ 'pb-[18px]': editing }">
        <button
          type="button"
          class="file-box"
          :class="{ 'file-box--filled': hasFile }"
          :disabled="!editing && !hasStoredFile"
          :title="fileLabel"
          @click="onFileBoxClick"
        >
          <n-icon :size="24" :class="hasFile ? 'text-fig-text-brand' : 'text-fig-text-tertiary'">
            <component :is="hasFile ? icons.pdfFileIcon : icons.figImagePlus" />
          </n-icon>
          <span
            class="text-xs leading-4 text-center truncate w-full"
            :class="hasFile ? 'text-fig-text-primary' : 'text-fig-text-tertiary'"
          >
            {{ fileLabel }}
          </span>
        </button>
        <button
          v-if="editing && hasFile"
          type="button"
          class="file-box__remove"
          :title="$t('documentPage.signature.files.deleteTitle')"
          :aria-label="$t('documentPage.signature.files.deleteTitle')"
          @click.stop="onRemoveFile"
        >
          <n-icon :size="14">
            <component :is="icons.figXmark" />
          </n-icon>
        </button>
        <input ref="fileRef" type="file" accept=".pdf" class="hidden" @change="onFileChange" />
      </div>
    </n-form>

    <template #actions>
      <template v-if="editing">
        <!-- Saqlanmagan yozuvni o'chirishga hojat yo'q — «Bekor qilish» uni olib tashlaydi -->
        <UIProfileButton
          v-if="row.exist"
          variant="danger"
          :icon="icons.figTrash"
          @click="deleteVisible = true"
        >
          {{ $t('content.delete') }}
        </UIProfileButton>
        <UIProfileButton variant="danger" @click="onCancel">
          {{ $t('content.cancel') }}
        </UIProfileButton>
        <UIProfileButton :loading="loading" @click="onSave">
          {{ $t('content.save') }}
        </UIProfileButton>
      </template>
      <template v-else>
        <UIProfileButton variant="danger" :icon="icons.figTrash" @click="deleteVisible = true">
          {{ $t('content.delete') }}
        </UIProfileButton>
        <UIProfileButton
          v-if="hasStoredFile"
          variant="success"
          :icon="icons.figDownload"
          @click="onDownload"
        >
          {{ $t('content.download') }}
        </UIProfileButton>
        <UIProfileButton @click="editing = true">{{ $t('content.edit') }}</UIProfileButton>
      </template>
    </template>
  </UIFigBlock>

  <UIDeleteConfirm v-model:visible="deleteVisible" @confirm="onDelete" />
</template>

<style lang="scss" scoped>
  .profile-grid {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 12px;
    width: 100%;
  }

  .file-box {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 4px;
    width: 100%;
    height: 64px;
    padding: 8px;
    border: 1px dashed var(--fig-br-disable);
    border-radius: 16px;
    background: var(--fig-bg-disable);
    cursor: pointer;

    &:disabled {
      cursor: default;
    }
  }

  .file-box--filled {
    border-style: solid;
    border-color: var(--fig-br-secondary);
    padding-right: 28px;
    padding-left: 28px;
  }

  // PhotoBlock'dagi ✕ tugmasi bilan bir xil ko'rinish
  .file-box__remove {
    position: absolute;
    right: 8px;
    top: 8px;
    display: flex;
    align-items: center;
    padding: 4px;
    border: none;
    border-radius: 9999px;
    background: rgba(0, 0, 0, 0.4);
    backdrop-filter: blur(15px);
    color: #ffffff;
    cursor: pointer;

    &:hover {
      background: rgba(220, 38, 38, 0.85);
    }
  }

  @media (max-width: 976px) {
    .profile-grid {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }
  }

  @media (max-width: 480px) {
    .profile-grid {
      grid-template-columns: minmax(0, 1fr);
    }
  }
</style>
