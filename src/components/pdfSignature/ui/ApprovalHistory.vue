<script setup>
  import dayjs from 'dayjs'
  import {
    ShieldCheckmark16Filled,
    ChevronDown16Regular,
    Person16Regular,
    Link16Regular
  } from '@vicons/fluent'
  import { UIUserGroup } from '@/components/index.js'
  import { usePdfViewerStore } from '@/store/modules/index.js'
  import Utils from '@/utils/Utils.js'
  import PdfFileIcon from '@/assets/icons/pdfFileIcon.svg'
  import ImageFileIcon from '@/assets/icons/figImageSquare.svg'
  import { eventMeta } from '../utils/eventMeta.js'
  import { EVENT } from '../utils/approvalHistory.js'

  const props = defineProps({
    confirmations: { type: Array, default: () => [] },
    bySigner: { type: Array, default: () => [] },
    // Hujjat darajasidagi hodisalar (fayl qo'shildi/o'chirildi) — `document_events`.
    documentEvents: { type: Array, default: () => [] }
  })

  // Bir vaqtda (bir daqiqada) ko'pchilikka bo'lgan yuborish — bitta qator bo'lib birlashadi.
  const GROUPABLE = [EVENT.sent, EVENT.resent]

  // Qaytarishda bekor qilingan imzolar soni (HR va kelishuvchilar).
  const signedCount = (route) => (route?.cancelled || []).filter((c) => c.status === 3).length

  const shortName = (w) => Utils.shortFio(w?.last_name, w?.first_name, w?.middle_name)

  const groups = computed(() => {
    // HR yopganda uning qatori ham «rad etilgan» bo'ladi — «Yopildi» yetarli, dublikat chiqmasin.
    const closedAt = props.documentEvents
      .filter((ev) => ev.type === 'route_closed')
      .map((ev) => dayjs(ev.date).valueOf())
    const flat = props.bySigner.flatMap((events, idx) =>
      events
        .filter(
          (ev) =>
            ev.type !== EVENT.rejected ||
            !closedAt.some((t) => Math.abs(ev.date.valueOf() - t) < 60000)
        )
        .map((ev) => ({ ...ev, signer: props.confirmations[idx] }))
    )
    // Fayl hodisalari: aktyor imzolovchi o'rnida, fayl nomi alohida.
    for (const ev of props.documentEvents) {
      flat.push({
        type: ev.type,
        date: dayjs(ev.date),
        file: ev.name,
        route: ev.route || null,
        fileUrl: ev.file_url || null,
        signer: { worker: ev.actor, type: ev.route ? 's' : null }
      })
    }
    flat.sort((a, b) => b.date.valueOf() - a.date.valueOf())

    // Qatorlar: birlashgan yuborishlar + yakka harakatlar.
    const rows = []
    for (const ev of flat) {
      const last = rows[rows.length - 1]
      if (
        GROUPABLE.includes(ev.type) &&
        last?.type === ev.type &&
        last.date.format('YYYY-MM-DD HH:mm') === ev.date.format('YYYY-MM-DD HH:mm')
      ) {
        last.signers.push(ev.signer)
        continue
      }
      rows.push({ ...ev, signers: [ev.signer] })
    }

    const map = new Map()
    rows.forEach((row) => {
      const key = row.date.format('YYYY-MM-DD')
      if (!map.has(key)) map.set(key, [])
      map.get(key).push(row)
    })
    return [...map.entries()].map(([key, items]) => ({ key, items }))
  })

  // Imzo usuli belgisi: 5 Face, 2 havola, qolgani E-IMZO.
  const methodIcon = (id) =>
    ({ 5: Person16Regular, 2: Link16Regular })[id] ?? ShieldCheckmark16Filled

  const dayLabel = (key) => {
    const d = dayjs(key)
    if (d.isSame(dayjs(), 'day')) return 'content.today'
    if (d.isSame(dayjs().subtract(1, 'day'), 'day')) return 'content.yesterday'
    return null
  }

  const pdfStore = usePdfViewerStore()
  // Arizada `s` + order 2 — kadrlar bo'limi (HR), qolgan `s` — kelishuvchi.
  const roleLabel = (signer) => {
    if (signer?.type === 'r') return 'documentPage.command.form.route.roleView'
    const isHr =
      pdfStore.model === Utils.documentModels.workerApplication &&
      signer?.type === 's' &&
      signer?.order === 2
    return `documentPage.signature.approval.roles.${isHr ? 'hr' : signer?.type || 's'}`
  }

  const expanded = ref(new Set())
  const rowId = (row) => `${row.type}-${row.date.valueOf()}-${row.file || ''}`
  const isImage = (name) => /\.(png|jpe?g)$/i.test(name || '')
  const toggle = (id) => {
    const next = new Set(expanded.value)
    next.has(id) ? next.delete(id) : next.add(id)
    expanded.value = next
  }

  const avatars = (signers) =>
    signers.map((s) => ({
      photo: s?.worker?.photo || Utils.noAvailableImage,
      fullName: [s?.worker?.last_name, s?.worker?.first_name].filter(Boolean).join(' ')
    }))

