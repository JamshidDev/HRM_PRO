<script setup>
  import { usePdfViewerStore, useAccountStore } from '@/store/modules/index.js'
  import {
    Copy20Regular,
    Open20Regular,
    ArrowLeft20Filled,
    ChevronDown16Filled,
    People20Regular,
    History20Regular
  } from '@vicons/fluent'
  import i18 from '@/i18n/index.js'
  import Utils from '@/utils/Utils.js'
  import { useRoute } from 'vue-router'
  import { AppPaths } from '@/utils/index.js'
  import SectionHeader from '@/components/worker/ui/shared/SectionHeader.vue'
  import ChatCotent from '../chat/ChatCotent.vue'
  import SignerCard from './SignerCard.vue'
  import SignerDock from './SignerDock.vue'
  import ApprovalHistory from './ApprovalHistory.vue'
  import { buildApprovalHistory, STATUS } from '../utils/approvalHistory.js'
  const { t } = i18.global

  const store = usePdfViewerStore()
  const accountStore = useAccountStore()
  const route = useRoute()

  const isSelf = (item) => item.worker?.id === accountStore.account?.worker?.id

  const chatWith = ref(null)
  const activeTab = ref('signers')

  // Tarix FAQAT backenddan keladi (`confirmations[].histories`).
  const history = computed(() => buildApprovalHistory(store.confirmations))

  // Marshrut ko'rinishi. Kelishuvchilar (`s`) har xil `order` da bo'lsa — tartibli (navbat bilan),
  // hammasi bir xil bo'lsa — parallel. Tanishuvchilar (`r`) navbatda turmaydi va pastda ko'rsatiladi.
  // Faqat marshrutli hujjatlarda: Arizada HR bosqichi ham `s` (order 2) — u yerda noto'g'ri «tartibli» derdi.
  const ROUTE_MODELS = [
    Utils.documentModels.command,
    Utils.documentModels.contract,
    Utils.documentModels.adContract,
    Utils.documentModels.documents,
    'material-liability'
  ]
  const showRoute = computed(() => ROUTE_MODELS.includes(store.model))
  const signers = computed(() =>
    showRoute.value ? (store.confirmations || []).filter((c) => c.type === 's') : []
  )
  const isSequential = computed(() => new Set(signers.value.map((c) => c.order)).size > 1)
  // Navbat raqami — `order` bo'yicha o'rni (1, 2, 3 ...).
  const stepOf = computed(() => {
    if (!isSequential.value) return new Map()
    const orders = [...new Set(signers.value.map((c) => c.order))].sort((a, b) => a - b)
    return new Map(signers.value.map((c) => [c, orders.indexOf(c.order) + 1]))
  })
  // Hozirgi navbat — hali imzolamagan kelishuvchilarning eng kichik `order` i.
  const pending = (c) => [STATUS.process, STATUS.read].includes(c.status?.id)
  const currentOrder = computed(() => {
    const list = signers.value.filter(pending).map((c) => c.order)
    return list.length ? Math.min(...list) : null
  })
  // Yangi hujjatda rahbar kelishuvchilardan keyin imzolaydi — ro'yxatda ham oxirida, kutayotgani belgilanadi.
  const directorLast = computed(() => !!store.document?.document?.director_after_signers)
  const directorWaiting = (c) =>
    directorLast.value &&
    c.type === 'd' &&
    pending(c) &&
    (store.confirmations || []).some((x) => x.type === 's' && x.status?.id !== STATUS.success)
  const docStatus = computed(() => store.document?.document?.confirmation?.id)
  // Rad etilgan (4) hujjatda navbat yo'q — HR qayta yubormaguncha hamma kutadi; qoralama (6) hali hech kimga yuborilmagan.
  const docRejected = computed(() => docStatus.value === 4)
  const docPaused = computed(() => docRejected.value || docStatus.value === 6)
  // Rahbar rad etgan hujjat butunlay yopiladi — navbat boshqa kelmaydi.
  const docClosed = computed(
    () =>
      docRejected.value &&
      (store.confirmations || []).some((c) => c.type === 'd' && c.status?.id === STATUS.rejected)
  )
  // Xodim navbatda turmaydi, lekin hujjat to'xtab turganda u ham kutadi.
  const canTakeTurn = (c) =>
    showRoute.value &&
    pending(c) &&
    (['s', 'd'].includes(c.type) || (c.type === 'w' && docPaused.value))
  const isWaiting = (c) =>
    canTakeTurn(c) &&
    (docPaused.value ||
      directorWaiting(c) ||
      (isSequential.value && c.type === 's' && c.order > currentOrder.value))
  // Navbati kelgan: ketma-ketda bitta bosqich, parallelda hamma, rahbar — kelishuvchilardan keyin.
  const isCurrent = (c) => canTakeTurn(c) && !isWaiting(c)
  // Asl indeks saqlanadi — tarix (`history.bySigner`) shu indeks bo'yicha.
  const sections = computed(() => {
    const list = (store.confirmations || []).map((item, idx) => ({ item, idx }))
    const is = (t) => (r) => r.item.type === t
    if (showRoute.value) {
      const byOrder = (a, b) => (a.item.order ?? 0) - (b.item.order ?? 0) || a.idx - b.idx
      // Bloklar: 1) kelishuvchilar (order bo'yicha) 2) rahbar 3) tanishuvchilar 4) xodimlar (va noma'lum turlar) — eng pastda
      return [
        {
          key: 'signers',
          title: t('documentPage.signature.approval.sectionSigners'),
          rows: list.filter(is('s')).sort(byOrder)
        },
        {
          key: 'director',
          title: t('documentPage.signature.approval.roles.d'),
          rows: list.filter(is('d'))
        },
        {
          key: 'viewers',
          title: t('documentPage.signature.approval.viewers'),
          rows: list.filter(is('r'))
        },
        {
          key: 'workers',
          title: t('documentPage.signature.approval.sectionWorkers'),
          rows: list.filter((r) => !['s', 'd', 'r'].includes(r.item.type))
        }
      ].filter((sec) => sec.rows.length)
    }
    // Rahbar (`d`) boshqa hujjatlarda (ariza...) eng tepada — qolganlar backend bergan tartibda.
    return [{ key: 'all', rows: [...list.filter(is('d')), ...list.filter((r) => !is('d')(r))] }]
  })

  // Bo'lim sarlavhasidagi hisob: imzolaganlar (tanishuvchida — tanishganlar) / jami.
  const isDone = (c) =>
    c.type === 'r' ? c.status?.id >= STATUS.read : c.status?.id === STATUS.success
  const doneCount = (sec) => sec.rows.filter((r) => isDone(r.item)).length

  // Ochilgan bo'limlar (boshida kelishuvchilar, rahbar va xodimlar, bir-biriga bog'liq emas). Sarlavhasiz ro'yxat (ariza) doim ochiq.
  const DEFAULT_OPENED = ['signers', 'director', 'workers']
  const opened = ref(new Set(DEFAULT_OPENED))
  const isOpen = (sec) => !sec.title || opened.value.has(sec.key)
  const toggleSection = (sec) => {
    const next = new Set(opened.value)
    if (!next.delete(sec.key)) next.add(sec.key)
    opened.value = next
  }

  // Tanlangan qator — amallari pastdagi dock'da. Boshida hech kim tanlanmagan, dock ham ko'rinmaydi.
  const rowKey = (row) => row.item.id ?? row.idx
  const pickedKey = ref(null)
  const selectedRow = computed(
    () =>
      sections.value.flatMap((sec) => sec.rows).find((r) => rowKey(r) === pickedKey.value) ?? null
  )
  watch(
    () => [store.model, store.document_id],
    () => {
      pickedKey.value = null
      opened.value = new Set(DEFAULT_OPENED)
    }
  )

  // Tanlov foni bitta: boshqa odam tanlansa, eski qatordan yangisiga siljib o'tadi.
  const listEl = ref(null)
  const marker = ref(null)
  const markerMoving = ref(false)
  const placeMarker = (move) => {
    const el = listEl.value?.querySelector('.signer-row--selected')
    if (!el) {
      marker.value = null
      return
    }
    const box = listEl.value.getBoundingClientRect()
    const row = el.getBoundingClientRect()
    const next = { top: row.top - box.top, height: row.height }
    if (marker.value?.top === next.top && marker.value?.height === next.height) return
    markerMoving.value = move && !!marker.value
    marker.value = next
  }
  // Tanlangan odamning bo'limi yig'ilgan bo'lsa fon ko'rinmaydi.
  const markerHidden = computed(() =>
    sections.value.some((sec) => !isOpen(sec) && sec.rows.includes(selectedRow.value))
  )
  watch(
    () => selectedRow.value && rowKey(selectedRow.value),
    () => placeMarker(true),
    { flush: 'post' }
  )
  // Ro'yxat balandligi o'zgarsa (bo'lim yig'ilishi, yangi ma'lumot) fon qatorga ergashadi — siljishsiz.
  watch(
    listEl,
    (el, _, onCleanup) => {
      marker.value = null
      if (!el) return
      const observer = new ResizeObserver(() => placeMarker(false))
      observer.observe(el)
      onCleanup(() => observer.disconnect())
    },
    { flush: 'post' }
  )

  // Muddati o'tgan hujjat (7) — navbati kelib, hali imzolamagan kelishuvchi / rahbarda qizil soat
  // (xodim rahbardan keyin imzolaydi — kechikish uniki emas).
  // BACKEND: har bir imzolovchining o'z muddati kelmaydi, shuning uchun necha kun o'tgani yozilmaydi.
  const isOverdue = (c) => docStatus.value === 7 && isCurrent(c)

  // Marshrutli hujjatda link har imzolovchi kartasida (faqat HR), boshqalarda — faqat xodimda.
  const LINK_PERMS = {
    [Utils.documentModels.command]: accountStore.pn.hrCommandsWrite,
    [Utils.documentModels.contract]: accountStore.pn.hrContractsWrite,
    [Utils.documentModels.adContract]: accountStore.pn.hrContractAdditionalWrite
  }
  const canLink = (item) => {
    if (!isDocFlow.value || store.viewerLoading || item.status?.id === 3) return false
    const perm = LINK_PERMS[store.model]
    if (!perm) return item.type === 'w'
    return ['w', 's', 'd'].includes(item.type) && accountStore.checkPermission(perm)
  }

  // Hujjat holati sabab link berilmaydigan hollar (tasdiqlangan, yopilgan, muddati o'tgan, qoralama).
  const linkBlockedReason = (item) => {
    const afterApproval = store.model === Utils.documentModels.documents && item.type === 'w'
    if (docStatus.value === 3 && !afterApproval) return t('signature.linkDocApproved')
    if (docClosed.value) return t('signature.linkDocClosed')
    // Backend muddati o'tgan hujjatga link bermaydi; qoralama esa hali hech kimga yuborilmagan.
    if (showRoute.value && docStatus.value === 7) return t('signature.linkDocExpired')
    if (showRoute.value && docStatus.value === 6) return t('signature.linkDocDraft')
    return null
  }

  // Link tugmasi nofaol bo'lsa — sababi (tooltip). Null — faol.
  // Rad etgan kishi va rad etilgan hujjatdagi har kim: HR hujjatni qayta yubormaguncha link berilmaydi.
  const linkOffReason = (item) => {
    const blocked = linkBlockedReason(item)
    if (blocked) return blocked
    if (item.status?.id === STATUS.rejected) return t('signature.linkRejected')
    if (docRejected.value) return t('signature.linkDocRejected')
    if (isWaiting(item)) return t('signature.linkWaitTurn')
    return null
  }

  // HR amallar menyusi (qayta kelishuvga yuborish, o'chirish) — tasdiqlanmagan marshrutli hujjatda.
  const canManage = (item) =>
    isDocFlow.value &&
    !store.viewerLoading &&
    !!LINK_PERMS[store.model] &&
    docStatus.value !== 3 &&
    accountStore.checkPermission(LINK_PERMS[store.model]) &&
    ['w', 's', 'd', 'r'].includes(item.type)
  // Amallar funksiyasi keyingi bosqichda — hozircha xabar.
  const onSignerAction = () => $Toast.info(t('documentPage.signature.approval.signerMenu.soon'))

  // Dock faqat tanlangan odam uchun kamida bitta amal bo'lsa chiqadi (o'ziga yozib bo'lmaydi).
  const dock = computed(() => {
    const item = selectedRow.value?.item
    if (!item || chatWith.value || activeTab.value !== 'signers') return null
    const res = {
      item,
      canChat: !isSelf(item),
      canLink: canLink(item),
      canManage: canManage(item),
      linkReason: linkOffReason(item)
    }
    return res.canChat || res.canLink || res.canManage ? res : null
  })
  // Dock pastdan siljib chiqadi va tushadi: pastki qator animatsiya tugaguncha turadi.
  const footerShown = ref(false)
  watch(
    () => !!dock.value,
    (v) => v && (footerShown.value = true)
  )
  const onDockHidden = () => {
    if (!dock.value) footerShown.value = false
  }
  // Dock joy egallagach, tanlangan odam uning ortida qolib ketmasin.
  const onDockShown = () =>
    listEl.value
      ?.querySelector('.signer-row--selected')
      ?.scrollIntoView({ block: 'nearest', behavior: 'smooth' })

  const generateLink = (v) => {
    store._generateLink({ confirmation_id: v.id, model: store.model })
  }

  // Link oynasidagi teskari sanoq (qat'iy 5 daqiqa).
  const now = ref(Date.now())
  let timer = null
  watch(
    () => [store.linkVisible, store.linkDeadline],
    ([v]) => {
      clearInterval(timer)
      now.value = Date.now()
      if (v) timer = setInterval(() => (now.value = Date.now()), 1000)
    }
  )
  onBeforeUnmount(() => clearInterval(timer))
  const linkLeft = computed(() =>
    store.linkDeadline ? Math.max(0, Math.ceil((store.linkDeadline - now.value) / 1000)) : 0
  )
  const linkExpired = computed(() => !!store.link && !store.linkLoading && linkLeft.value === 0)
  const linkLeftText = computed(
    () => `${Math.floor(linkLeft.value / 60)}:${String(linkLeft.value % 60).padStart(2, '0')}`
  )

  const copyLink = () => {
    Utils.copyToClipboard(store.link, () => {
      $Toast.success(t('signature.copied'))
    })
  }

  // Imzolash sahifasini yangi oynada ochadi (HR linkni o'zi tekshirib ko'rishi uchun).
  const openLink = () => {
    window.open(store.link, '_blank', 'noopener')
  }

  const isDocFlow = computed(() => {
    return !route.fullPath.includes(AppPaths.DocFlow)
  })

  // Chatga kirganda ro'yxat chapga surilib, chat o'ngdan kiradi; orqaga
  // qaytganda — teskarisi. Yo'nalish shu nom orqali tanlanadi.
  const slideName = ref('slide-forward')

  const onOpenChat = (item) => {
    slideName.value = 'slide-forward'
    chatWith.value = item
  }

  const onCloseChat = () => {
    slideName.value = 'slide-back'
    chatWith.value = null
    store.payload.recipient_id = null
  }
