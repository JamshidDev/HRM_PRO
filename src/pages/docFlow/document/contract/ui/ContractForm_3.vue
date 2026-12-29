<script setup>
  import { useDocumentDateLimit } from '@/composables/useDocumentDateLimit.js'
  import { useContractFormStore } from '../contractFormStore.js'
  import { useComponentStore } from '@/store/modules/index.js'
  import { NAvatar } from 'naive-ui'
  import Utils from '@/utils/Utils.js'
  import { filterPerson } from '@/utils/personFilter.js'
  import UIHelper from '@/utils/UIHelper.js'
  import { UIDayPicker, UIFigField, UISegmentTabs, UISignerList } from '@/components/index.js'
  import { viewersLast } from '@/utils/signerRoute.js'
  import i18n from '@/i18n/index.js'

  const { t } = i18n.global

  // Hujjat sanasi: yaratishda sozlamadagi oyna, tahrirda o'zgarmaydi.
  const { isCommandDateDisabled } = useDocumentDateLimit('contracts')
  const store = useContractFormStore()
  const isFuture = (ts) => ts > Date.now()
  const componentStore = useComponentStore()
  // Buyruq bilan ochilgan lavozim o'zgartirilsa — buyruq yaratish majburiy.
  const switchLocked = computed(() => Boolean(store.editId) || store.positionChanged())
  const confirmationList = ref([])
  const ACCOUNTANT_KIND = 'accountant'

  const showVacationDay = computed(() => {
    return ![2].includes(store.payload.type)
  })

  const onChange = (v) => {
    // Tur o'zgarganda oldingi tur-maxsus maydonlarni tozalaymiz (eski qiymat qolmasin).
    store.payload.competition_decision_date = null
    store.payload.competition_decision_number = null
    store.payload.work_day = null
    store.payload.week_days = null
    store.payload.start_time = null
    store.payload.end_time = null
    if (v === 6) {
      store.payload.temporary_worker_id = null
      const id = store.payload.organization_id[0].id
      store._vacationWorkers(id)
    }
  }

  const renderLabel = (option) => {
    return [
      h(
        'div',
        {
          class: 'flex gap-2 my-1 items-center px-2'
        },
        [
          h(NAvatar, {
            class: 'flex-shrink-0',
            src: option.photo || Utils.noAvailableImage,
            'fallback-src': Utils.noAvailableImage
          }),
          h('div', { class: 'flex flex-col' }, [
            h(
              'div',
              { class: 'text-xs font-medium text-fig-text-secondary leading-[1.2]' },
              Utils.shortFio(option.last_name, option.first_name, option.middle_name)
            ),
            h('div', { class: 'text-xs text-primary leading-[1.2]' }, [
              option.position,
              option.kind === ACCOUNTANT_KIND ? ` · ${option.kindName}` : null
            ])
          ])
        ]
      )
    ]
  }
  const renderValue = ({ option }) => {
    return [
      h(
        'div',
        {
          class: 'flex gap-2 my-1 items-center'
        },
        Utils.combineFullName(option) || option?.label || ''
      )
    ]
  }
  // Ro'yxatda sudralganda yoki o'chirilganda — tartib payload'ga ham yoziladi.
  const onSignersUpdate = (items) => {
    store.sortableConfirmations = items
    store.payload.confirmations = items.map((v) => v.id)
  }

  // Yuborish tartibi: bir vaqtda yoki navbat bilan (`oneByOne`).
  const signMode = computed({
    get: () => (store.oneByOne ? 'sequential' : 'parallel'),
    set: (v) => (store.oneByOne = v === 'sequential')
  })
  const modeTabs = computed(() => [
    { id: 'parallel', name: t('documentPage.command.form.route.parallel') },
    { id: 'sequential', name: t('documentPage.command.form.route.sequential') }
  ])
  const onChangeConfirmation = () => {
    fillSortableConfirmations()
    syncConfirmationEv()
  }
  const syncConfirmationEv = () => {
    confirmationList.value = componentStore.confirmationList.filter(
      (v) => v.id !== store.payload.director_id
    )
    onRemoveEv(store.payload.director_id)
    ensureAccountant()
  }

  // Shablon talab qilsa buxgalter marshrutda bo'lishi shart — kelishuvchi yoki tanishuvchi (buyruqdagidek).
  const accountantRequired = ref(false)
  const accountantMissing = computed(() => {
    if (!accountantRequired.value || !store.payload.command_status) return false
    const ids = componentStore.confirmationList
      .filter((v) => v.kind === ACCOUNTANT_KIND)
      .map((v) => v.id)
    return !store.sortableConfirmations.some((v) => ids.includes(v.id))
  })
  const accountantRule = {
    trigger: 'change',
    validator: () =>
      !accountantMissing.value || new Error(t('documentPage.command.form.accountantRequired'))
  }
  // Yangi buyruqda korxona buxgalteri tanishuvchi bo'lib oldindan qo'shiladi.
  const ensureAccountant = () => {
    if (store.editId || !accountantMissing.value) return
    const acc = confirmationList.value.find((v) => v.kind === ACCOUNTANT_KIND)
    if (!acc || store.payload.confirmations.includes(acc.id)) return
    store.payload.confirmations = [...store.payload.confirmations, acc.id]
    fillSortableConfirmations('view')
  }
  watch(
    () => [store.payload.command_type, store.payload.command_status],
    async ([type, status]) => {
      accountantRequired.value = false
      if (!type || !status) return
      const res = await $ApiService.commandService
        ._accountantRequired({ params: { command_type: type } })
        .catch(() => null)
      if (store.payload.command_type !== type) return
      accountantRequired.value = Boolean(res?.data?.data?.required)
      ensureAccountant()
    },
    { immediate: true }
  )

  // Avval tanlanganlar o'z o'rnida qoladi, yangilari oxiriga qo'shiladi.
  const fillSortableConfirmations = (role = 'sign') => {
    const selected = store.payload.confirmations
    const kept = store.sortableConfirmations.filter((v) => selected.includes(v.id))
    const keptIds = kept.map((v) => v.id)
    const added = confirmationList.value
      .filter((v) => selected.includes(v.id) && !keptIds.includes(v.id))
      .map((v) => ({
        id: v.id,
        role,
        data: {
          firstName: v.first_name,
          lastName: v.last_name,
          middleName: v.middle_name,
          photo: v.photo,
          position: v?.position || ''
        }
      }))
    store.sortableConfirmations = viewersLast([...kept, ...added])
  }
  const onRemoveEv = (id) => {
    store.sortableConfirmations = store.sortableConfirmations.filter((v) => v.id !== id)
    store.payload.confirmations = store.payload.confirmations.filter((v) => v !== id)
  }

  onMounted(() => {
    syncConfirmationEv()
  })
  // Ro'yxat forma ochilgandan keyin yuklansa ham tanlovda chiqadi.
  watch(
    () => componentStore.confirmationList,
    () => syncConfirmationEv()
  )
