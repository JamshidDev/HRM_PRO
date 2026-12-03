<script setup>
  import { UIChip, UITable } from '@/components/index.js'
  import icons from '@/assets/icons'
  import { useAccountStore, useAppStore } from '@/store/modules/index.js'
  import { confirmDialog } from '@/components/notify/alertDialog.js'
  import { SEASONAL_THEMES } from '@/utils/seasonalThemes.js'
  import UIHelper from '@/utils/UIHelper.js'
  import {
    CheckmarkCircle20Regular,
    DismissCircle20Regular,
    ErrorCircle12Filled
  } from '@vicons/fluent'
  import i18n from '@/i18n/index.js'

  const props = defineProps({
    search: { type: String, default: '' }
  })

  const { t } = i18n.global
  const appStore = useAppStore()
  const accStore = useAccountStore()

  const page = ref(1)
  const perPage = ref(15)

  // BACKEND: `seasonal-themes-write` hali yo'q (DAS-19171) — shu vaqtgacha ruxsatlarni boshqaradigan admin ham o'zgartira oladi
  const canWrite = computed(
    () =>
      accStore.checkPermission(accStore.pn.seasonalThemesWrite) ||
      accStore.checkPermission(accStore.pn.permissionsWrite)
  )

  const themeName = (key) => t(`seasonalThemesPage.themes.${key}.name`)

  const allRows = computed(() =>
    SEASONAL_THEMES.map((th) => ({
      ...th,
      id: th.key,
      name: themeName(th.key),
      description: t(`seasonalThemesPage.themes.${th.key}.description`),
      places: th.places.map((p) => t(`seasonalThemesPage.places.${p}`)).join(', '),
      on: appStore.seasonalOn(th.key)
    }))
  )

  const filteredRows = computed(() => {
    const q = props.search.trim().toLowerCase()
    return q ? allRows.value.filter((r) => r.name.toLowerCase().includes(q)) : allRows.value
  })

  const rows = computed(() =>
    filteredRows.value.slice((page.value - 1) * perPage.value, page.value * perPage.value)
  )

  watch(
    () => props.search,
    () => (page.value = 1)
  )

  const changePage = (v) => {
    page.value = v.page
    perPage.value = v.per_page
  }

  // Rejimni o'zgartirish — butun tizimga ta'sir qiladi, shuning uchun tasdiqlatamiz
  const setMode = (row, mode) => {
    confirmDialog({
      type: 'confirm',
      message: t(`seasonalThemesPage.confirm.${mode}`, { name: row.name }),
      onConfirm: () =>
        appStore._saveSeasonalTheme(row.key, mode).then(() => {
          $Toast.success(t('seasonalThemesPage.saved'))
        })
    })
  }

  const columns = computed(() => [
    { key: 'name', title: t('seasonalThemesPage.table.name'), width: 200 },
    { key: 'description', title: t('seasonalThemesPage.table.description'), minWidth: 320 },
    { key: 'places', title: t('seasonalThemesPage.table.places'), width: 240 },
    { key: 'on', title: t('seasonalThemesPage.table.status'), width: 130, align: 'center' }
  ])

  const actions = computed(() => [
    {
      label: t('seasonalThemesPage.actions.on'),
      key: 'on',
      icon: UIHelper.renderIcon(CheckmarkCircle20Regular),
      visible: (row) => !row.on,
      disabled: () => !canWrite.value,
      action: (row) => setMode(row, 'on')
    },
    {
      label: t('seasonalThemesPage.actions.off'),
      key: 'off',
      icon: UIHelper.renderIcon(DismissCircle20Regular),
      visible: (row) => row.on,
      disabled: () => !canWrite.value,
      action: (row) => setMode(row, 'off')
    }
  ])
</script>

<template>
  <UITable
    storage-key="admin-seasonal-themes-v3"
    :columns="columns"
    :actions="actions"
    :data="rows"
    :loading="appStore.seasonalLoading"
    :page="page"
    :per-page="perPage"
    :total="filteredRows.length"
    @change-page="changePage"
  >
    <!-- «Holati» — Bayramlar jadvalidagi bilan bir xil chip -->
    <template #cell-on="{ row }">
      <UIChip
        :tone="row.on ? 'success' : 'error'"
        :icon="row.on ? icons.figBadgeCheck : ErrorCircle12Filled"
      >
        {{ row.on ? $t('content.active') : $t('content.noActive') }}
      </UIChip>
    </template>
  </UITable>
</template>
