<script setup>
  import {
    useComponentStore,
    useWorkerStore,
    useExportStore,
    useAccountStore,
    useLanguageCertificateStore
  } from '@/store/modules/index.js'
  import { UINSelect, UIPageFilter, UISelect, UIToggleTag, UIDepartmentSelect } from '@/components/index.js'
  import { useAppBreakpoints } from '@/composables/index.js'
  import {
    Broom16Regular,
    Checkmark12Filled,
    Options16Regular,
    History20Regular
  } from '@vicons/fluent'
  import i18n from '@/i18n/index.js'
  import { NTag } from 'naive-ui'
  import { refDebounced } from '@vueuse/core'
  import Utils from '@/utils/Utils.js'
  import { AppPaths, appPermissions, useDebounce } from '@/utils/index.js'
  import contractIcon from '@/assets/icons/contract.svg?url'
  import ReportMorphButton from './ReportMorphButton.vue'
  import { onBeforeRouteLeave, useRouter } from 'vue-router'

  const store = useWorkerStore()
  const accStore = useAccountStore()
  const exportStore = useExportStore()
  const componentStore = useComponentStore()
  const certificateStore = useLanguageCertificateStore()

  // Popover kengligi uchun: tor ekranda panel viewport'dan chiqmasin.
  const { isDesktop, isMobile } = useAppBreakpoints()

  const debounceIndexEv = useDebounce(store._indexIfChanged, 1000)
  onBeforeUnmount(() => debounceIndexEv.cancel())
  // Matn yozilayotganda filtr so'rovi kutib turadi: qidiruv tugagach ikkalasi bitta so'rovda ketadi.
  watch(
    () => store.params.search,
    () => debounceIndexEv.cancel()
  )

  // Ketma-ket korxona belgilanganda bo'linmalar daraxti har bosishda emas, oxirida bir marta so'raladi.
  const departmentOrgs = refDebounced(
    computed(() => [...store.params.organizations]),
    600
  )

  const fetchPosition = useDebounce(store._getFilterPositions)
  const onSearchPositionEv = (v) => {
    store.filterPosParams.search = v
    store._getFilterPositions()
  }

  // [↺ Tarix] — barcha xodimlar bo'yicha o'zgarishlar tarixi. Bitta xodimniki
  // kartochkadagi tugmadan ochiladi (`trigger_id` bilan). Ruxsat tekshirilmaydi:
  // tarix sahifasi ochiq, xodim sahifasining o'zi `hr-workers-read` bilan gate.
  const router = useRouter()
  const onHistory = () => {
    router.push({ path: AppPaths.Audit, query: { trigger_name: 'hr.workers' } })
  }

  // «Shartnoma tuzish» oqimi POST /hr/contracts bilan tugaydi — backend shu yerda
  // `hr-contracts-write` talab qiladi, shuning uchun tugma ham shu slug bilan.
  const onAdd = () => {
    if (!accStore.checkAction(accStore.pn.hrContractsWrite)) return
    componentStore.checkUserVisible = true
  }

  const onSearch = () => {
    if (!accStore.checkAction(accStore.pn.hrWorkersRead)) return

    store.params.page = 1
    debounceIndexEv.cancel()
    store._indexIfChanged()
  }

  const filterEvent = () => {
    componentStore.depParams.page = 1
    store.params.page = 1
    debounceIndexEv()
  }

  const onChangeStructure = (v) => {
    store.params.organizations = v
    store.params.departments = []
    store.params.positions = []

    store.filterPositionList = []

    filterEvent()

    if (v.length === 0) return

    store.filterPosParams.page = 1
    fetchPosition()
  }

  const ageMode = ref('range')
  const ageFrom = ref(store.params.age_start ?? null)
  const ageTo = ref(store.params.age_end ?? null)
  const exactAge = ref(null)

  const blockDecimalKey = (e) => {
    if (['.', ',', 'e', 'E', '+', '-'].includes(e.key)) {
      e.preventDefault()
    }
  }

  const onChangeAgeRange = Utils.useDebounce(() => {
    store.params.age_start = ageFrom.value ?? undefined
    store.params.age_end = ageTo.value ?? undefined
    filterEvent()
  }, 500)

  const onChangeExactAge = Utils.useDebounce(() => {
    store.params.age_start = exactAge.value ?? undefined
    store.params.age_end = exactAge.value ?? undefined
    filterEvent()
  }, 500)

  const onChangeAgeMode = (v) => {
    if (v === 'exact') {
      store.params.age_start = exactAge.value ?? undefined
      store.params.age_end = exactAge.value ?? undefined
    } else {
      store.params.age_start = ageFrom.value ?? undefined
      store.params.age_end = ageTo.value ?? undefined
    }
    filterEvent()
  }

  const GROUPS = [
    { key: 'work', label: 'workerPage.filter.groups.work' },
    { key: 'personal', label: 'workerPage.filter.groups.personal' },
    { key: 'address', label: 'workerPage.filter.groups.address' },
    { key: 'education', label: 'createWorkerPage.form.education' },
    { key: 'commands', label: 'workerPage.filter.groups.commands' }
  ]
  const activeGroup = ref('work')
  // Pastdagi guruh tanlansa maydonlar yuqoriga, tepadagisi tanlansa pastga siljiydi.
  const isForward = ref(true)
  const selectGroup = (key) => {
    const index = (k) => GROUPS.findIndex((g) => g.key === k)
    if (key === activeGroup.value) return
    isForward.value = index(key) > index(activeGroup.value)
    activeGroup.value = key
  }

  // Slayd paytida scrollbar ko'rinib qolmasin.
  const isSliding = ref(false)

  // Tanlangan guruh foni — bitta «pill», faol tugma joyi va o'lchamiga siljiydi.
  const navRef = ref(null)
  const pillStyle = ref(null)
  watch(
    [navRef, activeGroup],
    ([nav], _old, onCleanup) => {
      const button = nav?.querySelector('.is-active')
      if (!button) {
        pillStyle.value = null
        return
      }
      const place = () => {
        if (!button.offsetWidth) return
        pillStyle.value = {
          width: `${button.offsetWidth}px`,
          height: `${button.offsetHeight}px`,
          transform: `translate(${button.offsetLeft}px, ${button.offsetTop}px)`
        }
      }
      place()
      const observer = new ResizeObserver(place)
      observer.observe(button)
      onCleanup(() => observer.disconnect())
    },
    { flush: 'post' }
  )

  const AWARD_TYPES = [
    'order',
    'medal',
    'badge',
    'title',
    'railway',
    'certificate',
    'gratitude',
    'money',
    'gift',
    'other'
  ]
  const DISCIPLINARY_TYPES = ['reprimand', 'fine', 'other']
  const awardOptions = computed(() =>
    AWARD_TYPES.map((v) => ({ value: v, label: i18n.global.t(`workerPage.filter.awardTypes.${v}`) }))
  )
  // Jazo 1 yil amal qiladi — amaldagi va muddati tugaganlari alohida tanlanadi.
  const disciplinaryOptions = computed(() =>
    ['active', 'expired'].map((status) => ({
      type: 'group',
      key: status,
      label: i18n.global.t(`workerPage.filter.disciplinaryStatus.${status}`),
      children: DISCIPLINARY_TYPES.map((v) => ({
        value: `${status}-${v}`,
        label: i18n.global.t(`workerPage.filter.disciplinaryTypes.${v}`)
      }))
    }))
  )
  // Tegda holat ham ko'rinsin: «Hayfsan · Amaldagi jazolar».
  const renderDisciplinaryTag = ({ option, handleClose }) => {
    const [status] = option.value.split('-')
    return h(
      NTag,
      { closable: true, size: 'small', bordered: false, onClose: handleClose, onMousedown: (e) => e.preventDefault() },
      () => `${option.label} · ${i18n.global.t(`workerPage.filter.disciplinaryStatus.${status}`)}`
    )
  }

  // Tanlangan filtrlar soni guruhlar bo'yicha: guruh yonida va «Filterlar» tugmasida ko'rinadi.
  const groupCounts = computed(() => {
    const p = store.params
    const count = (...values) => values.filter(Boolean).length
    return {
      work: count(
        p.organizations.length,
        p.departments.length,
        p.positions.length,
        p.position_type,
        p.contract_type,
        p.multiple_position
      ),
      personal: count(
        p.age_start || p.age_end,
        p.birthday,
        p.sex !== null,
        p.marital_status,
        p.nationalities.length,
        p.pension_age
      ),
      address: count(p.country_id, p.region_id, p.city_id, p.current_region_id, p.current_city_id),
      education: count(
        p.educations.length,
        p.academic_degrees.length,
        p.academic_titles.length,
        p.language_certificates.length,
        p.cefr_levels.length,
        p.company_funded_education
      ),
      commands: count(p.awards.length, p.disciplinaries.length)
    }
  })

  const filterCount = computed(() => Object.values(groupCounts.value).reduce((a, b) => a + b, 0))

  // Belgilash filtrlari (pill'lar) — qiymatni almashtirib, darhol filtrlaydi.
  const toggleFlag = (key) => {
    store.params[key] = !store.params[key]
    filterEvent()
  }

  const clearFilter = () => {
    store.params.organizations = []
    store.params.departments = []
    store.params.positions = []
    store.params.birthday = null
    store.params.contract_type = null
    store.params.position_type = null
    store.params.sex = null
    store.params.nationalities = []
    store.params.educations = []
    store.params.academic_degrees = []
    store.params.academic_titles = []
    store.params.language_certificates = []
    store.params.cefr_levels = []
    store.params.awards = []
    store.params.disciplinaries = []
    store.params.country_id = null
    store.params.region_id = null
    store.params.city_id = null
    store.params.current_region_id = null
    store.params.current_city_id = null
    store.params.marital_status = null
    store.params.age_start = undefined
    store.params.age_end = undefined
    ageMode.value = 'range'
    ageFrom.value = null
    ageTo.value = null
    exactAge.value = null
    store.params.last_name = null
    store.params.first_name = null
    store.params.middle_name = null
    store.params.multiple_position = false
    store.params.pension_age = false
    store.params.company_funded_education = false

    filterEvent()
  }

  const onChangeDepartment = () => {
    componentStore.filterPositionParams.departments = store.params.departments.toString()
    store.params.positions = []
    store.filterPositionList = []
    fetchPosition()
    filterEvent()
  }

  const onShow = (isOpen) => {
    if (!isOpen) return
    if (componentStore.structureList.length === 0) {
      componentStore._structures()
    }

    certificateStore._enums()
    if (componentStore.contractTypeList.length === 0) {
      componentStore._enums()
    }
    if (componentStore.positionCategory.length === 0) {
      componentStore._enumsAdmin()
    }
    if (componentStore.nationalityList.length === 0) {
      componentStore._nationality()
    }
    if (componentStore.countryList.length === 0) {
      componentStore._countries()
    }

    if (componentStore.regionList.length === 0) {
      componentStore._regions()
    }
  }

  const changeCountry = () => {
    filterEvent()
  }

  const onChangeRegion = () => {
    store.params.city_id = null
    store.districtList = []
    store.changeRegion(store.params.region_id)
    filterEvent()
  }

  const onChangeCurrentRegion = () => {
    store.params.current_city_id = null
    store.currentDistrictList = []
    store.changeCurrentRegion(store.params.current_region_id)
    filterEvent()
  }

  const onExport = () => {
    exportStore.visible = true
  }

  const openReportPanel = () => {
    exportStore.resetResumePayload()
    exportStore.isExportingResume = true
  }

  const closeReportPanel = () => {
    exportStore.isExportingResume = false
    exportStore.resetResumePayload()
  }

  onBeforeRouteLeave((to, from, next) => {
    closeReportPanel()
    next()
  })

  // `checkAction` Toast chiqaradi — computed ichida u har render'da otilardi;
  // sof `checkPermission` bilan almashtirildi (xulq bir xil, ogohlantirishsiz).
  const canExport = computed(() => accStore.checkPermission(appPermissions.hrExport))
  const canCreateContract = computed(() =>
    accStore.checkPermission(appPermissions.hrContractsWrite)
  )

  // Nechta xodim yuklanishini ko'rsatadi (tanlangan soni EMAS):
  //  · qator(lar) belgilangan bo'lsa — o'shalar soni,
  //  · hech narsa belgilanmasa (yoki "barchasini tanlash") — FILTRLANGAN ro'yxat
  //    to'liq yuklanadi, demak jadval totali.
  // Ilgari bu 0 bo'lib qolar va "Ma'lumotni yuklash" tugmasi o'chib turardi —
  // filtrlab yuklash uchun avval majburan "barchasini tanlash" kerak edi.
  const selectedCount = computed(
    () => exportStore.resumePayload.worker_ids.length || store.totalItems
  )

  const defaultEv = (v) => {
    store.params.organizations = v
    fetchPosition()
  }

