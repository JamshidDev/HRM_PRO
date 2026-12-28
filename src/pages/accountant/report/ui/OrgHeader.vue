<script setup>
  import {
    ArrowDownload20Regular,
    DocumentArrowUp20Regular,
    DocumentBulletList24Filled,
    LockClosed24Filled,
    LockOpen16Filled,
    Timer16Regular,
    Warning20Filled
  } from '@vicons/fluent'
  import { computed } from 'vue'
  import { useAccountStore, useUploadReportStore } from '@/store/modules/index.js'
  import { useServerNow } from '@/composables/useServerNow.js'
  import Utils from '@/utils/Utils.js'
  import ReportZipModal from './ReportZipModal.vue'

  // Tanlangan korxona sarlavhasi va unga tegishli amallar.
  // `orgStatus` true — yuklash ochiq (tugma "Yopish"), false — yopiq ("Ochish").
  const store = useUploadReportStore()
  const accStore = useAccountStore()

  // Joriy davr muddati (ochiq + muddat bo'lsa — «... gacha» + ortga sanash).
  // `useServerCountdown` muddati bir marta qotadi (org almashganda yangilanmaydi),
  // shuning uchun top-banner (DeadlineTimer) naqshidek `useServerNow` + reaktiv
  // hisob-kitob ishlatiladi.
  const now = useServerNow()
  const hasDeadline = computed(() => store.orgStatus && !!store.selectedOrgDeadline)
  const deadlineLabel = computed(() => Utils.timeOnlyDate(store.selectedOrgDeadline))
  const deadlineTarget = computed(() =>
    store.selectedOrgDeadline ? new Date(store.selectedOrgDeadline).getTime() : 0
  )
  const remaining = computed(() => Math.max(0, deadlineTarget.value - now.value))
  const expired = computed(() => hasDeadline.value && remaining.value <= 0)
  const countdown = computed(() => {
    const total = Math.floor(remaining.value / 1000)
    return [
      { key: 'days', value: Math.floor(total / 86400) },
      { key: 'hours', value: Math.floor((total % 86400) / 3600) },
      { key: 'minutes', value: Math.floor((total % 3600) / 60) },
      { key: 'seconds', value: total % 60 }
    ].filter((u) => u.key !== 'days' || u.value)
  })
  const pad = (n) => String(n).padStart(2, '0')

  // Ochish/yopish: yopiq bo'lsa — ochish modalini (ko'p-oylik + muddat) shu korxona
  // uchun ochamiz; ochiq bo'lsa — to'g'ridan-to'g'ri yopamiz (joriy oy).
  const onToggleStatus = () => {
    if (store.orgStatus) {
      store._uploadStatus()
    } else {
      store.openOpenPeriod(store.params.organization_id ? [store.params.organization_id] : [])
    }
  }

  const onAdd = () => {
    if (!accStore.checkAction(accStore.pn.economistUploadsWrite)) return
    store.resetForm()
    store.visibleType = true
    store.visible = true
  }
</script>

<template>
  <div
    class="flex flex-col sm:flex-row sm:items-center gap-3 p-3 mb-3 rounded-2xl bg-surface-section"
  >
    <div class="flex items-center gap-3 flex-1 min-w-0">
      <div class="shrink-0 w-10 h-10 rounded-xl grid place-items-center bg-primary/10 text-primary">
        <n-icon size="22"><DocumentBulletList24Filled /></n-icon>
      </div>
      <div class="min-w-0">
        <div class="font-semibold leading-tight line-clamp-2">{{ store.selectedOrgName }}</div>
        <div class="flex flex-wrap items-center gap-x-2 gap-y-1 mt-1">
          <span
            class="inline-flex items-center gap-1 text-xs font-medium"
            :class="store.orgStatus ? 'text-success' : 'text-warning'"
          >
            <n-icon size="12">
              <LockOpen16Filled v-if="store.orgStatus" />
              <LockClosed24Filled v-else />
            </n-icon>
            <template v-if="hasDeadline">
              {{ $t('uploadReport.ui.uploadOpenUntil', { date: deadlineLabel }) }}
            </template>
            <template v-else>
              {{ $t(store.orgStatus ? 'uploadReport.ui.uploadOpen' : 'uploadReport.ui.uploadClosed') }}
            </template>
          </span>
          <!-- Muddatgacha ortga sanash (server vaqti bo'yicha) -->
          <span
            v-if="hasDeadline && !expired"
            class="inline-flex items-center gap-1 text-[11px] font-medium text-textColor2"
          >
            <n-icon size="12" class="text-primary"><Timer16Regular /></n-icon>
            <template v-for="(u, i) in countdown" :key="u.key">
              <span v-if="i" class="text-textColor3">:</span>
              <span class="tabular-nums">{{ pad(u.value) }}{{ $t(`eimzoNotice.${u.key}`) }}</span>
            </template>
          </span>
          <span
            v-else-if="hasDeadline && expired"
            class="inline-flex items-center gap-1 text-[11px] font-medium text-warning"
          >
            <n-icon size="12"><Timer16Regular /></n-icon>
            {{ $t('uploadReport.ui.deadlinePassed') }}
          </span>
        </div>
      </div>
    </div>

    <div class="flex items-center gap-2 shrink-0">
      <!-- 1C ma'lumot sifati anomaliyalari — bo'lsagina ko'rinadi (ogohlantirish) -->
      <n-tooltip v-if="store.anomalySummary.total > 0">
        <template #trigger>
          <n-button secondary type="warning" @click="store.openAnomalies()">
            <template #icon><Warning20Filled /></template>
            {{ store.anomalySummary.total }}
          </n-button>
        </template>
        {{ $t('uploadReport.anomaly.headerHint') }}
      </n-tooltip>
      <n-button
        v-if="accStore.checkPermission(accStore.pn.economistUploadsStatus)"
        secondary
        :type="store.orgStatus ? 'error' : 'success'"
        :loading="store.structuresLoading"
        @click="onToggleStatus"
      >
        {{
          $t(store.orgStatus ? 'uploadReport.form.openFromBlock' : 'uploadReport.form.closeToBlock')
        }}
        <template #icon>
          <LockClosed24Filled v-if="store.orgStatus" />
          <LockOpen16Filled v-else />
        </template>
      </n-button>
      <n-button
        v-if="accStore.checkPermission(accStore.pn.economistUploadsRead)"
        secondary
        type="info"
        @click="store.openReportZip()"
      >
        {{ $t('uploadReport.zip.button') }}
        <template #icon>
          <ArrowDownload20Regular />
        </template>
      </n-button>
      <n-button type="success" @click="onAdd">
        {{ $t('uploadReport.form.uploadFile') }}
        <template #icon>
          <DocumentArrowUp20Regular />
        </template>
      </n-button>
    </div>

    <ReportZipModal />
  </div>
</template>
