<script setup>
  import { UIModal } from '@/components/index.js'
  import { usePdfViewerStore, useSignatureStore } from '@/store/modules/index.js'

  const store = usePdfViewerStore()
  const signatureStore = useSignatureStore()
  const emits = defineEmits(['onSuccessEv'])

  // Sabablar backend'dan (so'rov tilida); bittasi tanlanadi, «Boshqa» uchun izoh majburiy.
  const reasons = ref([])
  const reasonsLoading = ref(false)
  const reasonCode = ref(null)

  const selected = computed(() => reasons.value.find((r) => r.code === reasonCode.value))
  const commentRequired = computed(() => !!selected.value?.requires_comment)
  const canSubmit = computed(
    () => !!reasonCode.value && (!commentRequired.value || !!store.documentComment?.trim())
  )

  // «Rad etish» tugmasi doim faol: bosilganda nima yetishmasa — o'sha joyda xato chiqadi
  // (ilgari tugma o'chirilgan edi va bosganda hech narsa bo'lmasdi — DAS-14206).
  const tried = ref(false)
  const reasonError = computed(() => tried.value && !reasonCode.value)
  const commentError = computed(
    () => tried.value && commentRequired.value && !store.documentComment?.trim()
  )

  // Bildirgi sabablari faqat xodimga (w); rahbar — umumiy ro'yxat. Tur almashsa qayta olinadi.
  const reasonsKind = computed(() =>
    store.document?.document?.kind === 'notice' &&
    store.document?.signature?.current_user?.type === 'w'
      ? 'notice'
      : null
  )
  let loadedKind
  const loadReasons = () => {
    if (reasons.value.length && loadedKind === reasonsKind.value) return
    loadedKind = reasonsKind.value
    reasonsLoading.value = true
    $ApiService.documentService
      ._rejectReasons(reasonsKind.value)
      .then((res) => {
        reasons.value = res.data.data || []
      })
      .finally(() => {
        reasonsLoading.value = false
      })
  }

  watch(
    () => store.documentVisible,
    (v) => {
      if (!v) return
      reasonCode.value = null
      tried.value = false
      loadReasons()
    }
  )

  const onSubmit = () => {
    if (!canSubmit.value) {
      tried.value = true
      return
    }
    const data = {
      status: 4,
      reason_code: reasonCode.value,
      comment: store.documentComment?.trim() || undefined,
      confirmation_id: store.signatureId,
      model: store.model
    }
    // Buyruq xodimining radi — faqat qayd etiladi, hujjat jarayonda qoladi.
    const mine = store.confirmations?.find((c) => c.id === store.signatureId)
    const toastKey =
      store.model === 'commands' && mine?.type === 'w' ? 'documentPage.signature.disagreed.recorded' : undefined
    signatureStore._rejectDocument(
      data,
      () => {
        store.documentVisible = false
        emits('onSuccessEv')
      },
      toastKey
    )
  }
</script>

<template>
  <UIModal
    :width="520"
    :visible="store.documentVisible"
    @update:visible="(v) => (store.documentVisible = v)"
    :title="$t('documentPage.signature.rejectTitle')"
  >
    <template #default>
      <div class="w-full flex flex-col gap-4">
        <div>
          <div class="text-sm font-medium text-textColor1 mb-2">
            {{ $t('documentPage.signature.rejectReasonSelect') }}
            <span class="text-fig-text-red">*</span>
          </div>
          <n-spin :show="reasonsLoading">
            <n-radio-group v-model:value="reasonCode" class="w-full">
              <div class="flex flex-col gap-1.5 max-h-[320px] overflow-y-auto pr-1">
                <label
                  v-for="r in reasons"
                  :key="r.code"
                  class="flex items-center gap-2.5 rounded-xl border px-3 py-2 cursor-pointer transition-colors"
                  :class="
                    reasonCode === r.code
                      ? 'border-fig-red bg-fig-red-50'
                      : reasonError
                        ? 'border-fig-br-error bg-surface-section hover:bg-surface-ground'
                        : 'border-surface-line bg-surface-section hover:bg-surface-ground'
                  "
                >
                  <n-radio :value="r.code" />
                  <span class="text-sm text-textColor1 leading-snug">{{ r.name }}</span>
                </label>
              </div>
            </n-radio-group>
          </n-spin>
          <div v-if="reasonError" class="mt-1.5 text-xs text-fig-text-red">
            {{ $t('documentPage.signature.rejectReasonSelect') }}
          </div>
        </div>

        <div>
          <div class="text-sm font-medium text-textColor1 mb-2">
            {{ $t('documentPage.signature.rejectReasonLabel') }}
            <span v-if="commentRequired" class="text-fig-text-red">*</span>
            <span v-else class="text-xs text-textColor3 font-normal">
              ({{ $t('documentPage.signature.optional') }})
            </span>
          </div>
          <n-input
            class="w-full"
            type="textarea"
            :rows="3"
            :maxlength="500"
            show-count
            :status="
              commentError
                ? 'error'
                : commentRequired && !store.documentComment?.trim()
                  ? 'warning'
                  : undefined
            "
            :placeholder="$t('documentPage.signature.rejectReasonPlaceholder')"
            v-model:value="store.documentComment"
          />
          <div v-if="commentError" class="mt-1.5 text-xs text-fig-text-red">
            {{ $t('documentPage.signature.rejectCommentRequired') }}
          </div>
        </div>

        <div class="grid grid-cols-2 gap-3">
          <n-button
            secondary
            :disabled="signatureStore.rejectLoading"
            @click="store.documentVisible = false"
          >
            {{ $t('content.cancel') }}
          </n-button>
          <n-button type="error" :loading="signatureStore.rejectLoading" @click="onSubmit">
            {{ $t('documentPage.signature.rejectSubmit') }}
          </n-button>
        </div>
      </div>
    </template>
  </UIModal>
</template>
