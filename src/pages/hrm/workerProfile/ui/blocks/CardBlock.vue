<script setup>
  import { useWorkerProfileStore, useAccountStore } from '@/store/modules/index.js'
  import { UIFigBlock, UIModal } from '@/components/index.js'
  import workerCardService from '@/service/v1/hrm/workerCardService.js'
  import icons from '@/assets/icons'
  import Utils from '@/utils/Utils.js'
  import i18n from '@/i18n/index.js'

  // «Karta» — guvohnoma kartasi: berish, holati, bekor qilish (yo'qolsa) va tarix.
  const store = useWorkerProfileStore()
  const accStore = useAccountStore()

  const list = ref([])
  const loading = ref(false)
  const saving = ref(false)
  const cardNumber = ref('')
  const revokeVisible = ref(false)
  const revoke = reactive({ reason: 'lost', note: '' })
  const historyOpen = ref(false)

  const canWrite = computed(() => accStore.checkPermission(accStore.pn.hrWorkersWrite))
  const live = computed(() => list.value.find((c) => [1, 2].includes(c.status.id)) ?? null)
  const history = computed(() => list.value.filter((c) => c.status.id === 3))
  const reasons = computed(() =>
    ['lost', 'damaged', 'other'].map((v) => ({ value: v, label: i18n.global.t(`workerProfile.card.reasons.${v}`) }))
  )

  const load = async () => {
    if (!store.workerId) return
    loading.value = true
    try {
      const res = await workerCardService._index({ params: { worker_id: store.workerId } })
      list.value = res.data?.data ?? []
    } finally {
      loading.value = false
    }
  }

  // USB reader kartani o'qib, raqamni yozib Enter bosadi — shu bilan ham beriladi.
  const issue = async () => {
    const number = cardNumber.value.trim()
    if (!number || saving.value) return
    saving.value = true
    try {
      await workerCardService._create({ data: { worker_id: store.workerId, card_number: number } })
      cardNumber.value = ''
      await load()
    } finally {
      saving.value = false
    }
  }

  const openRevoke = () => {
    revoke.reason = 'lost'
    revoke.note = ''
    revokeVisible.value = true
  }

  const submitRevoke = async () => {
    if (!live.value || saving.value) return
    saving.value = true
    try {
      await workerCardService._revoke({
        id: live.value.id,
        data: { reason: revoke.reason, note: revoke.note?.trim() || undefined }
      })
      revokeVisible.value = false
      await load()
    } finally {
      saving.value = false
    }
  }

  const statusClass = (id) => ({ 1: 'is-pending', 2: 'is-active', 3: 'is-revoked' })[id]
  const fmt = (v) => (v ? `${Utils.timeOnlyDate(v)} ${Utils.timeOnlyHour(v)}` : '—')

  watch(() => store.workerId, load, { immediate: true })
</script>