</script>

<template>
  <UIPageFilter
    :search-loading="store.loading"
    :filter-count="filterCount"
    v-model:search="store.params.search"
    @onSearch="onSearch"
    @onClear="clearFilter"
    @show="onShow"
    :show-add-button="false"
    filter-placement="bottom-end"
    :popover-style="{
      width: isDesktop ? '640px' : 'min(640px, calc(100vw - 24px))',
      maxWidth: 'calc(100vw - 24px)',
      padding: '0',
      borderRadius: '16px'
    }"
  >
    <template #filterAction>
      <div class="worker-action-group flex flex-wrap items-center gap-3 w-full md:w-auto">
        <n-button v-if="canCreateContract" type="primary" @click="onAdd">
          <template #icon>
            <img class="worker-action-icon" :src="contractIcon" alt="" />
          </template>
          {{ $t('workerPage.filter.contract') }}
        </n-button>

        <!-- «Hisobot olish» → belgilash rejimida yashil «Yuklash | ×» (bitta quti o'zgaradi). -->
        <ReportMorphButton
          v-if="canExport"
          :active="exportStore.isExportingResume"
          :count="selectedCount"
          :disabled="store.loading"
          @open="openReportPanel"
          @export="onExport"
          @close="closeReportPanel"
        />
      </div>
    </template>

    <!-- «Tarix» — boshqa sahifalardagi kabi panelning eng o'ngida. -->
    <template #filterEnd>
      <n-button
        v-if="!isMobile"
        class="ui-history-btn"
        :title="$t('audit.historyBtn')"
        :aria-label="$t('audit.historyBtn')"
        secondary
        @click="onHistory"
      >
        <template #icon>
          <n-icon><History20Regular /></n-icon>
        </template>
      </n-button>
    </template>

    <template #filterHeader>
      <div class="worker-filter-head">
        <n-icon size="16"><Options16Regular /></n-icon>
        <span class="worker-filter-head__title">{{ $t('content.filterSetting') }}</span>
        <button
          type="button"
          class="worker-filter-clear"
          :disabled="!filterCount"
          @click="clearFilter"
        >
          <n-icon size="14"><Broom16Regular /></n-icon>
          {{ $t('content.clear') }}
        </button>
      </div>
    </template>

    <template #filterContent>
      <div class="worker-filter-panel">
        <div ref="navRef" class="worker-filter-nav" role="tablist">
          <span
            v-if="pillStyle"
            class="worker-filter-nav__pill"
            :style="pillStyle"
            aria-hidden="true"
          />
          <button
            v-for="g in GROUPS"
            :key="g.key"
            type="button"
            role="tab"
            class="worker-filter-nav__item"
            :class="activeGroup === g.key && 'is-active'"
            :aria-selected="activeGroup === g.key"
            @click="selectGroup(g.key)"
          >
            <span class="truncate">{{ $t(g.label) }}</span>
            <span v-if="groupCounts[g.key]" class="worker-filter-nav__count">{{ groupCounts[g.key] }}</span>
          </button>
        </div>

        <!-- v-show: guruh almashganda yuklangan ro'yxatlar va qidiruv yo'qolmaydi -->
        <div class="worker-filter-body" :class="{ 'is-sliding': isSliding }">
          <Transition
            :name="isForward ? 'worker-filter-up' : 'worker-filter-down'"
            @before-enter="isSliding = true"
            @after-enter="isSliding = false"
          >
            <div v-show="activeGroup === 'work'" class="worker-filter-fields">
              <div class="worker-filter-wide">
                <label>{{ $t('workerPage.filter.organization') }}</label>
                <UISelect
                  multiple
                  clearable
                  :options="componentStore.structureList"
                  :model-v="store.params.organizations"
                  @defaultValue="defaultEv"
                  @updateModel="onChangeStructure"
                  :checked-val="store.structureCheck"
                  @updateCheck="(v) => (store.structureCheck = v)"
                  :loading="componentStore.structureLoading"
                  v-model:search="componentStore.structureParams.search"
                  @onSearch="componentStore._structures"
                  @onSubmit="filterEvent"
                />
              </div>
              <div class="worker-filter-wide">
                <label>{{ $t('workerPage.filter.department') }}</label>
                <UIDepartmentSelect
                  v-model="store.params.departments"
                  :organization="departmentOrgs"
                  multiple
                  own
                  @update:model-value="onChangeDepartment"
                />
              </div>
              <div class="worker-filter-wide">
                <label>{{ $t('workerPage.filter.position') }}</label>
                <UINSelect
                  multiple
                  clearable
                  :disabled="store.params.organizations.length === 0"
                  :loading="store.filterPositionLoading"
                  :options="store.filterPositionList"
                  :total-count="store.filterPositionTotal"
                  :query="store.filterPosParams.search"
                  v-model:value="store.params.positions"
                  @update:value="filterEvent"
                  @onSearch="onSearchPositionEv"
                />
              </div>
              <div class="worker-filter-wide">
                <label>{{ $t('workerPage.filter.contract_type') }}</label>
                <n-select
                  v-model:value="store.params.contract_type"
                  filterable
                  clearable
                  :options="componentStore.contractTypeList"
                  label-field="name"
                  value-field="id"
                  :loading="componentStore.enumLoading"
                  :consistent-menu-width="false"
                  :menu-props="{ class: 'worker-contract-type-menu worker-filter-menu' }"
                  @update:value="filterEvent"
                />
              </div>
              <div>
                <label>{{ $t('workerPage.filter.position_type') }}</label>
                <n-select
                  :consistent-menu-width="false"
                  :menu-props="{ class: 'worker-filter-menu' }"
                  v-model:value="store.params.position_type"
                  filterable
                  clearable
                  :options="componentStore.positionCategory"
                  label-field="name"
                  value-field="id"
                  :loading="componentStore.enumAdminLoading"
                  @update:value="filterEvent"
                />
              </div>
              <div>
                <label>{{ $t('workerPage.filter.countBy') }}</label>
                <n-select
                  :menu-props="{ class: 'worker-filter-menu' }"
                  v-model:value="store.params.count_by"
                  :options="[
                    { value: 'position', label: $t('workerPage.filter.countByPosition') },
                    { value: 'worker', label: $t('workerPage.filter.countByWorker') }
                  ]"
                  @update:value="filterEvent"
                />
              </div>
              <UIToggleTag
                :checked="store.params.multiple_position"
                @toggle="toggleFlag('multiple_position')"
              >
                <span class="worker-flag-box" aria-hidden="true">
                  <n-icon v-if="store.params.multiple_position" size="12"><Checkmark12Filled /></n-icon>
                </span>
                {{ $t('workerPage.filter.multiple_position') }}
              </UIToggleTag>
            </div>
          </Transition>
          <Transition
            :name="isForward ? 'worker-filter-up' : 'worker-filter-down'"
            @before-enter="isSliding = true"
            @after-enter="isSliding = false"
          >
            <div v-show="activeGroup === 'personal'" class="worker-filter-fields">
              <div class="worker-filter-wide">
                <label>{{ $t('workerPage.filter.age') }}</label>
                <div class="worker-filter-age">
                  <n-radio-group
                    v-model:value="ageMode"
                    @update:value="onChangeAgeMode"
                    class="age-mode-group"
                  >
                    <n-radio-button value="range">{{ $t('content.ageRange') }}</n-radio-button>
                    <n-radio-button value="exact">{{ $t('content.ageExact') }}</n-radio-button>
                  </n-radio-group>
                  <n-input-number
                    v-if="ageMode === 'range'"
                    v-model:value="ageFrom"
                    :min="1"
                    :max="100"
                    :precision="0"
                    :show-button="false"
                    :input-props="{ onKeydown: blockDecimalKey }"
                    clearable
                    :placeholder="$t('content.ageFrom')"
                    @update:value="onChangeAgeRange"
                  />
                  <n-input-number
                    v-else
                    v-model:value="exactAge"
                    :min="1"
                    :max="100"
                    :precision="0"
                    :show-button="false"
                    :input-props="{ onKeydown: blockDecimalKey }"
                    clearable
                    :placeholder="$t('content.ageExactPlaceholder')"
                    @update:value="onChangeExactAge"
                  />
                  <n-input-number
                    v-if="ageMode === 'range'"
                    v-model:value="ageTo"
                    :min="1"
                    :max="100"
                    :precision="0"
                    :show-button="false"
                    :input-props="{ onKeydown: blockDecimalKey }"
                    clearable
                    :placeholder="$t('content.ageTo')"
                    @update:value="onChangeAgeRange"
                  />
                </div>
              </div>
              <div>
                <label>{{ $t('workerPage.filter.birthday') }}</label>
                <n-select
                  :menu-props="{ class: 'worker-filter-menu' }"
                  v-model:value="store.params.birthday"
                  filterable
                  clearable
                  :options="Utils.monthList"
                  label-field="name"
                  value-field="id"
                  @update:value="filterEvent"
                />
              </div>
              <div>
                <label>{{ $t('workerPage.filter.sex') }}</label>
                <n-select
                  :menu-props="{ class: 'worker-filter-menu' }"
                  v-model:value="store.params.sex"
                  filterable
                  clearable
                  :options="componentStore.genderList"
                  label-field="name"
                  value-field="id"
                  @update:value="filterEvent"
                />
              </div>
              <div class="worker-filter-wide">
                <label>{{ $t('createWorkerPage.form.marital_status') }}</label>
                <n-select
                  :menu-props="{ class: 'worker-filter-menu' }"
                  v-model:value="store.params.marital_status"
                  filterable
                  clearable
                  :options="componentStore.maritalList"
                  label-field="name"
                  value-field="id"
                  :loading="componentStore.enumLoading"
                  @update:value="filterEvent"
                />
              </div>
              <div class="worker-filter-wide">
                <label>{{ $t('createWorkerPage.form.nationality_id') }}</label>
                <n-select
                  :menu-props="{ class: 'worker-filter-menu' }"
                  v-model:value="store.params.nationalities"
                  multiple
                  filterable
                  clearable
                  :options="componentStore.nationalityList"
                  label-field="name"
                  value-field="id"
                  @update:value="filterEvent"
                  :loading="componentStore.nationalityLoading"
                />
              </div>
              <UIToggleTag
                :checked="store.params.pension_age"
                @toggle="toggleFlag('pension_age')"
              >
                <span class="worker-flag-box" aria-hidden="true">
                  <n-icon v-if="store.params.pension_age" size="12"><Checkmark12Filled /></n-icon>
                </span>
                {{ $t('workerPage.filter.pension_age') }}
              </UIToggleTag>
            </div>
          </Transition>
          <Transition
            :name="isForward ? 'worker-filter-up' : 'worker-filter-down'"
            @before-enter="isSliding = true"
            @after-enter="isSliding = false"
          >
            <div v-show="activeGroup === 'address'" class="worker-filter-fields">
              <div class="worker-filter-wide">
                <label>{{ $t('createWorkerPage.form.country') }}</label>
                <n-select
                  :menu-props="{ class: 'worker-filter-menu' }"
                  v-model:value="store.params.country_id"
                  filterable
                  clearable
                  :options="componentStore.countryList"
                  label-field="name"
                  value-field="id"
                  :loading="componentStore.countryLoading"
                  @update:value="changeCountry"
                />
              </div>
              <div>
                <label>{{ $t('createWorkerPage.form.region') }}</label>
                <n-select
                  :menu-props="{ class: 'worker-filter-menu' }"
                  v-model:value="store.params.region_id"
                  filterable
                  clearable
                  :options="componentStore.regionList"
                  label-field="name"
                  value-field="id"
                  :loading="componentStore.regionLoading"
                  @update:value="onChangeRegion"
                />
              </div>
              <div>
                <label>{{ $t('createWorkerPage.form.city') }}</label>
                <n-select
                  :menu-props="{ class: 'worker-filter-menu' }"
                  v-model:value="store.params.city_id"
                  :disabled="!store.params.region_id"
                  filterable
                  clearable
                  :options="store.districtList"
                  label-field="name"
                  value-field="id"
                  :loading="store.districtLoading"
                  @update:value="filterEvent"
                />
              </div>
              <div>
                <label>{{ $t('createWorkerPage.form.currentRegion') }}</label>
                <n-select
                  :menu-props="{ class: 'worker-filter-menu' }"
                  v-model:value="store.params.current_region_id"
                  filterable
                  clearable
                  :options="componentStore.regionList"
                  label-field="name"
                  value-field="id"
                  :loading="componentStore.regionLoading"
                  @update:value="onChangeCurrentRegion"
                />
              </div>
              <div>
                <label>{{ $t('createWorkerPage.form.currentCity') }}</label>
                <n-select
                  :menu-props="{ class: 'worker-filter-menu' }"
                  v-model:value="store.params.current_city_id"
                  :disabled="!store.params.current_region_id"
                  filterable
                  clearable
                  :options="store.currentDistrictList"
                  label-field="name"
                  value-field="id"
                  :loading="store.currentDistrictLoading"
                  @update:value="filterEvent"
                />
              </div>
            </div>
          </Transition>
          <Transition
            :name="isForward ? 'worker-filter-up' : 'worker-filter-down'"
            @before-enter="isSliding = true"
            @after-enter="isSliding = false"
          >
            <div v-show="activeGroup === 'education'" class="worker-filter-fields">
              <div class="worker-filter-wide">
                <label>{{ $t('createWorkerPage.form.education') }}</label>
                <n-select
                  :menu-props="{ class: 'worker-filter-menu' }"
                  v-model:value="store.params.educations"
                  multiple
                  filterable
                  clearable
                  :options="componentStore.educationList"
                  label-field="name"
                  value-field="id"
                  @update:value="filterEvent"
                  :loading="componentStore.enumLoading"
                />
              </div>
              <div class="worker-filter-wide">
                <label>{{ $t('createWorkerPage.form.academicDegree') }}</label>
                <n-select
                  :menu-props="{ class: 'worker-filter-menu' }"
                  v-model:value="store.params.academic_degrees"
                  multiple
                  filterable
                  clearable
                  :options="componentStore.academicDegreeList"
                  label-field="name"
                  value-field="id"
                  :loading="componentStore.enumLoading"
                  @update:value="filterEvent"
                />
              </div>
              <div class="worker-filter-wide">
                <label>{{ $t('createWorkerPage.form.academicTitle') }}</label>
                <n-select
                  :menu-props="{ class: 'worker-filter-menu' }"
                  v-model:value="store.params.academic_titles"
                  multiple
                  filterable
                  clearable
                  :options="componentStore.academicTitleList"
                  label-field="name"
                  value-field="id"
                  :loading="componentStore.enumLoading"
                  @update:value="filterEvent"
                />
              </div>
              <div class="worker-filter-wide worker-filter-cert">
                <div>
                  <label>{{ $t('workerPage.filter.languageCertificate') }}</label>
                  <n-select
                    :consistent-menu-width="false"
                    :menu-props="{ class: 'worker-filter-menu' }"
                    v-model:value="store.params.language_certificates"
                    multiple
                    filterable
                    clearable
                    max-tag-count="responsive"
                    :options="certificateStore.typeList"
                    label-field="name"
                    value-field="id"
                    :loading="certificateStore.typeLoading"
                    @update:value="filterEvent"
                  />
                </div>
                <div>
                  <label>{{ $t('workerPage.filter.cefrLevel') }}</label>
                  <n-select
                    :menu-props="{ class: 'worker-filter-menu' }"
                    v-model:value="store.params.cefr_levels"
                    multiple
                    filterable
                    clearable
                    max-tag-count="responsive"
                    :options="certificateStore.cefrList"
                    label-field="name"
                    value-field="name"
                    :loading="certificateStore.typeLoading"
                    @update:value="filterEvent"
                  />
                </div>
              </div>
              <UIToggleTag
                :checked="store.params.company_funded_education"
                @toggle="toggleFlag('company_funded_education')"
              >
                <span class="worker-flag-box" aria-hidden="true">
                  <n-icon v-if="store.params.company_funded_education" size="12"><Checkmark12Filled /></n-icon>
                </span>
                {{ $t('workerProfile.fundedEducation.filter') }}
              </UIToggleTag>
            </div>
          </Transition>
          <Transition
            :name="isForward ? 'worker-filter-up' : 'worker-filter-down'"
            @before-enter="isSliding = true"
            @after-enter="isSliding = false"
          >
            <div v-show="activeGroup === 'commands'" class="worker-filter-fields">
              <div class="worker-filter-wide">
                <label>{{ $t('workerPage.filter.awards') }}</label>
                <n-select
                  :menu-props="{ class: 'worker-filter-menu' }"
                  v-model:value="store.params.awards"
                  multiple
                  filterable
                  clearable
                  :options="awardOptions"
                  @update:value="filterEvent"
                />
              </div>
              <div class="worker-filter-wide">
                <label>{{ $t('workerPage.filter.disciplinaries') }}</label>
                <n-select
                  :menu-props="{ class: 'worker-filter-menu' }"
                  v-model:value="store.params.disciplinaries"
                  multiple
                  filterable
                  clearable
                  :options="disciplinaryOptions"
                  :render-tag="renderDisciplinaryTag"
                  @update:value="filterEvent"
                />
              </div>
            </div>
          </Transition>
        </div>
      </div>
    </template>
  </UIPageFilter>
