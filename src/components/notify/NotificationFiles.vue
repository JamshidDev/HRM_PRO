<script setup>
  // Bildirishnomaga biriktirilgan fayllar (v3 `data.attachments`): ko'rish (PDF/rasm) va yuklab olish.
  import dayjs from 'dayjs'
  import { ArrowDownload16Regular, Eye16Regular } from '@vicons/fluent'
  import Utils from '@/utils/Utils.js'
  import i18n from '@/i18n/index.js'
  import { useNotify } from '@/composables/useNotify'
  import icons from '@/assets/icons'

  const props = defineProps({
    notificationId: { type: [String, Number], default: null },
    files: { type: Array, default: () => [] }
  })

  const PREVIEW = ['pdf', 'png', 'jpg', 'jpeg', 'webp']
  const BADGE = {
    xlsx: 'nf-badge--green',
    xls: 'nf-badge--green',
    csv: 'nf-badge--green',
    pdf: 'nf-badge--red',
    docx: 'nf-badge--blue',
    doc: 'nf-badge--blue'
  }
  // Fayl turining o'z ikonkasi (loyihadagi PDF / Word / Excel ikonkalari); yo'q bo'lsa — matnli belgi.
  const FILE_ICONS = {
    pdf: icons.pdfFileIcon,
    doc: icons.wordFileIcon,
    docx: icons.wordFileIcon,
    xls: icons.excelFileIcon,
    xlsx: icons.excelFileIcon,
    csv: icons.excelFileIcon,
    png: icons.figImageSquare,
    jpg: icons.figImageSquare,
    jpeg: icons.figImageSquare,
    webp: icons.figImageSquare
  }
  const size = (b) => {
    const n = Number(b) || 0
    if (n < 1024) return `${n} B`
    if (n < 1024 * 1024) return `${Math.round(n / 1024)} KB`
    return `${(n / 1024 / 1024).toFixed(1)} MB`
  }

  const list = computed(() =>
    (props.files || []).map((f) => {
      const ext = String(f.name || '').split('.').pop().toLowerCase()
      const expired = Boolean(f.expired) || (f.expires_at && dayjs(f.expires_at).isBefore(dayjs()))
      return {
        ...f,
        ext,
        icon: FILE_ICONS[ext] || null,
        badge: BADGE[ext] || (PREVIEW.includes(ext) ? 'nf-badge--purple' : 'nf-badge--gray'),
        info: expired ? null : size(f.size),
        expired,
        canPreview: PREVIEW.includes(ext) && !expired
      }
    })
  )
  // Saqlanish muddati — fayllarning eng yaqin `expires_at` sanasi.
  const keepUntil = computed(() => {
    const d = list.value.filter((f) => f.expires_at && !f.expired).map((f) => dayjs(f.expires_at))
    if (!d.length) return ''
    return d.reduce((a, b) => (b.isBefore(a) ? b : a)).format('DD.MM.YYYY')
  })

  const busy = ref({})
  // Fayl: sinov/namunada `url`, aks holda API (faqat egasiga, blob).
  const load = async (f) => {
    if (f.url) return (await fetch(f.url)).blob()
    const res = await $ApiService.notificationService._user_file({ id: props.notificationId, fileId: f.id })
    return res.data
  }
  const run = async (f, mode) => {
    if (busy.value[f.id]) return
    busy.value = { ...busy.value, [f.id]: mode }
    try {
      const blob = await load(f)
      if (mode === 'preview') {
        window.$MediaViewer?.showMediaViewer(URL.createObjectURL(blob), f.ext, { title: f.name, revoke: true })
      } else {
        Utils.blobFileDownload(blob, f.mime || blob.type, f.name)
      }
    } catch {
      useNotify().error(i18n.global.t('notification.fileError'))
    } finally {
      busy.value = { ...busy.value, [f.id]: null }
    }
  }
  // Drawer tugmasi «Yuklab olish» shu yerdan foydalanadi.
  const download = (fileId) => {
    const f = list.value.find((x) => String(x.id) === String(fileId)) || list.value[0]
    if (f && !f.expired) run(f, 'download')
  }
  defineExpose({ download })
