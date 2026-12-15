<script setup>
  // «Yaqin qarindoshlari» — HR oynasidagi jadval (`RelativeInfo.vue`) ko'rinishida + tahrirlash:
  // o'ng yuqoridagi qalam → har qarindosh bitta qator maydonlar (qo'shish / o'chirish) → «Saqlash» → tasdiqlash.
  // BACKEND: o'z qarindoshlarini saqlash endpointi yo'q — hozircha faqat sahifadagi ma'lumot (mock) o'zgaradi.
  import { Add16Regular, Delete16Regular, Edit20Regular } from '@vicons/fluent'
  import Utils from '@/utils/Utils.js'
  import i18n from '@/i18n/index.js'
  import SectionHeader from '@/components/worker/ui/shared/SectionHeader.vue'
  import { confirmDialog } from '@/components/notify/alertDialog.js'
  import UsersIcon from '@/assets/icons/usersIcon.svg'

  const props = defineProps({
    // `worker.relatives`; saqlanganda yangi ro'yxat `save` bilan qaytariladi (ota sahifa yozadi)
    relatives: { type: Array, default: () => [] },
    canEdit: { type: Boolean, default: false }
  })

  const emit = defineEmits(['save'])

  const { t } = i18n.global

  const editing = ref(false)
  const rows = ref([])
  let snapshot = ''

  const toRow = (r = {}) => ({
    relative: r.relative?.name ?? '',
    last_name: r.last_name ?? '',
    first_name: r.first_name ?? '',
    middle_name: r.middle_name ?? '',
    birthday: r.birthday ? String(r.birthday).slice(0, 10) : null,
    birth_place: r.birth_place ?? '',
    post_name: r.post_name ?? ''
  })

  const startEdit = () => {
    rows.value = props.relatives.map(toRow)
    snapshot = JSON.stringify(rows.value)
    editing.value = true
  }

  const addRow = () => rows.value.push(toRow())
  const removeRow = (idx) => rows.value.splice(idx, 1)

  const dirty = computed(() => JSON.stringify(rows.value) !== snapshot)
  // Bo'sh qator saqlanmaydi: qarindoshligi va familiyasi bo'lishi shart
  const filled = (r) => r.relative.trim() && r.last_name.trim()
  const canSave = computed(() => dirty.value && rows.value.every((r) => filled(r) || !Object.values(r).some(Boolean)))

  const save = () => {
    confirmDialog({
      type: 'confirm',
      title: t('profilePage.personal.saveConfirmTitle'),
      message: t('profilePage.personal.saveConfirmText', { section: t('workerView.tabs.relative') }),
      confirmText: t('content.save'),
      onConfirm: async () => {
        // BACKEND: bu yerda saqlash so'rovi bo'ladi
        const next = rows.value.filter(filled).map((r) => ({
          relative: { name: r.relative.trim() },
          last_name: r.last_name.trim(),
          first_name: r.first_name.trim(),
          middle_name: r.middle_name.trim(),
          birthday: r.birthday,
          birth_place: r.birth_place.trim(),
          post_name: r.post_name.trim()
        }))
        emit('save', next)
        editing.value = false
        $Toast.success(t('profilePage.personal.saved'))
      }
    })
  }

  const columns = computed(() => [
    t('relativePage.form.relative'),
    t('content.fullName'),
    t('relativePage.form.birthday'),
    t('relativePage.form.birthdayPlace'),
    t('relativePage.form.post_name')
  ])
</script>