</script>

<template>
  <SectionHeader full-height tight-body plain-footer>
    <template #header>
      <div class="slide-stage w-full min-w-0 overflow-x-clip">
        <Transition :name="slideName">
          <!-- Ikkala sarlavha ham `h-6`: chatga o'tganda bar balandligi o'zgarmasin -->
          <div v-if="chatWith" class="slide-pane flex items-center gap-1.5 min-w-0 h-6">
            <n-button quaternary circle size="tiny" class="-ml-1" @click="onCloseChat">
              <template #icon>
                <n-icon size="16">
                  <ArrowLeft20Filled />
                </n-icon>
              </template>
            </n-button>
            <span class="font-semibold text-textColor0 truncate">
              {{ chatWith.worker.last_name }} {{ chatWith.worker.first_name }}
            </span>
          </div>
          <div v-else class="slide-pane flex items-center gap-2 min-w-0 w-full h-6">
            <span class="font-semibold text-textColor0 truncate">{{
              $t('documentPage.signature.approval.title')
            }}</span>
            <n-badge v-if="store.document?.chats" :value="store.document.chats" :max="99" />
          </div>
        </Transition>
      </div>
    </template>

    <!-- `overflow-x: clip`: surilish paytida gorizontal skroll chiqmasin
         (`hidden` dan farqli, yangi skroll konteyner yaratmaydi). -->
    <div class="slide-stage h-full overflow-x-clip">
      <Transition :name="slideName">
        <ChatCotent
          v-if="chatWith"
          class="slide-pane"
          :forced-recipient-worker-id="chatWith.worker.id"
        />

        <!-- `pr-2`: kartalar skroll chizig'iga tegmasin (Edge/Windows 11 da u kontent
             ustida chiziladi va kartaning o'ng chetini yopib qo'yardi). -->
        <div v-else class="slide-pane pr-2">
          <UITabs v-model:value="activeTab" type="segment" size="small" animated class="mb-2">
            <n-tab name="signers">
              <div class="flex items-center gap-1.5">
                <n-icon size="16"><People20Regular /></n-icon>
                {{ $t('documentPage.signature.approval.signers') }}
              </div>
            </n-tab>
            <n-tab name="history">
              <div class="flex items-center gap-1.5">
                <n-icon size="16"><History20Regular /></n-icon>
                {{ $t('documentPage.signature.approval.history') }}
              </div>
            </n-tab>
          </UITabs>

          <div v-if="activeTab === 'signers'" ref="listEl" class="relative isolate">
            <span
              v-if="marker"
              class="signer-marker"
              :class="{ 'signer-marker--moving': markerMoving, 'opacity-0': markerHidden }"
              :style="{ transform: `translateY(${marker.top}px)`, height: `${marker.height}px` }"
              aria-hidden="true"
            ></span>
            <section
              v-for="(sec, si) in sections"
              :key="sec.key"
              class="relative"
              :class="si > 0 && 'mt-2'"
            >
              <!-- Bo'lim sarlavhasi: hisob va progress; bosilsa bo'lim yig'iladi / ochiladi -->
              <button
                v-if="sec.title"
                type="button"
                class="section-toggle flex w-full items-center gap-2 rounded-[10px] bg-surface-ground px-2.5 py-2 text-left cursor-pointer"
                :aria-expanded="isOpen(sec)"
                @click="toggleSection(sec)"
              >
                <span class="flex-1 min-w-0 truncate text-xs font-semibold text-textColor1">
                  {{ sec.title }}
                </span>
                <span class="shrink-0 text-[11px] font-semibold tabular-nums text-textColor3">
                  {{ doneCount(sec) }} / {{ sec.rows.length }}
                </span>
                <span class="section-bar shrink-0" aria-hidden="true">
                  <i :style="{ width: `${(doneCount(sec) / sec.rows.length) * 100}%` }"></i>
                </span>
                <n-icon
                  size="14"
                  class="section-arrow shrink-0 text-textColor3"
                  :class="!isOpen(sec) && '-rotate-90'"
                >
                  <ChevronDown16Filled />
                </n-icon>
              </button>
              <div class="section-body" :class="!isOpen(sec) && 'section-body--closed'">
                <div class="min-h-0 overflow-hidden" :inert="!isOpen(sec)">
                  <div class="flex flex-col gap-0.5" :class="sec.title && 'pt-1'">
                    <SignerCard
                      v-for="row in sec.rows"
                      :key="rowKey(row)"
                      :item="row.item"
                      :selected="row === selectedRow"
                      :is-self="isSelf(row.item)"
                      :step="stepOf.get(row.item) ?? null"
                      :current="isCurrent(row.item)"
                      :waiting="isWaiting(row.item)"
                      :wait-text="!docClosed"
                      :overdue="isOverdue(row.item)"
                      @select="pickedKey = rowKey(row)"
                    />
                  </div>
                </div>
              </div>
            </section>
          </div>

          <ApprovalHistory
            v-else
            :confirmations="store.confirmations"
            :by-signer="history.bySigner"
            :document-events="store.document?.document_events || []"
          />
        </div>
      </Transition>
    </div>

    <!-- Havola oynasi: to'liq havola ko'rinadi, chekkalar ixcham (hamma tomondan 20px).
         Tugmalar: yopish, nusxalash va havolani yangi oynada ochish -->
    <n-modal v-model:show="store.linkVisible">
      <n-card
        :bordered="false"
        role="dialog"
        aria-modal="true"
        style="width: min(460px, calc(100vw - 32px))"
        content-style="padding: 20px"
      >
        <n-spin :show="store.linkLoading">
          <span
            class="block text-lg select-none text-center uppercase font-semibold text-primary"
            >{{ $t('signature.linkText') }}</span
          >
          <!-- Havola qutisi; qolgan vaqt uning o'ng pastki burchagida -->
          <div
            class="mt-3 text-sm border border-surface-line bg-surface-ground border-dashed p-3 rounded-md"
          >
            <span
              class="block text-textColor2 break-all"
              :class="{ 'line-through opacity-50': linkExpired }"
              >{{ store.link }}</span
            >
            <div v-if="store.link" class="mt-1.5 text-right text-xs tabular-nums">
              <span v-if="!linkExpired" class="text-textColor3">
                {{ $t('signature.linkExpiresIn', { time: linkLeftText }) }}
              </span>
              <span v-else class="text-danger font-medium">{{ $t('signature.linkExpired') }}</span>
            </div>
          </div>
        </n-spin>
        <!-- Tugmalar orasida ingichka tik chiziq (|) ajratib turadi -->
        <div class="flex items-center gap-2 mt-4 select-none">
          <n-button
            class="flex-1"
            :loading="store.linkLoading"
            @click="store.linkVisible = false"
            secondary
            type="error"
          >
            {{ $t('content.close') }}
          </n-button>
          <span class="link-divider" aria-hidden="true"></span>
          <n-button
            v-if="linkExpired"
            class="flex-1"
            :loading="store.linkLoading"
            @click="store._generateLink(store.linkPayload)"
            secondary
            type="primary"
          >
            {{ $t('signature.newLink') }}
          </n-button>
          <template v-else>
            <n-button
              class="flex-[1.5]"
              :loading="store.linkLoading"
              @click="copyLink"
              secondary
              type="primary"
            >
              <template #icon>
                <Copy20Regular />
              </template>
              {{ $t('signature.copyLink') }}
            </n-button>
            <span class="link-divider" aria-hidden="true"></span>
            <n-button
              class="flex-1"
              :disabled="!store.link || store.linkLoading"
              @click="openLink"
              secondary
            >
              <template #icon>
                <Open20Regular />
              </template>
              {{ $t('content.open') }}
            </n-button>
          </template>
        </div>
      </n-card>
    </n-modal>

    <template v-if="footerShown" #footer>
      <Transition name="dock" appear @after-enter="onDockShown" @after-leave="onDockHidden">
        <!-- `-mx-4 -my-2`: pastki qatorning ichki chekinishini yopadi, yopiq holatda balandlik 0 bo'ladi -->
        <div v-if="dock" class="dock-slide flex-1 min-w-0 -mx-4 -my-2">
          <div class="min-h-0 overflow-hidden">
            <SignerDock
              :item="dock.item"
              :can-chat="dock.canChat"
              :can-link="dock.canLink"
              :can-manage="dock.canManage"
              :link-reason="dock.linkReason"
              :link-loading="store.linkLoading"
              @link="generateLink"
              @chat="onOpenChat"
              @action="onSignerAction"
            />
          </div>
        </div>
      </Transition>
    </template>
  </SectionHeader>
