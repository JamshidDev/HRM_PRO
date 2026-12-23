<script setup>
  import { useDocumentDateLimit } from '@/composables/useDocumentDateLimit.js'
  import { useContractFormStore } from '../contractFormStore.js'
  import Utils from '@/utils/Utils.js'
  import { filterPerson } from '@/utils/personFilter.js'
  import { UIDayPicker, UIAutoComplete, UIUser, UISelect, UIFigField } from '@/components/index.js'
  import { useComponentStore, useContractStore } from '@/store/modules/index.js'
  import { useRouter } from 'vue-router'
  import { NAvatar } from 'naive-ui'
  import UIHelper from '@/utils/UIHelper.js'
  import { AppPaths } from '@/utils/index.js'

  // Hujjat sanasi: yaratishda sozlamadagi oyna, tahrirda o'zgarmaydi.
  const { isDateDisabled } = useDocumentDateLimit('contracts')
  const store = useContractFormStore()
  const componentStore = useComponentStore()
  const contractStore = useContractStore()
  const router = useRouter()

  // JSHSHIR bo'yicha xodim topilmadi → shartnoma oynasi yopiladi va yangi xodim
  // (kandidat) yaratish sahifasi ochiladi; u yerda saqlangach «Davom etish» shartnoma
  // sehrgarini shu xodim bilan ochadi (Asosiy xodimlardagi oqim bilan bir xil).
  const onCreateWorker = () => {
    contractStore.visible = false
    router.push({ name: `${AppPaths.Worker.substring(1)}-${AppPaths.Create.substring(1)}` })
  }

  // Ro'yxat qatori `UIHelper.avatarRender` bilan bir xil qolipda: px-2 chetlar,
  // 1.2 qator balandligi. Ranglar mavzu tokenlaridan — `text-gray-*` dark rejimda
  // fonga singib ketardi. Shu qolip 3-qadamdagi tasdiqlovchilar bilan ham bir xil.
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
            h('div', { class: 'text-xs text-primary leading-[1.2]' }, option.position)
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

  const showVacationDay = computed(() => {
    return ![2].includes(store.payload.type)
  })

  // Profil kartasidan tahrir: shtatdagi xodim turlari, korxona rahbarlari va lavozim qulfi.
  const typeOptions = computed(() => {
    const ids = store.staffEdit?.type_ids
    return ids
      ? componentStore.contractTypeList.filter((v) => ids.includes(v.id))
      : componentStore.contractTypeList
  })
  const directorOptions = computed(
    () => store.staffEdit?.directors ?? componentStore.confirmationList
  )
  // Buyruq bilan ochilgan lavozim faqat yangi buyruq bilan birga o'zgaradi.
  const positionLocked = computed(
    () => store.staffEdit?.position_editable === false && !store.payload.command_status
  )
  const isFuture = (ts) => ts > Date.now()

  const fetchConfirmation = () => {
    if (componentStore.confirmationList.length > 0) return
    componentStore._confirmations()
  }

  const onChangeType = () => {
    if (store.payload.type === 2) {
      store.payload.command_status = false
      store.payload.vacation_main_day = 0
      store.payload.additional_vacation_day = 0
      // FXSH bitta qadam — tashkilot shu qadamda so'raladi, ro'yxatni yuklaymiz.
      if (componentStore.structureList.length === 0) componentStore._structures()
    }
  }

  // FXSH tashkilot tanlanganda — faqat organization_id (FXSH'da bo'lim/shtat yo'q).
  const onChangeStructure = (v) => {
    store.payload.organization_id = v
  }

  // Buyruq turlari ro'yxati. Forma ochilganda (yangi, «Orqaga» bilan qaytish yoki tahrir)
  // tanlangan/tiklangan buyruq turi saqlanadi; faqat shartnoma turi o'zgarganda tozalanadi.
  // Tahrirda tiklangan qiymat `editCommandType` da keladi. Ro'yxatda bitta tur bo'lsa — o'zi tanlanadi.
  const loadCommandTypes = (reset) => {
    if (!store.payload.type) return
    store.payload.command_type = store.editCommandType ?? (reset ? null : store.payload.command_type)
    store.editCommandType = null
    const data = {
      status: Utils.documentModels.contract,
      type: store.payload.type
    }
    componentStore._commandTypes(data, (id) => {
      if (!store.payload.command_type) store.payload.command_type = id
    })
  }
  watch(
    () => store.payload.type,
    () => loadCommandTypes(true)
  )

  // Lavozim va buyruq sanasi shartnoma sanasiga faqat u O'ZGARGANDA tenglashadi —
  // tiklangan yoki qo'lda o'zgartirilgan sanalar ochilishda ustidan yozilmaydi.
  watch(
    () => store.payload.contract_date,
    (v) => {
      if (store.staffEdit) return
      store.payload.position_date = v
      store.payload.command_date = v
    }
  )

  onMounted(() => {
    fetchConfirmation()
    loadCommandTypes(false)
  })