<template>
  <SectionHeader :title="$t('workerView.tabs.relative')" :icon="UsersIcon" large>
    <template #trailing>
      <n-tooltip v-if="canEdit && !editing" trigger="hover">
        <template #trigger>
          <n-button size="small" secondary type="primary" circle :aria-label="$t('content.edit')" @click="startEdit">
            <template #icon>
              <n-icon><Edit20Regular /></n-icon>
            </template>
          </n-button>
        </template>
        {{ $t('content.edit') }}
      </n-tooltip>
    </template>

    <!-- Tahrirlash: har qarindosh — bitta kartochka -->
    <div v-if="editing" class="flex flex-col gap-3">
      <div v-for="(r, idx) in rows" :key="idx" class="info-box-ground rounded-3xl p-4">
        <div class="flex items-center justify-between gap-2 mb-2">
          <span class="text-sm font-semibold text-textColor0">{{ idx + 1 }}. {{ r.relative || $t('relativePage.form.relative') }}</span>
          <n-button size="small" quaternary type="error" @click="removeRow(idx)">
            <template #icon>
              <n-icon><Delete16Regular /></n-icon>
            </template>
            {{ $t('content.delete') }}
          </n-button>
        </div>
        <n-form label-placement="top" class="grid grid-cols-1 md:grid-cols-3 gap-x-3 gap-y-2">
          <n-form-item :label="$t('relativePage.form.relative')" :show-feedback="false">
            <n-input v-model:value="r.relative" :placeholder="$t('relativePage.form.relative')" />
          </n-form-item>
          <n-form-item :label="$t('profilePage.personal.lastName')" :show-feedback="false">
            <n-input v-model:value="r.last_name" :placeholder="$t('profilePage.personal.lastName')" />
          </n-form-item>
          <n-form-item :label="$t('profilePage.personal.firstName')" :show-feedback="false">
            <n-input v-model:value="r.first_name" :placeholder="$t('profilePage.personal.firstName')" />
          </n-form-item>
          <n-form-item :label="$t('profilePage.personal.middleName')" :show-feedback="false">
            <n-input v-model:value="r.middle_name" :placeholder="$t('profilePage.personal.middleName')" />
          </n-form-item>
          <n-form-item :label="$t('relativePage.form.birthday')" :show-feedback="false">
            <n-date-picker
              v-model:formatted-value="r.birthday"
              type="date"
              value-format="yyyy-MM-dd"
              format="dd.MM.yyyy"
              clearable
              class="w-full"
            />
          </n-form-item>
          <n-form-item :label="$t('relativePage.form.birthdayPlace')" :show-feedback="false">
            <n-input v-model:value="r.birth_place" :placeholder="$t('relativePage.form.birthdayPlace')" />
          </n-form-item>
          <n-form-item :label="$t('relativePage.form.post_name')" :show-feedback="false" class="md:col-span-3">
            <n-input v-model:value="r.post_name" :placeholder="$t('relativePage.form.post_name')" />
          </n-form-item>
        </n-form>
      </div>

      <div>
        <n-button size="small" secondary type="primary" @click="addRow">
          <template #icon>
            <n-icon><Add16Regular /></n-icon>
          </template>
          {{ $t('profilePage.personal.addRelative') }}
        </n-button>
      </div>
    </div>

    <!-- Ko'rinish: HR oynasidagi jadval bilan bir xil -->
    <div v-else-if="relatives.length" class="overflow-x-auto">
      <table class="w-full text-sm">
        <thead>
          <tr class="border-b border-surface-line">
            <th
              v-for="c in columns"
              :key="c"
              class="text-left font-semibold text-textColor0 whitespace-nowrap px-2 py-3"
            >
              {{ c }}
            </th>
          </tr>
        </thead>
        <tbody>
          <tr
            v-for="(item, idx) in relatives"
            :key="idx"
            :class="idx !== relatives.length - 1 && 'border-b border-surface-line'"
          >
            <td class="align-top text-textColor2 px-2 py-4">{{ item?.relative?.name }}</td>
            <td class="align-top font-semibold text-textColor0 px-2 py-4">{{ Utils.combineFullName(item) }}</td>
            <td class="align-top text-textColor2 whitespace-nowrap px-2 py-4">
              {{ item?.birthday ? Utils.timeOnlyDate(item.birthday) : '' }}
            </td>
            <td class="align-top text-textColor2 px-2 py-4">{{ item?.birth_place }}</td>
            <td class="align-top text-textColor2 px-2 py-4">{{ item?.post_name }}</td>
          </tr>
        </tbody>
      </table>
    </div>
    <h4 v-else class="text-center text-secondary">{{ $t('content.no-data') }}</h4>

    <template v-if="editing" #footer>
      <n-button size="small" @click="editing = false">{{ $t('content.cancel') }}</n-button>
      <n-button size="small" type="primary" :disabled="!canSave" @click="save">{{ $t('content.save') }}</n-button>
    </template>
  </SectionHeader>
</template>