</template>

<style scoped>
  /* Tanlangan odam foni — qatorlar ostida siljiydi */
  .signer-marker {
    position: absolute;
    inset: 0 0 auto;
    border-radius: 12px;
    background: color-mix(in srgb, var(--primary-color) 9%, var(--surface-section));
    box-shadow: inset 0 0 0 1px var(--primary-color);
    transition: opacity 0.15s ease;
    pointer-events: none;
  }

  .signer-marker--moving {
    transition:
      transform 0.3s cubic-bezier(0.4, 0, 0.2, 1),
      height 0.3s cubic-bezier(0.4, 0, 0.2, 1),
      opacity 0.15s ease;
  }

  .section-toggle:focus-visible {
    outline: 2px solid var(--primary-color);
    outline-offset: -2px;
  }

  .section-bar {
    width: 46px;
    height: 5px;
    border-radius: 3px;
    background: var(--surface-line);
    overflow: hidden;
  }

  .section-bar i {
    display: block;
    height: 100%;
    border-radius: inherit;
    background: var(--fig-icon-green);
    transition: width 0.3s ease;
  }

  .section-arrow {
    transition: rotate 0.2s ease;
  }

  /* Balandlik 0 ↔ kontent: `grid-template-rows` orqali silliq yig'iladi */
  .section-body {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    grid-template-rows: 1fr;
    transition: grid-template-rows 0.22s ease;
  }

  .section-body--closed {
    grid-template-rows: 0fr;
  }

  /* Havola oynasidagi tugmalar orasidagi tik chiziq */
  .link-divider {
    flex-shrink: 0;
    width: 1px;
    height: 20px;
    background: var(--surface-line);
  }

  /*
    Ikkala ko'rinish bitta grid katagida ustma-ust turadi: eskisi chiqib
    ketayotganda yangisi yonidan kirib keladi (`mode="out-in"` siz) — xuddi
    telefondagi "push" navigatsiyasidek, butun panel kengligida surilish ko'rinadi.
  */
  /* `minmax(0, 1fr)`: ustun panel kengligidan oshmasin. Oddiy `auto` ustun
     kontentning (uzun ism, tugmalar) kengligigacha cho'zilib, kartalarni
     o'ngdan kesib qo'yardi. */
  .slide-stage {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
  }

  .slide-pane {
    grid-area: 1 / 1;
    min-width: 0;
  }

  /* Dock panelning pastki chetidan ko'tariladi, ro'yxat shu bilan birga qisqaradi */
  .dock-slide {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    grid-template-rows: 1fr;
  }

  .dock-enter-active,
  .dock-leave-active {
    transition: grid-template-rows 0.35s cubic-bezier(0.22, 1, 0.36, 1);
  }

  .dock-enter-from,
  .dock-leave-to {
    grid-template-rows: 0fr;
  }

  .slide-forward-enter-active,
  .slide-forward-leave-active,
  .slide-back-enter-active,
  .slide-back-leave-active {
    transition: transform 0.35s cubic-bezier(0.22, 1, 0.36, 1);
  }

  .slide-forward-enter-from,
  .slide-back-leave-to {
    transform: translateX(100%);
  }

  .slide-forward-leave-to,
  .slide-back-enter-from {
    transform: translateX(-100%);
  }

  @media (prefers-reduced-motion: reduce) {
    .signer-marker,
    .section-bar i,
    .section-arrow,
    .section-body {
      transition: none;
    }

    .dock-enter-active,
    .dock-leave-active,
    .slide-forward-enter-active,
    .slide-forward-leave-active,
    .slide-back-enter-active,
    .slide-back-leave-active {
      transition: none;
    }
  }
</style>