</script>

<template>
  <div v-if="showVacationDay" class="flex flex-col gap-6 w-full">
    <section class="form-section">
      <!-- Buyruq yaratish tugmasi bo'lim sarlavhasining o'ng chetida -->
      <div class="form-section__head">
        <span class="form-section__title">{{ $t('contractPage.step.stepThree') }}</span>
        <!-- Tahrirda buyruq bilan rasmiylashtirish holati o'zgarmaydi. -->
        <div
          class="command-switch"
          @click="!switchLocked && (store.payload.command_status = !store.payload.command_status)"
        >
          <n-switch
            v-model:value="store.payload.command_status"
            :disabled="switchLocked"
            size="small"
            @click.stop
          />
          <span>{{ $t('documentPage.form.command_status') }}</span>
        </div>
      </div>

      <div v-if="store.payload.command_status" class="fig-grid">
        <UIFigField
          editing
          class="fig-grid__wide"
          :label="$t('documentPage.form.command_type')"
          path="command_type"
        >
          <n-select
            :disabled="!Boolean(store.payload.type)"
            v-model:value="store.payload.command_type"
            filterable
            :options="componentStore.commandTypeList"
            label-field="name"
            value-field="id"
            :loading="componentStore.commandTypeLoading"
            @update:value="onChange"
            clearable
          />
        </UIFigField>

        <UIFigField
          editing
          :label="$t('documentPage.command.form.command_number')"
          path="command_number"
        >
          <n-input class="w-full" type="text" v-model:value="store.payload.command_number" />
        </UIFigField>

        <UIFigField
          editing
          :label="$t('documentPage.command.form.command_date')"
          path="command_date"
        >
          <UIDayPicker
            class="w-full"
            v-model:value="store.payload.command_date"
            mode="day"
            :is-date-disabled="store.staffEdit ? isFuture : isCommandDateDisabled"
            :disabled="Boolean(store.editId)"
          />
        </UIFigField>

        <UIFigField
          v-if="store.payload.command_type === 6"
          editing
          class="fig-grid__wide"
          :label="$t('applicationPage.form.temporarily_absent')"
          path="temporary_worker_id"
        >
          <n-select
            v-model:value="store.payload.temporary_worker_id"
            :options="store.vacationWorkers"
            :loading="store.vacationLoading"
            :render-label="UIHelper.selectRender.label"
            :render-tag="UIHelper.selectRender.value"
            value-field="id"
            label-field="id"
          />
        </UIFigField>

        <!-- Tanlov asosida (4) — komissiya qarori sanasi + raqami -->
        <template v-if="store.payload.command_type === 4">
          <UIFigField
            editing
            :label="$t('documentPage.command.form.competition_decision_date')"
            path="competition_decision_date"
          >
            <UIDayPicker
              class="w-full"
              v-model:value="store.payload.competition_decision_date"
              mode="day"
            />
          </UIFigField>

          <UIFigField
            editing
            :label="$t('documentPage.command.form.competition_decision_number')"
            path="competition_decision_number"
          >
            <n-input
              class="w-full"
              v-model:value="store.payload.competition_decision_number"
              placeholder="13-TK"
            />
          </UIFigField>
        </template>

        <!-- To'liqsiz ish kuni (9) / haftasi (10) — kun rejimi + ish vaqti -->
        <template v-if="store.payload.command_type === 9 || store.payload.command_type === 10">
          <UIFigField
            v-if="store.payload.command_type === 9"
            editing
            :label="$t('documentPage.command.form.work_day_mode')"
            path="work_day"
          >
            <n-input
              class="w-full"
              v-model:value="store.payload.work_day"
              placeholder="5 kunlik ish kuni"
            />
          </UIFigField>
          <UIFigField
            v-else
            editing
            :label="$t('documentPage.command.form.week_days')"
            path="week_days"
          >
            <n-input
              class="w-full"
              v-model:value="store.payload.week_days"
              placeholder="Dushanba–Payshanba"
            />
          </UIFigField>

          <UIFigField editing :label="$t('documentPage.command.form.start_time')" path="start_time">
            <n-time-picker
              class="w-full"
              v-model:formatted-value="store.payload.start_time"
              format="HH:mm"
              value-format="HH:mm"
            />
          </UIFigField>

          <UIFigField editing :label="$t('documentPage.command.form.end_time')" path="end_time">
            <n-time-picker
              class="w-full"
              v-model:formatted-value="store.payload.end_time"
              format="HH:mm"
              value-format="HH:mm"
            />
          </UIFigField>
        </template>
      </div>
    </section>

    <section v-if="store.payload.command_status" class="form-section">
      <span class="form-section__title">{{ $t('documentPage.command.form.confirm') }}</span>
      <div class="fig-grid">
        <UIFigField
          editing
          class="fig-grid__full"
          :label="$t('documentPage.command.form.confirm')"
          path="accountant"
          :rule="accountantRule"
        >
          <n-select
            value-field="id"
            multiple
            v-model:value="store.payload.confirmations"
            :options="confirmationList"
            filterable
            :filter="filterPerson"
            :loading="componentStore.confirmationLoading"
            :render-label="renderLabel"
            :render-tag="renderValue"
            :max-tag-count="1"
            @update:value="onChangeConfirmation"
          />
        </UIFigField>
      </div>

      <!-- Buyruqlardagi (CommandSigners.vue) ko'rinish: yuborish tartibi almashtirgichi
           izohi bilan, ro'yxat — umumiy UISignerList (kelishuvchi / tanishuvchi). -->
      <div v-if="store.sortableConfirmations?.length" class="flex flex-col gap-2 w-full">
        <div class="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 px-1">
          <div class="text-xs text-textColor3 min-w-0 flex-1 basis-[260px] leading-snug">
            {{
              $t(
                store.oneByOne
                  ? 'documentPage.command.form.route.sequentialHint'
                  : 'documentPage.command.form.route.parallelHint'
              )
            }}
          </div>
          <UISegmentTabs v-model="signMode" :tabs="modeTabs" class="shrink-0" />
        </div>

        <UISignerList
          :items="store.sortableConfirmations"
          :sequential="store.oneByOne"
          @update:items="onSignersUpdate"
        />
      </div>
    </section>
  </div>
</template>

<style lang="scss" scoped>
  .command-switch {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    cursor: pointer;
    font-size: 12px;
    font-weight: 600;
    line-height: 16px;
    color: var(--fig-text-brand);
  }
</style>