</script>

<template>
  <section v-if="list.length" class="flex flex-col gap-2">
    <div class="-mb-1 flex items-center justify-between gap-2">
      <h4 class="flex items-center gap-2 text-[13px] leading-5 font-semibold text-textColor0">
        <component :is="icons.figFolderRound" class="size-[22px] shrink-0 text-textColor3" />
        {{ $t('notification.files') }} · {{ list.length }}
      </h4>
      <span v-if="keepUntil" class="text-[13px] leading-5 text-textColor3">
        {{ $t('notification.keepUntil', { date: keepUntil }) }}
      </span>
    </div>
    <div v-for="f in list" :key="f.id" class="nf-row" :class="f.expired && 'nf-row--expired'">
      <span v-if="f.icon" class="nf-icon" :class="f.icon === icons.figImageSquare && 'nf-icon--image'">
        <component :is="f.icon" class="size-8" />
      </span>
      <span v-else class="nf-badge" :class="f.badge">{{ f.ext.toUpperCase().slice(0, 4) }}</span>
      <div class="min-w-0 flex-1">
        <div class="truncate text-[13px] font-semibold text-textColor0" :title="f.name">{{ f.name }}</div>
        <div class="text-[13px] leading-5 text-textColor3">
          {{ f.expired ? $t('notification.fileExpired') : f.info }}
        </div>
      </div>
      <template v-if="!f.expired">
        <n-tooltip v-if="f.canPreview" trigger="hover">
          <template #trigger>
            <n-button
              quaternary
              circle
              :aria-label="$t('notification.preview')"
              :loading="busy[f.id] === 'preview'"
              @click="run(f, 'preview')"
            >
              <template #icon>
                <n-icon><Eye16Regular /></n-icon>
              </template>
            </n-button>
          </template>
          {{ $t('notification.preview') }}
        </n-tooltip>
        <n-tooltip trigger="hover">
          <template #trigger>
            <n-button
              quaternary
              circle
              :aria-label="$t('notification.download')"
              :loading="busy[f.id] === 'download'"
              @click="run(f, 'download')"
            >
              <template #icon>
                <n-icon><ArrowDownload16Regular /></n-icon>
              </template>
            </n-button>
          </template>
          {{ $t('notification.download') }}
        </n-tooltip>
      </template>
    </div>
  </section>
</template>

<style scoped>
  .nf-row {
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 8px 8px 8px 10px;
    border: 1px solid var(--surface-line);
    border-radius: 12px;
  }
  .nf-row--expired {
    opacity: 0.6;
  }
  .nf-badge {
    display: inline-flex;
    flex-shrink: 0;
    width: 38px;
    height: 38px;
    align-items: center;
    justify-content: center;
    border-radius: 10px;
    font-size: 10px;
    font-weight: 700;
  }
  /* O'z ikonkasi bor fayl — fonsiz, rangli ikonka (rasm ikonkasi binafsha). */
  .nf-icon {
    display: inline-flex;
    flex-shrink: 0;
    width: 38px;
    height: 38px;
    align-items: center;
    justify-content: center;
  }
  .nf-icon--image {
    color: #7a5af8;
  }
  .nf-badge--green {
    background: color-mix(in srgb, var(--success-color) 14%, transparent);
    color: #067647;
  }
  .nf-badge--red {
    background: color-mix(in srgb, var(--danger-color) 10%, transparent);
    color: #b42318;
  }
  .nf-badge--blue {
    background: color-mix(in srgb, var(--info-color) 12%, transparent);
    color: #175cd3;
  }
  .nf-badge--purple {
    background: color-mix(in srgb, #7a5af8 14%, transparent);
    color: #5925dc;
  }
  .nf-badge--gray {
    background: var(--surface-ground);
    color: var(--textColor2);
  }
</style>