</script>

<template>
  <div class="flex flex-col gap-6 w-full">
    <!-- Xodim bloki boshqa bo'limlar kabi to'liq kenglikdagi ramkada; qidiruv
         maydoni esa 600px gacha va ramka o'rtasida — keng ekranda cho'zilib ketmasin. -->
    <!-- Bo'lim sarlavhasi yo'q — maydonning o'z «Xodim» yorlig'i yetarli (ikki marta yozilmasin). -->
    <section class="form-section">
      <div class="mx-auto w-full max-w-[600px]">
        <!-- Karta: `UIUser` ning ichki matn bloki `calc(100% - 50px)` kenglikda,
             ya'ni u qatorni to'liq egallaydi va `justify-center` unga ta'sir
             qilmaydi — shu bois markazlash kartaning o'ziga (`mx-auto`) beriladi. -->
        <div v-if="componentStore.isSelectedWorker" class="worker-card">
          <UIUser :data="componentStore.worker" :short="false" />
        </div>
        <UIAutoComplete
          v-else
          v-model:pin="store.payload.pin"
          allow-create
          @create="onCreateWorker"
        />
      </div>
    </section>

    <section class="form-section">
      <span class="form-section__title">{{ $t('contractPage.step.stepOne') }}</span>
      <div class="fig-grid">
        <UIFigField editing :label="$t('documentPage.form.contractNumber')" path="number">
          <n-input class="w-full" type="text" v-model:value="store.payload.number" />
        </UIFigField>

        <UIFigField
          editing
          class="fig-grid__wide"
          :label="$t('documentPage.form.type')"
          path="type"
        >
          <n-select
            v-model:value="store.payload.type"
            :disabled="Boolean(store.editId)"
            filterable
            :options="typeOptions"
            label-field="name"
            value-field="id"
            :loading="componentStore.enumLoading"
            @update:value="onChangeType"
          />
        </UIFigField>

        <UIFigField editing :label="$t('documentPage.form.contractDate')" path="contract_date">
          <UIDayPicker
            class="w-full"
            v-model:value="store.payload.contract_date"
            mode="day"
            :is-date-disabled="store.staffEdit ? isFuture : isDateDisabled"
            :disabled="Boolean(store.editId)"
          />
        </UIFigField>

        <UIFigField
          v-if="store.payload.type !== 1"
          editing
          :label="$t('documentPage.form.contract_to_date')"
          path="contract_to_date"
        >
          <UIDayPicker
            class="w-full"
            v-model:value="store.payload.contract_to_date"
            mode="day"
          />
        </UIFigField>

        <UIFigField editing :label="$t('documentPage.form.position_date')" path="position_date">
          <UIDayPicker
            class="w-full"
            v-model:value="store.payload.position_date"
            mode="day"
            :disabled="positionLocked"
          />
        </UIFigField>

        <!-- FXSH (turi 2): tashkilot shu blok ichida, "Ishga chiqish sanasi"dan
             keyin (2-qadamdan ko'chirilgan). Boshqa turlarda ko'rinmaydi. -->
        <UIFigField
          v-if="store.payload.type === 2"
          editing
          class="fig-grid__wide"
          :label="$t('documentPage.form.organization')"
          path="organization_id"
        >
          <UISelect
            :multiple="false"
            :auto-select="true"
            :checked-val="store.structureCheck"
            :loading="componentStore.structureLoading"
            :options="componentStore.structureList"
            :model-v="store.payload.organization_id"
            @updateModel="onChangeStructure"
            @updateCheck="(v) => (store.structureCheck = v)"
            @onSearch="componentStore._structures"
            v-model:search="componentStore.structureParams.search"
          />
        </UIFigField>

        <template v-if="showVacationDay">
          <UIFigField
            editing
            :label="$t('documentPage.form.vacation_main_day')"
            path="vacation_main_day"
          >
            <n-input
              :disabled="positionLocked"
              class="w-full"
              type="text"
              v-model:value="store.payload.vacation_main_day"
              :allow-input="Utils.onlyAllowNumber"
            />
          </UIFigField>

          <UIFigField
            editing
            :label="$t('documentPage.form.additional_vacation_day')"
            path="additional_vacation_day"
          >
            <n-input
              :disabled="positionLocked"
              class="w-full"
              type="text"
              v-model:value="store.payload.additional_vacation_day"
              :allow-input="Utils.onlyAllowNumber"
            />
          </UIFigField>
        </template>

        <!-- Sinov muddati + ish jadvali — mehnat shartnomasiga xos; FXSH (turi 2)
             uchun so'ralmaydi (fuqarolik-huquqiy shartnomada ular yo'q). -->
        <template v-if="store.payload.type !== 2">
          <UIFigField editing :label="$t('documentPage.form.probation')" path="probation">
            <n-select
              v-model:value="store.payload.probation"
              :disabled="positionLocked"
              filterable
              :options="componentStore.probationList"
              label-field="name"
              value-field="id"
              :loading="componentStore.enumLoading"
              clearable
            />
          </UIFigField>

          <UIFigField editing :label="$t('documentPage.form.schedule_id')" path="schedule_id">
            <n-select
              v-model:value="store.payload.schedule_id"
              filterable
              :options="componentStore.scheduleList"
              value-field="id"
              :loading="componentStore.scheduleLoading"
              :render-label="UIHelper.scheduleRender.label"
              :render-tag="UIHelper.scheduleRender.value"
              clearable
            />
          </UIFigField>
        </template>
      </div>
    </section>

    <section class="form-section">
      <span class="form-section__title">{{ $t('documentPage.form.director') }}</span>
      <div class="fig-grid">
        <UIFigField editing class="fig-grid__full" path="director_id">
          <!-- `placement="top-start"`: bu qadamdagi OXIRGI maydon — modalning
               pastki chetiga yaqin turadi va ro'yxat pastga ochilganda ekran
               tagida qirqilib qolardi. Tepada joy har doim yetarli (joy bo'lmasa
               naive o'zi pastga qaytaradi). -->
          <n-select
            v-model:value="store.payload.director_id"
            placement="top-start"
            :options="directorOptions"
            filterable
            :filter="filterPerson"
            :loading="componentStore.confirmationLoading"
            :render-label="renderLabel"
            :render-tag="renderValue"
            label-field="last_name"
            value-field="id"
          />
        </UIFigField>
      </div>
    </section>
  </div>
</template>

<style lang="scss" scoped>
  // Xodim kartasi oq fondan biroz ajralib tursin — modal sarlavhasi bilan bir xil tus
  .worker-card {
    display: flex;
    align-items: center;
    width: 100%;
    max-width: 420px;
    margin: 0 auto;
    padding: 10px 16px;
    border: 1px solid var(--fig-br-disable);
    border-radius: 12px;
    background: color-mix(in srgb, var(--surface-ground) 45%, var(--surface-section));
  }

  .worker-card :deep(.ui__user-component) {
    width: 100%;
  }
</style>
