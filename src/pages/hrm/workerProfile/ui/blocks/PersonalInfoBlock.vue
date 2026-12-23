<script setup>
  import { ErrorCircle16Filled } from '@vicons/fluent'
  import { useWorkerProfileStore, useComponentStore } from '@/store/modules/index.js'
  import Utils from '@/utils/Utils.js'
  import icons from '@/assets/icons'
  import { UIDayPicker, UIProfileButton, UIFigBlock, UIFigField } from '@/components/index.js'
  import i18n from '@/i18n/index.js'
  import { continuousWarning } from '@/utils/careerStaj.js'

  /** Figma "Shaxsiy ma'lumotlar" bloki (node 2586:200189) */
  const store = useWorkerProfileStore()
  const componentStore = useComponentStore()
  const editing = ref(false)
  const { t } = i18n.global

  const nameOf = (list, id) => list?.find((v) => v.id === id)?.name ?? null

  const onCountry = () => componentStore.countryList.length < 2 && componentStore._countries()
  const onRegion = () => componentStore.regionList.length < 3 && componentStore._regions()
  const onDistrict = () => store.districts.length < 2 && store._district()
  const onCurrentDistrict = () => store.currentDistricts.length < 2 && store._currentDistrict()

  const changeDistrict = () => {
    store.payload.city_id = null
    store.districts = []
    store._district()
  }

  const changeCurrentDistrict = () => {
    store.payload.current_city_id = null
    store.currentDistricts = []
  }

  // Tanlangan sanadan bugungacha «X yil Y oy» — ko'rishda ham, tahrirlashda ham jonli.
  const railwayExperience = computed(() => {
    const e = Utils.experienceSince(store.payload.experience_date)
    return e ? t('workerProfile.personal.experienceValue', { year: e.year, month: e.month }) : null
  })

  // Uzluksiz staj sanasi mehnat faoliyatidagi davrlarga solishtiriladi — sana o'zgarishi bilan qayta hisoblanadi.
  const careers = ref([])
  watch(
    () => store.data?.uuid,
    (uuid) => {
      careers.value = []
      if (!uuid) return
      $ApiService.olCareerService._unified({ params: { uuid } }).then((res) => {
        if (store.data?.uuid === uuid) careers.value = res.data.data ?? []
      })
    },
    { immediate: true }
  )
  const experienceAdvice = computed(() => continuousWarning(careers.value, store.payload.experience_date))

  const isFutureDate = (ts) => ts > Date.now()

  const onCancel = () => {
    editing.value = false
    store._index()
  }

  const onSave = () => {
    store.savePersonalInfo()
    editing.value = false
  }
</script>

