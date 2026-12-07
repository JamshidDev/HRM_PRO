<script setup>
  import { UIPageFilter, UISelect } from '@/components/index.js'
  import { useAccountStore, useComponentStore, useDevicesStore } from '@/store/modules/index.js'
  import { ArrowCircleDown12Regular, ArrowSync24Filled } from '@vicons/fluent'
  import i18n from '@/i18n/index.js'

  const t = i18n.global.t

  const store = useDevicesStore()
  const componentStore = useComponentStore()
  const accStore = useAccountStore()

  const onSearch = () => {
    store.params.page = 1
    store._index()
  }

  const onAdd = () => {
    store.isAdmin = true
    store.visibleType = true
    store.visible = true
  }

  const resetFilter = () => {
    store.params.search = null
    store.params.page = 1
    store.params.organizations = []
    store.params.status = null
    store.params.org_status = null
    store.params.attached = null
    store._index()
  }

  // `computed` bo'lishi SHART: ilgari bu setup paytida bir marta hisoblanardi va
  // ruxsatlar keyinroq kelsa (yoki rol almashtirilsa) eskirib qolardi.
  // To'liq boshqaruv: Admin yoki global doirali rol (qurilma yozish ruxsati bilan).
  const isAdmin = computed(
    () =>
      accStore.checkPermission(accStore.pn.admin) ||
      (accStore.scopeGlobal && accStore.checkPermission(accStore.pn.turnstileDevicesWrite))
  )

  const filterEvent = () => {
    store.params.page = 1
    store._index()
  }

  const onChangeStructure = (v) => {
    store.params.organizations = v
    filterEvent()
  }

  const onRefreshDevice = () => {
    if (!accStore.checkAction(accStore.pn.turnstileDevicesSync)) return
    store._refreshDevice()
  }

  const beforeShow = () => {
    if (componentStore.structureList.length === 0) {
      componentStore._structures()
    }
  }

  const statusOption = [
    {
      name: t('content.online'),
      id: 'on'
    },
    {
      name: t('content.offline'),
      id: 'off'
    }
  ]

  const attachOption = [
    {
      name: t('content.attached'),
      id: 'yes'
    },
    {
      name: t('content.noAttached'),
      id: 'no'
    }
  ]

  const orgOption = [
    {
      name: t('devices.attachedOrg'),
      id: 'yes'
    },
    {
      name: t('devices.noAttachedOrg'),
      id: 'no'
    }
  ]

  const filterCount = computed(
    () =>
      Number(Boolean(store.params.organizations.length)) +
      Number(Boolean(store.params.organizations.length)) +
      Number(Boolean(store.params.status)) +
      Number(Boolean(store.params.attached)) +
      Number(Boolean(store.params.org_status))
  )
</script>

<template>
  <UIPageFilter
    :add-permission="accStore.pn.turnstileDevicesWrite"
    v-model:search="store.params.search"
    @onSearch="onSearch"
    :search-loading="store.loading"
    @onClear="resetFilter"
    :show-add-button="isAdmin"
    :filter-count="filterCount"
    @onAdd="onAdd"
    @show="beforeShow"
  >
    <template #filterContent>
      <label class="mt-3 text-xs text-gray-500 mb-1 font-medium">{{
        $t('actionLog.table.structure')
      }}</label>
      <UISelect
        :options="componentStore.structureList"
        :model-v="store.params.organizations"
        @defaultValue="(v) => (store.params.organizations = v)"
        @updateModel="onChangeStructure"
        :checked-val="store.structureCheck2"
        @updateCheck="(v) => (store.structureCheck2 = v)"
        :loading="componentStore.structureLoading"
        v-model:search="componentStore.structureParams.search"
        @onSearch="componentStore._structures"
        @onSubmit="filterEvent"
      />
      <label class="mt-3 text-xs text-gray-500 mb-1 font-medium">{{
        $t('content.online') + '/' + $t('content.offline')
      }}</label>
      <n-select
        clearable
        filterable
        v-model:value="store.params.status"
        :options="statusOption"
        label-field="name"
        value-field="id"
        @update:value="filterEvent"
      />

      <template v-if="isAdmin">
        <label class="mt-3 text-xs text-gray-500 mb-1 font-medium">{{
          $t('content.status')
        }}</label>
        <n-select
          clearable
          filterable
          v-model:value="store.params.attached"
          :options="attachOption"
          label-field="name"
          value-field="id"
          @update:value="filterEvent"
        />
        <label class="mt-3 text-xs text-gray-500 mb-1 font-medium">{{
          $t('devices.orgStatus')
        }}</label>
        <n-select
          clearable
          filterable
          v-model:value="store.params.org_status"
          :options="orgOption"
          label-field="name"
          value-field="id"
          @update:value="filterEvent"
        />
      </template>
    </template>

    <template #filterAction>
      <!-- Mobilda tugmalar sonini oldindan bilmaymiz (har biri alohida ruxsatga
           bog'langan), shu bois qat'iy grid emas — o'raladigan flex:
           `basis: calc(50% - 4px)` bilan qatorga ikkitasi sig'adi, `grow` esa
           qatorda yolg'iz qolgan tugmani butun kenglikka cho'zadi. Ya'ni 1, 2, 3
           yoki 4 tugmada ham chetlar tekis chiqadi. `md` dan yuqorida avvalgi
           `justify-end` li qator (tabiiy kengliklar) qaytadi.
           `col-span-*` klasslari olib tashlandi: ota element (`.ui-filter-bar__actions`)
           grid emas, flex — ular hech qachon ishlamagan. -->
      <div class="flex flex-wrap justify-end gap-2 w-full md:w-auto md:flex-nowrap">
        <n-button
          v-if="accStore.checkPermission(accStore.pn.turnstileDevicesStatExport)"
          class="grow basis-[calc(50%-4px)] md:grow-0 md:basis-auto"
          @click="store._downloadReport()"
          :loading="store.downloading"
        >
          {{ $t('content.downloadReport') }}
          <template #icon>
            <ArrowCircleDown12Regular />
          </template>
        </n-button>
        <n-button
          v-if="accStore.checkPermission(accStore.pn.turnstileDevicesExport)"
          class="grow basis-[calc(50%-4px)] md:grow-0 md:basis-auto"
          @click="store._downloadDevices()"
          :loading="store.downloading"
        >
          {{ $t('content.download') }}
          <template #icon>
            <ArrowCircleDown12Regular />
          </template>
        </n-button>
        <n-button
          v-if="accStore.checkPermission(accStore.pn.turnstileDevicesWrite)"
          class="h-[32px]! grow basis-[calc(50%-4px)] md:grow-0 md:basis-auto"
          type="primary"
          @click="onRefreshDevice"
          :loading="store.loading"
        >
          {{ $t('content.refresh') }}
          <template #icon>
            <ArrowSync24Filled />
          </template>
        </n-button>
      </div>
    </template>
  </UIPageFilter>
</template>