</script>

<template>
  <div>
    <div v-if="!groups.length" class="text-sm text-textColor3 text-center py-8">
      {{ $t('documentPage.signature.approval.noHistory') }}
    </div>

    <!-- Vaqt chizig'i (timeline): chapda bitta nuqtali chiziq, har bir harakat — uning ustida
         rangli belgi va «Kim nima qildi» jumlasi. Kartalar yo'q — bu tarix, ro'yxat emas. -->
    <div v-if="groups.length" class="relative">
      <div class="absolute left-[13px] top-2 bottom-3 border-l-2 border-dotted border-surface-line"></div>

      <div v-for="group in groups" :key="group.key">
        <!-- Kun — chiziq ustida, matn bilan bir qatorda -->
        <div
          class="relative pl-10 pt-1 pb-1.5 text-[10px] font-semibold uppercase tracking-wide tabular-nums text-textColor3"
        >
          {{
            dayLabel(group.key) ? $t(dayLabel(group.key)) : dayjs(group.key).format('DD.MM.YYYY')
          }}
        </div>

        <div v-for="row in group.items" :key="rowId(row)" class="relative flex gap-3">
          <!-- Harakat belgisi (yuborildi, ko'rdi, tasdiqladi, rad etdi ...) — chiziq ustida -->
          <span
            class="relative z-[1] shrink-0 w-7 h-7 rounded-full flex items-center justify-center ring-4 ring-surface-section"
            :class="eventMeta[row.type]?.dot"
          >
            <n-icon size="14"><component :is="eventMeta[row.type]?.icon" /></n-icon>
          </span>

          <!-- Hodisa: jumla + vaqt, ostida rol/lavozim va tafsilotlar -->
          <div class="min-w-0 flex-1 pt-1 pb-3">
            <!-- Bir kishi: «Familiya I.O. tasdiqladi» -->
            <template v-if="row.signers.length === 1">
              <div class="flex items-start justify-between gap-2">
                <p class="min-w-0 text-xs leading-snug text-textColor2">
                  <!-- Ism — holat chiplari kabi yumshoq «pill», rangi harakatga mos -->
                  <span
                    class="inline-flex items-center rounded-full px-2 py-0.5 font-semibold whitespace-nowrap"
                    :class="eventMeta[row.type]?.dot"
                  >
                    {{ shortName(row.signers[0]?.worker) }}
                  </span>
                  {{ $t(eventMeta[row.type]?.action) }}
                </p>
                <span class="text-[11px] tabular-nums text-textColor3 shrink-0">
                  {{ row.date.format('HH:mm') }}
                </span>
              </div>
              <!-- Marshrut: rejim, qo'shilgan / olib tashlangan kelishuvchi va tanishuvchilar, yopish sababi -->
              <div v-if="row.route" class="mt-1.5 flex flex-col gap-1 text-[11px] leading-snug">
                <div v-if="row.route.mode && row.route.event !== 'closed' && (row.route.event !== 'changed' || row.route.mode_changed)" class="text-textColor3">
                  {{ $t('applicationPage.forward.mode') }}:
                  <span class="font-medium text-textColor1">
                    {{ $t(`applicationPage.forward.${row.route.mode}`) }}
                  </span>
                </div>
                <div v-for="(p, k) in row.route.added || []" :key="'a' + k" class="flex items-center gap-1.5 min-w-0">
                  <span class="shrink-0 font-semibold text-fig-chip-green-text">+</span>
                  <span class="shrink-0 rounded-full px-1.5 py-px bg-surface-ground text-textColor2">
                    {{ $t(p.role === 'view' ? 'applicationPage.forward.roleView' : 'applicationPage.forward.roleSign') }}
                  </span>
                  <span class="truncate text-textColor1">{{ p.name }}</span>
                </div>
                <div v-for="(p, k) in row.route.removed || []" :key="'r' + k" class="flex items-center gap-1.5 min-w-0">
                  <span class="shrink-0 font-semibold text-fig-text-red">−</span>
                  <span class="shrink-0 rounded-full px-1.5 py-px bg-surface-ground text-textColor2">
                    {{ $t(p.role === 'view' ? 'applicationPage.forward.roleView' : 'applicationPage.forward.roleSign') }}
                  </span>
                  <span class="truncate text-textColor3 line-through">{{ p.name }}</span>
                </div>
                <div v-if="row.route.event === 'forwarded' && !(row.route.added || []).length" class="text-textColor3">
                  {{ $t('applicationPage.forward.empty') }}
                </div>
                <div v-if="row.route.reason" class="rounded-lg border-l-2 border-fig-red bg-fig-red-50 px-2 py-1 text-fig-text-red">
                  {{ row.route.reason }}
                </div>
                <!-- Qaytarish: bekor qilingan imzolar va qaytarishgacha bo'lgan nusxa -->
                <div v-if="row.route.event === 'returned' && signedCount(row.route)" class="text-textColor3">
                  {{ $t('documentPage.signature.approval.extra.cancelledSigns', { n: signedCount(row.route) }) }}
                </div>
                <a
                  v-if="row.fileUrl"
                  :href="row.fileUrl"
                  target="_blank"
                  rel="noopener noreferrer"
                  class="inline-flex w-fit items-center gap-1 rounded-md border border-surface-line bg-fig-bg-secondary px-1.5 py-0.5 text-textColor1 hover:text-primary"
                >
                  <n-icon size="12" class="text-fig-text-red"><component :is="PdfFileIcon" /></n-icon>
                  {{ $t('documentPage.signature.approval.extra.snapshot') }}
                </a>
                <div v-if="row.route.event === 'submitted' && row.route.resubmitted" class="text-textColor3">
                  {{ $t('documentPage.signature.approval.extra.resubmitted') }}
                </div>
              </div>
              <div v-else-if="row.file" class="mt-1.5 min-w-0">
                <span
                  class="inline-flex max-w-full items-center gap-1 rounded-md border border-surface-line bg-fig-bg-secondary px-1.5 py-0.5 text-[11px] text-textColor1"
                >
                  <n-icon
                    size="12"
                    :class="isImage(row.file) ? 'text-fig-chip-indigo-text' : 'text-fig-text-red'"
                  >
                    <component :is="isImage(row.file) ? ImageFileIcon : PdfFileIcon" />
                  </n-icon>
                  <n-ellipsis class="min-w-0" :tooltip="{ style: { maxWidth: '280px' } }">
                    {{ row.file }}
                  </n-ellipsis>
                </span>
              </div>
              <div
                v-else-if="row.type !== 'document_confirmed'"
                class="flex items-center gap-1.5 mt-1 min-w-0"
              >
                <span
                  class="shrink-0 text-[10px] font-medium rounded-full px-1.5 py-px bg-surface-ground text-textColor2"
                >
                  {{ $t(roleLabel(row.signers[0])) }}
                </span>
                <n-ellipsis
                  v-if="row.signers[0]?.type !== 'w' && row.signers[0]?.position"
                  class="text-[11px] text-textColor3 min-w-0"
                  :tooltip="{ style: { maxWidth: '280px' } }"
                >
                  {{ row.signers[0].position }}
                </n-ellipsis>
              </div>
            </template>

            <!-- Guruh: «3 kishiga yuborildi» + avatarlar; bosilsa ro'yxat ochiladi -->
            <template v-else>
              <button
                type="button"
                class="w-full flex items-start justify-between gap-2 text-left"
                @click="toggle(rowId(row))"
              >
                <span class="text-xs font-semibold text-textColor0 leading-snug">
                  {{
                    $t(`documentPage.signature.approval.groups.${row.type}`, {
                      count: row.signers.length
                    })
                  }}
                </span>
                <span class="text-[11px] tabular-nums text-textColor3 shrink-0">
                  {{ row.date.format('HH:mm') }}
                </span>
              </button>

              <!-- Yig'iq va ochiq ko'rinish balandlik animatsiyasi bilan almashadi -->
              <n-collapse-transition :show="!expanded.has(rowId(row))">
                <button
                  type="button"
                  class="mt-1.5 w-full flex items-center justify-between gap-2"
                  @click="toggle(rowId(row))"
                >
                  <!-- Ko'p odam bo'lsa: 5 tadan keyingisi «+N»; guruh qisqarishi mumkin,
                       «Barchasi» esa doim o'z joyida qoladi -->
                  <UIUserGroup
                    class="history-avatars min-w-0 flex-1 overflow-hidden flex justify-start"
                    :data="avatars(row.signers)"
                    :size="22"
                    :max="5"
                    :has-more="Math.max(row.signers.length - 4, 0)"
                  />
                  <span class="flex items-center gap-0.5 text-[11px] font-medium text-primary shrink-0">
                    {{ $t('documentPage.signature.approval.showAll') }}
                    <n-icon size="12"><ChevronDown16Regular /></n-icon>
                  </span>
                </button>
              </n-collapse-transition>

              <n-collapse-transition :show="expanded.has(rowId(row))">
                <!-- Chiziqlar o'rniga yumshoq fonli ichki blok: qatorlar bo'shliq bilan ajraladi -->
                <div class="mt-2 flex flex-col gap-0.5 rounded-lg bg-surface-ground/70 p-1">
                  <div
                    v-for="(s, k) in row.signers"
                    :key="k"
                    class="flex items-center gap-2 min-w-0 rounded-md px-1.5 py-1 transition-colors hover:bg-surface-section"
                  >
                    <n-avatar
                      round
                      object-fit="cover"
                      class="shrink-0"
                      :size="22"
                      :src="s?.worker?.photo || Utils.noAvailableImage"
                      :fallback-src="Utils.noAvailableImage"
                    />
                    <span class="flex-1 min-w-0 text-[11px] font-medium text-textColor1 truncate">
                      {{ shortName(s?.worker) }}
                    </span>
                    <span
                      class="shrink-0 text-[10px] font-medium rounded-full px-1.5 py-px bg-surface-section text-textColor3"
                    >
                      {{ $t(roleLabel(s)) }}
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  class="mt-1 w-full py-1 rounded-md flex items-center justify-center gap-0.5 text-[11px] font-medium text-primary transition-colors hover:bg-primary/5"
                  @click="toggle(rowId(row))"
                >
                  {{ $t('content.hide') }}
                  <n-icon size="12" class="rotate-180"><ChevronDown16Regular /></n-icon>
                </button>
              </n-collapse-transition>
            </template>

            <div
              v-if="row.comment"
              class="mt-1.5 rounded-md border-l-2 border-fig-red bg-fig-red-50 px-2 py-1 text-[11px] text-textColor1 leading-snug"
            >
              {{ row.comment }}
            </div>
            <div
              v-if="row.method"
              class="mt-1 mr-2 inline-flex items-center gap-1 rounded-full bg-surface-ground px-2 py-0.5 text-[11px] font-medium text-textColor1"
            >
              <n-icon size="12" :component="methodIcon(row.method.id)" />
              {{ row.method.name }}
            </div>
            <div
              v-if="row.certificate?.serial"
              class="mt-1 inline-flex items-center gap-1 text-[11px] text-fig-chip-green-text"
            >
              <n-icon size="12"><ShieldCheckmark16Filled /></n-icon>
              {{ $t('documentPage.signature.approval.certificate') }}: {{ row.certificate.serial }}
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
  /* Global `.ui__user-group` rasmni 36×42 qilib beradi — 22px doirada rasm
     cho'zilib (aspect-ratio buzilib) ko'rinardi. Bu yerda kvadratga qaytariladi. */
  .history-avatars :deep(.ui__user-group > img) {
    width: 22px !important;
    height: 22px !important;
    aspect-ratio: 1 / 1;
    object-fit: cover;
  }

  .history-avatars :deep(.n-avatar-group) {
    --n-gap: -6px !important;
    flex-wrap: nowrap;
    /* Avatarlar chapdan o'ngga — guruh keng joyni egallasa ham o'rtaga surilmasin */
    justify-content: flex-start;
    width: max-content;
  }
  .history-avatars :deep(.has-more-avatar) {
    font-size: 10px;
    flex-shrink: 0;
  }
</style>