<template>
  <UIFigBlock :title="$t('workerProfile.card.title')" :icon="icons.figIdCard">
    <n-spin :show="loading">
      <div class="flex flex-col gap-3">
        <div v-if="live" class="card-row">
          <div class="min-w-0 flex flex-col gap-1">
            <div class="flex items-center gap-2 flex-wrap">
              <span class="text-sm font-semibold text-fig-text-primary tabular-nums">№ {{ live.card_number }}</span>
              <span class="card-badge" :class="statusClass(live.status.id)">{{ live.status.name }}</span>
            </div>
            <div class="text-xs text-fig-text-secondary">
              <template v-if="live.card_uid">UID: <span class="tabular-nums">{{ live.card_uid }}</span> · </template>
              {{ live.status.id === 2 ? $t('workerProfile.card.writtenAt') : $t('workerProfile.card.issuedAt') }}:
              {{ fmt(live.status.id === 2 ? live.written_at : live.created_at) }}
            </div>
            <div v-if="live.status.id === 1" class="text-xs text-fig-text-secondary">
              {{ $t('workerProfile.card.pendingHint') }}
            </div>
          </div>
          <n-button v-if="canWrite" secondary type="error" size="small" @click="openRevoke">
            {{ $t('workerProfile.card.revoke') }}
          </n-button>
        </div>

        <div v-else-if="canWrite" class="flex flex-col gap-2">
          <div class="text-xs text-fig-text-secondary">{{ $t('workerProfile.card.issueHint') }}</div>
          <div class="flex gap-2">
            <n-input
              v-model:value="cardNumber"
              :placeholder="$t('workerProfile.card.numberPlaceholder')"
              :maxlength="64"
              clearable
              @keyup.enter="issue"
            />
            <n-button type="primary" :loading="saving" :disabled="!cardNumber.trim()" @click="issue">
              {{ $t('workerProfile.card.issue') }}
            </n-button>
          </div>
        </div>

        <div v-else class="text-sm text-fig-text-secondary">{{ $t('workerProfile.card.empty') }}</div>

        <div v-if="history.length">
          <button type="button" class="text-xs font-medium text-fig-text-brand" @click="historyOpen = !historyOpen">
            {{ $t('workerProfile.card.history', { n: history.length }) }}
          </button>
          <div v-if="historyOpen" class="flex flex-col gap-1.5 mt-2">
            <div v-for="c in history" :key="c.id" class="history-row">
              <div class="flex items-center gap-2 flex-wrap">
                <span class="text-xs font-semibold tabular-nums">№ {{ c.card_number }}</span>
                <span class="card-badge is-revoked">{{ c.revoke_reason?.name ?? c.status.name }}</span>
              </div>
              <div class="text-[11px] text-fig-text-secondary">
                {{ fmt(c.revoked_at) }}<template v-if="c.revoked_by"> · {{ c.revoked_by }}</template>
                <template v-if="c.revoke_note"> · {{ c.revoke_note }}</template>
              </div>
            </div>
          </div>
        </div>
      </div>
    </n-spin>

    <UIModal v-model:visible="revokeVisible" :title="$t('workerProfile.card.revokeTitle')" width="420">
      <div class="flex flex-col gap-3 px-1">
        <div class="text-sm text-fig-text-secondary">{{ $t('workerProfile.card.revokeHint') }}</div>
        <n-radio-group v-model:value="revoke.reason">
          <div class="flex flex-col gap-2">
            <n-radio v-for="r in reasons" :key="r.value" :value="r.value" :label="r.label" />
          </div>
        </n-radio-group>
        <n-input
          v-model:value="revoke.note"
          type="textarea"
          :autosize="{ minRows: 2, maxRows: 4 }"
          :maxlength="255"
          :placeholder="$t('workerProfile.card.notePlaceholder')"
        />
      </div>
      <template #footer>
        <div class="flex justify-end gap-2 px-4 pb-2">
          <n-button secondary @click="revokeVisible = false">{{ $t('content.cancel') }}</n-button>
          <n-button type="error" :loading="saving" @click="submitRevoke">{{ $t('workerProfile.card.revoke') }}</n-button>
        </div>
      </template>
    </UIModal>
  </UIFigBlock>
</template>

<style lang="scss" scoped>
  .card-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    padding: 12px 16px;
    border: 1px solid var(--fig-br-disable);
    border-radius: 16px;
    background: var(--fig-bg-secondary);
  }

  .history-row {
    padding: 8px 12px;
    border-radius: 12px;
    background: var(--fig-bg-secondary);
  }

  .card-badge {
    display: inline-flex;
    align-items: center;
    padding: 1px 8px;
    border-radius: 9999px;
    font-size: 11px;
    font-weight: 600;

    &.is-active {
      color: var(--fig-chip-green-text);
      background: var(--fig-chip-green-bg);
    }

    &.is-pending {
      color: var(--fig-chip-amber-text);
      background: var(--fig-chip-amber-bg);
    }

    &.is-revoked {
      color: var(--fig-text-red);
      background: color-mix(in srgb, var(--fig-text-red) 12%, transparent);
    }
  }
</style>