<template>
  <UIFigBlock :title="$t('workerProfile.personal.infoTitle')" :icon="icons.figUserAlt">
    <div class="flex flex-col gap-5 w-full">
      <div class="profile-grid">
        <UIFigField
          :label="$t('createWorkerPage.form.lastName')"
          :value="store.payload.last_name"
          :editing="editing"
        >
          <n-input v-model:value="store.payload.last_name" class="w-full" />
        </UIFigField>

        <UIFigField
          :label="$t('createWorkerPage.form.firstName')"
          :value="store.payload.first_name"
          :editing="editing"
        >
          <n-input v-model:value="store.payload.first_name" class="w-full" />
        </UIFigField>

        <UIFigField
          :label="$t('createWorkerPage.form.middleName')"
          :value="store.payload.middle_name"
          :editing="editing"
        >
          <n-input v-model:value="store.payload.middle_name" class="w-full" />
        </UIFigField>

        <UIFigField
          :label="$t('createWorkerPage.form.birthday')"
          :value="Utils.timeOnlyDate(store.payload.birthday)"
          :editing="editing"
        >
          <UIDayPicker
            v-model:value="store.payload.birthday"
            mode="day"
            class="w-full"
          />
        </UIFigField>

        <UIFigField
          :label="$t('createWorkerPage.form.nationality_id')"
          :value="nameOf(componentStore.nationalityList, store.payload.nationality_id)"
          :editing="editing"
        >
          <n-select
            v-model:value="store.payload.nationality_id"
            filterable
            :options="componentStore.nationalityList"
            label-field="name"
            value-field="id"
            :loading="componentStore.nationalityLoading"
          />
        </UIFigField>

        <UIFigField
          :label="$t('createWorkerPage.form.sex')"
          :value="nameOf(componentStore.genderList, store.payload.sex)"
          :editing="editing"
        >
          <n-select
            v-model:value="store.payload.sex"
            filterable
            :options="componentStore.genderList"
            label-field="name"
            value-field="id"
          />
        </UIFigField>

        <UIFigField
          :label="$t('createWorkerPage.form.marital_status')"
          :value="nameOf(componentStore.maritalList, store.payload.marital_status)"
          :editing="editing"
        >
          <n-select
            v-model:value="store.payload.marital_status"
            filterable
            :options="componentStore.maritalList"
            label-field="name"
            value-field="id"
            :loading="componentStore.enumLoading"
          />
        </UIFigField>

        <UIFigField
          :label="$t('createWorkerPage.form.pin')"
          :value="store.payload.pin || Utils.formatPin(store.pinMasked)"
          :editing="editing"
        >
          <!-- Joriy JSHSHIR maskali — bo'sh qoldirilsa o'zgarmaydi. -->
          <n-input
            v-model:value="store.payload.pin"
            class="w-full"
            v-mask="`####-####-####-##`"
            :placeholder="Utils.formatPin(store.pinMasked) || undefined"
          />
        </UIFigField>

        <!-- Maketda yo'q, lekin mavjud maydonlar — tahrirlash imkoni yo'qolmasligi uchun saqlab qolindi -->
        <UIFigField
          :label="$t('createWorkerPage.form.experience_date')"
          :value="Utils.timeOnlyDate(store.payload.experience_date)"
          :editing="editing"
        >
          <template #value>
            <span class="flex items-center justify-between gap-2">
              <span class="flex items-center gap-1.5">
                {{ Utils.timeOnlyDate(store.payload.experience_date) || '—' }}
                <n-tooltip v-if="experienceAdvice" trigger="hover" :style="{ maxWidth: '320px' }">
                  <template #trigger>
                    <button type="button" class="flex cursor-help text-warning" :aria-label="experienceAdvice">
                      <n-icon size="16"><ErrorCircle16Filled /></n-icon>
                    </button>
                  </template>
                  {{ experienceAdvice }}
                </n-tooltip>
              </span>
              <span v-if="railwayExperience" class="text-xs text-textColor2 whitespace-nowrap">
                {{ railwayExperience }}
              </span>
            </span>
          </template>
          <div class="flex w-full min-w-0 flex-col gap-1">
            <UIDayPicker
              v-model:value="store.payload.experience_date"
              mode="day"
              class="w-full"
              :is-date-disabled="isFutureDate"
            />
            <span v-if="railwayExperience" class="pl-1 text-xs text-textColor2">
              {{ railwayExperience }}
            </span>
            <span v-if="experienceAdvice" class="flex items-start gap-1 pl-1 text-xs text-textColor2">
              <n-icon size="14" class="mt-px shrink-0 text-warning"><ErrorCircle16Filled /></n-icon>
              {{ experienceAdvice }}
            </span>
          </div>
        </UIFigField>

        <!-- Tabel raqami yo'q bo'lsa — bo'sh qoladi (umumiy "—" o'rniga). -->
        <UIFigField
          :label="$t('createWorkerPage.form.table_number')"
          :value="store.payload.table_number ?? ''"
          :editing="editing"
        >
          <n-input
            v-model:value="store.payload.table_number"
            class="w-full"
            clearable
            :placeholder="$t('createWorkerPage.form.table_number')"
            :allow-input="Utils.onlyAllowNumber"
          />
        </UIFigField>
      </div>

      <div class="profile-separator"></div>

      <div class="flex flex-col gap-4">
        <span class="profile-group-title">{{ $t('createWorkerPage.form.birthPlace') }}</span>
        <div class="profile-grid">
          <UIFigField
            :label="$t('createWorkerPage.form.country')"
            :value="nameOf(componentStore.countryList, store.payload.country_id)"
            :editing="editing"
          >
            <n-select
              v-model:value="store.payload.country_id"
              filterable
              :options="componentStore.countryList"
              label-field="name"
              value-field="id"
              :loading="componentStore.countryLoading"
              @focus="onCountry"
            />
          </UIFigField>

          <UIFigField
            :label="$t('createWorkerPage.form.region')"
            :value="nameOf(componentStore.regionList, store.payload.region_id)"
            :editing="editing"
          >
            <n-select
              v-model:value="store.payload.region_id"
              filterable
              :options="componentStore.regionList"
              label-field="name"
              value-field="id"
              :loading="componentStore.regionLoading"
              @focus="onRegion"
              @update:value="changeDistrict"
            />
          </UIFigField>

          <UIFigField
            :label="$t('createWorkerPage.form.city')"
            :value="nameOf(store.districts, store.payload.city_id)"
            :editing="editing"
          >
            <n-select
              v-model:value="store.payload.city_id"
              filterable
              :options="store.districts"
              label-field="name"
              value-field="id"
              :loading="store.districtLoading"
              @focus="onDistrict"
            />
          </UIFigField>
        </div>
      </div>

      <div class="profile-separator"></div>

      <div class="flex flex-col gap-4">
        <span class="profile-group-title">{{ $t('createWorkerPage.form.livingPlace') }}</span>
        <div class="profile-grid">
          <UIFigField
            :label="$t('createWorkerPage.form.currentRegion')"
            :value="nameOf(componentStore.regionList, store.payload.current_region_id)"
            :editing="editing"
          >
            <n-select
              v-model:value="store.payload.current_region_id"
              filterable
              :options="componentStore.regionList"
              label-field="name"
              value-field="id"
              :loading="componentStore.regionLoading"
              @focus="onRegion"
              @update:value="changeCurrentDistrict"
            />
          </UIFigField>

          <UIFigField
            :label="$t('createWorkerPage.form.currentCity')"
            :value="nameOf(store.currentDistricts, store.payload.current_city_id)"
            :editing="editing"
          >
            <n-select
              v-model:value="store.payload.current_city_id"
              filterable
              :options="store.currentDistricts"
              label-field="name"
              value-field="id"
              :loading="store.currentDistrictLoading"
              @focus="onCurrentDistrict"
            />
          </UIFigField>

          <UIFigField
            :label="$t('createWorkerPage.form.address')"
            :value="store.payload.address"
            :editing="editing"
          >
            <n-input v-model:value="store.payload.address" class="w-full" />
          </UIFigField>
        </div>
      </div>
    </div>

    <template #actions>
      <template v-if="editing">
        <UIProfileButton variant="danger" @click="onCancel">
          {{ $t('content.cancel') }}
        </UIProfileButton>
        <UIProfileButton :loading="store.loading" @click="onSave">
          {{ $t('content.save') }}
        </UIProfileButton>
      </template>
      <UIProfileButton v-else @click="editing = true">{{ $t('content.edit') }}</UIProfileButton>
    </template>
  </UIFigBlock>
</template>

<style lang="scss" scoped>
  // Maketda maydonlar 3 ustunli to'r, oraliq 12px
  .profile-grid {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 12px;
    width: 100%;
  }

  .profile-separator {
    width: 100%;
    height: 1px;
    border-radius: 9999px;
    background: var(--fig-br-disable);
  }

  .profile-group-title {
    font-size: 16px;
    font-weight: 600;
    line-height: 20px;
    color: var(--fig-text-primary);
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