</template>

<style scoped>

  .worker-action-icon {
    flex: 0 0 auto;
    width: 16px;
    height: 16px;
    filter: brightness(0) invert(1);
  }

  /* Mobil amal paneli. Ilgari `flex-wrap: nowrap` uchala tugmani 375px da ~110px ga
     qisar, natijada har bir yorliq ellipsisga aylanib o'qilmas edi. */
  @media (max-width: 767.98px) {
    /* Grid EMAS, wrap qiladigan flex: amal soni `canExport` ga qarab 1 yoki 2 bo'ladi,
       flex esa qat'iy ustunlardan farqli ravishda yolg'iz qolgan tugmani ham to'liq
       kenglikda ko'rsatadi (2 ustunli gridda yarim bo'sh qator qolib ketardi). */
    .worker-action-group {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
      width: 100%;
    }

    /* Ikkala amal BITTA qatorda. `flex-basis: auto` — teng yarmga bo'lish EMAS:
       «Hisobot olish / Yuklash 63551» «Shartnoma tuzish» dan uzunroq, teng
       bo'lishda unga joy yetmay qolardi. Endi har biri o'z kontenti bo'yicha
       o'lchanadi, ortiqcha joy esa baravar taqsimlanadi. Tugma yolg'iz qolsa
       (`canExport` yo'q) `flex-grow: 1` uni to'liq kenglikka yoyadi. */
    .worker-action-group > * {
      flex: 1 1 auto;
      min-width: 0;
    }

    /* Joy yetmasa avval «Shartnoma tuzish» qisilsin (uch barobar tez), hisobot
       amali esa to'liq o'qiladigan bo'lib qolsin. */
    .worker-action-group > :deep(.n-button) {
      flex-shrink: 3;
      /* Barmoq uchun minimal balandlik. */
      --n-height: 38px !important;
      /* Tor ekranda yorliqqa ko'proq joy qolsin (standart 0 16px). */
      --n-padding: 0 10px !important;
    }

    .worker-action-group :deep(.n-button__content) {
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
  }

  /* Umumiy panelning 24px chekkasi kerak emas: guruhlar ro'yxati chetga yopishib turadi */
  :global(.ui-filter-content.ui-filter-content:has(> .worker-filter-panel)) {
    padding: 0;
  }

  :global(.ui-filter-header-wrap:has(> .worker-filter-head)) {
    padding: 0;
  }

  .worker-filter-panel {
    display: flex;
    height: 356px;
  }

  .worker-filter-cert {
    display: grid;
    grid-template-columns: minmax(0, 1fr) 170px;
    gap: 10px;
  }

  .worker-filter-nav {
    position: relative;
    display: flex;
    flex-direction: column;
    gap: 2px;
    width: 136px;
    flex-shrink: 0;
    padding: 8px;
    border-right: 1px solid var(--surface-line);
  }

  .worker-filter-nav__pill {
    position: absolute;
    top: 0;
    left: 0;
    border-radius: 8px;
    background: color-mix(in srgb, var(--primary-color) 14%, transparent);
    pointer-events: none;
    transition:
      transform 0.34s cubic-bezier(0.32, 0.72, 0, 1),
      width 0.34s cubic-bezier(0.32, 0.72, 0, 1);
  }

  .worker-filter-nav__item {
    position: relative;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 6px;
    height: 32px;
    padding: 0 10px;
    border-radius: 8px;
    color: var(--textColor2);
    font-size: 13px;
    font-weight: 500;
    cursor: pointer;
    transition:
      background-color 0.15s ease,
      color 0.2s ease;
  }

  .worker-filter-nav__item:hover:not(.is-active) {
    background: var(--surface-ground);
  }

  .worker-filter-nav__item.is-active {
    color: var(--primary-color);
  }

  .worker-filter-nav__count {
    min-width: 16px;
    padding: 0 4px;
    border-radius: 999px;
    background: var(--primary-color);
    color: var(--white-color);
    font-size: 10px;
    line-height: 16px;
    text-align: center;
  }

  .worker-filter-body {
    position: relative;
    flex: 1;
    min-width: 0;
    overflow: hidden auto;
    padding: 10px 14px;
  }

  .worker-filter-fields {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 8px 10px;
    align-items: start;
  }

  /* Vertikal slayd: eski guruh chiqib ketadi, yangisi uning izidan kiradi. */
  .worker-filter-body.is-sliding {
    overflow: hidden;
  }

  .worker-filter-up-enter-active,
  .worker-filter-up-leave-active,
  .worker-filter-down-enter-active,
  .worker-filter-down-leave-active {
    transition:
      transform 0.34s cubic-bezier(0.32, 0.72, 0, 1),
      opacity 0.24s ease;
    pointer-events: none;
  }

  .worker-filter-up-leave-active,
  .worker-filter-down-leave-active {
    position: absolute;
    inset: 10px 14px auto;
  }

  .worker-filter-up-enter-from,
  .worker-filter-down-leave-to {
    opacity: 0;
    transform: translateY(356px);
  }

  .worker-filter-up-leave-to,
  .worker-filter-down-enter-from {
    opacity: 0;
    transform: translateY(-356px);
  }

  @media (prefers-reduced-motion: reduce) {
    .worker-filter-nav__pill,
    .worker-filter-nav__item {
      transition: none;
    }

    .worker-filter-fields {
      transition: none !important;
    }
  }

  .worker-filter-wide,
  .worker-filter-fields :deep(.ui-toggle-tag) {
    grid-column: 1 / -1;
  }

  .worker-filter-age {
    display: grid;
    grid-template-columns: 1.2fr 1fr 1fr;
    gap: 8px;
  }

  .worker-filter-panel.worker-filter-panel :deep(label:not(.n-radio-button)) {
    display: block;
    margin-bottom: 3px;
    color: var(--textColor2);
    font-size: 11px;
    font-weight: 500;
  }

  .worker-filter-panel.worker-filter-panel
    :deep(:where(.n-select, .n-input-number, .ui__structure-input, .n-base-selection, .n-input)) {
    width: 100%;
    min-height: 32px;
    --n-height: 32px !important;
    --n-font-size: 13px !important;
    --n-border-radius: 8px !important;
    border-radius: 8px !important;
  }

  /* Qidiruvsiz selectda ichki chekka ikki marta qo'shilmasin */
  .worker-filter-fields :deep(.n-base-selection-label > .n-base-selection-input) {
    padding-left: 0;
  }

  .worker-filter-fields :deep(.ui-toggle-tag) {
    justify-self: start;
    gap: 8px;
    height: 30px;
    margin-top: 2px;
    max-width: 100%;
    padding: 0 12px 0 8px;
    font-size: 12px;
    font-weight: 500;
  }

  .worker-filter-head {
    display: flex;
    align-items: center;
    gap: 8px;
    height: 40px;
    padding: 0 10px 0 14px;
    border-bottom: 1px solid var(--surface-line);
    color: var(--primary-color);
  }

  .worker-filter-head__title {
    flex: 1;
    font-size: 13px;
    font-weight: 600;
  }

  .worker-filter-clear {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    height: 24px;
    padding: 0 8px;
    border-radius: 6px;
    color: var(--danger-color);
    font-size: 12px;
    font-weight: 500;
    cursor: pointer;
    transition: background-color 0.15s ease;
  }

  .worker-filter-clear:disabled {
    opacity: 0.45;
    cursor: default;
  }

  .worker-filter-clear:hover:not(:disabled) {
    background: color-mix(in srgb, var(--danger-color) 10%, transparent);
  }

  /* Pill ichidagi kichik "checkbox": tanlanganda oq fonda belgi */
  .worker-flag-box {
    width: 16px;
    height: 16px;
    flex-shrink: 0;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    border: 1.5px solid var(--textColor3);
    border-radius: 5px;
    color: var(--primary-color);
    transition:
      background-color 0.15s ease,
      border-color 0.15s ease;
  }

  .ui-toggle-tag--on .worker-flag-box {
    border-color: var(--white-color);
    background: var(--white-color);
  }

  .age-mode-group {
    display: flex;
    box-sizing: border-box;
    width: 100%;
    height: 32px;
    overflow: hidden;
    border: 2px solid var(--surface-line);
    border-radius: 8px;
    background: #eaecf0;
  }

  .age-mode-group :deep(.n-radio-button) {
    display: flex;
    align-items: center;
    justify-content: center;
    flex: 1;
    height: 100%;
    padding: 0 6px;
    border: 0;
    background: transparent;
    color: var(--textColor2);
  }

  .age-mode-group :deep(.n-radio-button--checked) {
    border-color: transparent;
    background: #fff;
    color: #0f172a;
  }

  .age-mode-group :deep(.n-radio-button__state-border) {
    display: none;
  }

  .age-mode-group :deep(.n-radio-group__splitor) {
    display: none;
  }

  .age-mode-group :deep(.n-radio-button__label) {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 100%;
    height: 100%;
    padding: 0;
    text-align: center;
    font-size: 12px;
    font-weight: 400;
  }

  .age-mode-group :deep(.n-radio-button:not(:first-child)::before) {
    display: none;
  }

  /* Mobil: guruhlar tepada tab bo'lib turadi, maydonlar bitta ustunda */
  @media (max-width: 767.98px) {
    .worker-filter-panel {
      flex-direction: column;
      height: auto;
    }

    .worker-filter-nav {
      flex-direction: row;
      width: 100%;
      overflow-x: auto;
      border-right: 0;
      border-bottom: 1px solid var(--surface-line);
    }

    .worker-filter-nav__item {
      flex-shrink: 0;
      height: 36px;
    }

    .worker-filter-fields {
      grid-template-columns: minmax(0, 1fr);
      gap: 12px;
    }

    /* Tor ekranda uzun yorliq pill'dan chiqib ketmasin */
    .worker-filter-fields :deep(.ui-toggle-tag) {
      height: auto;
      min-height: 36px;
      white-space: normal;
      text-align: left;
      line-height: 1.3;
    }
  }

  :global([data-theme='dark'] .age-mode-group) {
    border-color: #344054;
    background: #344054;
  }

  :global([data-theme='dark'] .age-mode-group .n-radio-button) {
    color: #f2f4f7;
  }

  :global([data-theme='dark'] .age-mode-group .n-radio-button--checked) {
    background: #101828;
    color: #f2f4f7;
  }

  /* Teleport qilingan dropdown — qat'iy 320px 375px ekranda anchor inset bo'lgach
     overflow berardi. */
  :global(.worker-contract-type-menu) {
    width: auto !important;
    min-width: min(320px, calc(100vw - 24px));
  }
</style>

<!-- Tungi rejim: panel neytral kulrang, asosiy (ko'k) rangsiz. Scoped emas: panel teleport qilinadi. -->
<style lang="scss">
  :root[data-theme='dark'] {
    .ui-filter-panel-shell:has(.worker-filter-panel),
    .n-drawer:has(.worker-filter-panel) {
      --wf-line: rgb(255 255 255 / 9%);
      --wf-soft: rgb(255 255 255 / 6%);
      --wf-active: rgb(255 255 255 / 12%);
      --wf-text: #ececef;
      --wf-muted: #a6a6ae;

      .ui-filter-drawer__head {
        color: var(--wf-text);
        background: transparent;
        border-bottom: 1px solid var(--wf-line);
        border-radius: 0;
      }

      .ui-filter-header-title img {
        filter: brightness(0) invert(0.85);
      }

      .ui-filter-clear {
        --n-color: rgb(248 113 113 / 12%) !important;
        --n-color-hover: rgb(248 113 113 / 20%) !important;
        --n-color-pressed: rgb(248 113 113 / 24%) !important;
        --n-color-focus: rgb(248 113 113 / 12%) !important;
        --n-text-color: #fca5a5 !important;
        --n-text-color-hover: #fecaca !important;
        --n-text-color-pressed: #fecaca !important;
        --n-text-color-focus: #fca5a5 !important;
      }

      .ui-filter-clear__icon {
        filter: brightness(0) invert(0.8) sepia(0.35) saturate(6) hue-rotate(310deg);
      }
    }

    .worker-filter-panel {
      .worker-filter-nav {
        border-color: var(--wf-line);
      }

      .worker-filter-nav__item {
        color: var(--wf-muted);

        &:hover:not(.is-active) {
          background: var(--wf-soft);
        }

        &.is-active {
          color: var(--wf-text);
        }
      }

      .worker-filter-nav__pill {
        background: var(--wf-active);
      }

      .worker-filter-nav__count {
        background: #e4e4e7;
        color: #18181b;
      }

      label:not(.n-radio-button) {
        color: var(--wf-muted) !important;
      }

      .n-base-selection,
      .n-input {
        --n-color: var(--wf-soft) !important;
        --n-color-active: var(--wf-soft) !important;
        --n-color-focus: var(--wf-soft) !important;
        --n-color-disabled: rgb(255 255 255 / 3%) !important;
        --n-border: 1px solid var(--wf-line) !important;
        --n-border-hover: 1px solid rgb(255 255 255 / 22%) !important;
        --n-border-active: 1px solid rgb(255 255 255 / 38%) !important;
        --n-border-focus: 1px solid rgb(255 255 255 / 38%) !important;
        --n-box-shadow-active: none !important;
        --n-box-shadow-focus: none !important;
        --n-caret-color: var(--wf-text) !important;
      }

      .ui-toggle-tag {
        border-color: var(--wf-line);
        background: var(--wf-soft);
        color: var(--wf-text);
      }

      .ui-toggle-tag--on {
        border-color: rgb(255 255 255 / 30%) !important;
        background: var(--wf-active) !important;
        color: var(--wf-text) !important;
      }

      .ui-toggle-tag--on .worker-flag-box {
        border-color: #e4e4e7;
        background: #e4e4e7;
        color: #18181b;
      }

      .age-mode-group {
        border: 1px solid var(--wf-line) !important;
        background: var(--wf-soft) !important;
      }

      .age-mode-group .n-radio-button {
        color: var(--wf-muted) !important;
      }

      .age-mode-group .n-radio-button--checked {
        background: rgb(255 255 255 / 16%) !important;
        color: var(--wf-text) !important;
      }
    }

    .worker-filter-menu {
      --n-option-color-pending: rgb(255 255 255 / 8%) !important;
      --n-option-color-active: rgb(255 255 255 / 12%) !important;
      --n-option-color-active-pending: rgb(255 255 255 / 14%) !important;
      --n-option-text-color-active: #fff !important;
      --n-option-text-color-pressed: #fff !important;
      --n-option-check-color: #ececef !important;
    }

    .worker-filter-head {
      border-color: rgb(255 255 255 / 9%);
      color: #ececef;
    }

    .worker-filter-clear {
      color: #fca5a5;

      &:hover:not(:disabled) {
        background: rgb(248 113 113 / 14%);
      }
    }
  }
</style>
