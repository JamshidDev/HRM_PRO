<script setup>
  import { Open16Regular } from '@vicons/fluent'
  import { AppPaths } from '@/utils/index.js'
  import { useAIConversationStore } from '@/store/modules/index.js'

  const props = defineProps({
    meta: { type: Object, required: true }
  })

  const store = useAIConversationStore()
  const router = useRouter()
  const list = computed(() => props.meta.xodimlar || [])
  const single = computed(() => list.value.length === 1)
  // Rasm yuklanmasa bosh harflar ko'rsatiladi.
  const broken = reactive({})

  const initials = (fio) =>
    String(fio || '')
      .split(' ')
      .slice(0, 2)
      .map((x) => x[0])
      .join('')
      .toUpperCase()

  const fmtDate = (d) => (d ? String(d).slice(0, 10).split('-').reverse().join('.') : null)

  const rows = (w) =>
    [
      ['organization', w.korxona],
      ['department', w.bolim],
      ['type', w.turi],
      ['date', fmtDate(w.sana)],
      ['rate', w.stavka != null ? String(w.stavka) : null],
      ['contract', w.shartnoma],
      ['birthday', fmtDate(w.tugilgan)]
    ].filter(([, v]) => v)

  const openProfile = (w) => {
    if (!w.uuid) return
    store.closeModal()
    router.push({ path: `${AppPaths.Hrm}${AppPaths.WorkerProfile}`, query: { id: w.uuid } })
  }
</script>

<template>
  <div class="wcard-wrap">
    <p v-if="!single" class="wcard-found">
      {{ $t('aiConversation.card.found', { n: meta.jami, q: meta.qidiruv }) }}
    </p>

    <div v-for="w in list" :key="w.uuid" class="wcard" :class="single ? 'is-single' : ''">
      <div class="wcard__head">
        <img
          v-if="w.photo && !broken[w.uuid]"
          :src="w.photo"
          alt=""
          class="wcard__avatar"
          @error="broken[w.uuid] = true"
        />
        <span v-else class="wcard__avatar wcard__avatar--empty">{{ initials(w.fio) }}</span>
        <div class="min-w-0 flex-1">
          <p class="wcard__name">{{ w.fio }}</p>
          <p v-if="w.lavozim" class="wcard__pos">{{ w.lavozim }}</p>
        </div>
        <button
          v-if="w.uuid"
          type="button"
          class="wcard__open"
          @click="openProfile(w)"
          :title="$t('aiConversation.card.openProfile')"
        >
          <span v-if="single">{{ $t('aiConversation.card.openProfile') }}</span>
          <n-icon size="16"><Open16Regular /></n-icon>
        </button>
      </div>

      <dl v-if="single" class="wcard__grid">
        <template v-for="[k, v] in rows(w)" :key="k">
          <dt>{{ $t(`aiConversation.card.${k}`) }}</dt>
          <dd>{{ v }}</dd>
        </template>
      </dl>
      <p v-else-if="w.korxona || w.bolim" class="wcard__org">
        {{ [w.bolim, w.korxona].filter(Boolean).join(' · ') }}
      </p>

      <div v-if="single" class="wcard__badges">
        <span class="wcard__badge" :class="w.telegram ? 'is-on' : ''">
          Telegram {{ w.telegram ? '✓' : '✕' }}
        </span>
        <span class="wcard__badge" :class="w.mobil ? 'is-on' : ''">
          {{ $t('aiConversation.card.mobile') }} {{ w.mobil ? '✓' : '✕' }}
        </span>
      </div>
    </div>

    <p v-if="meta.jami > list.length" class="wcard-more">
      {{ $t('aiConversation.card.more', { n: meta.jami - list.length }) }}
    </p>
  </div>
</template>

<style scoped>
  .wcard-wrap {
    display: flex;
    flex-direction: column;
    gap: 8px;
    min-width: min(460px, 100%);
  }
  .wcard-found {
    margin: 0 0 2px;
    font-size: 14px;
    color: var(--color-textColor1);
  }
  .wcard {
    padding: 10px 12px;
    border-radius: 12px;
    background: #fff;
    border: 1px solid #eaecf0;
    transition: border-color 0.15s ease;
  }
  .wcard:hover {
    border-color: #b2ddff;
  }
  /* Bitta xodim: xabarning o'zi karta, ikkinchi ramka kerak emas. */
  .wcard.is-single {
    padding: 0;
    border: 0;
    background: none;
  }
  .wcard-more {
    margin: 2px 0 0;
    font-size: 13px;
    color: var(--color-textColor2);
  }
  .wcard__head {
    display: flex;
    align-items: center;
    gap: 12px;
  }
  .wcard__avatar {
    flex-shrink: 0;
    width: 40px;
    height: 40px;
    border-radius: 50%;
    object-fit: cover;
  }
  .is-single .wcard__avatar {
    width: 52px;
    height: 52px;
  }
  .wcard__avatar--empty {
    display: grid;
    place-items: center;
    font-size: 14px;
    font-weight: 600;
    color: #175cd3;
    background: #d1e9ff;
  }
  .wcard__name {
    margin: 0;
    font-size: 15px;
    font-weight: 600;
    color: var(--color-textColor0);
    line-height: 1.3;
  }
  .wcard__pos {
    margin: 2px 0 0;
    font-size: 13px;
    color: var(--color-textColor2);
    line-height: 1.35;
  }
  .wcard__open {
    flex-shrink: 0;
    display: inline-flex;
    align-items: center;
    gap: 6px;
    padding: 6px 10px;
    border-radius: 8px;
    font-size: 13px;
    font-weight: 500;
    cursor: pointer;
    color: #175cd3;
    background: #eff8ff;
  }
  .wcard__open:hover {
    background: #d1e9ff;
  }
  .wcard__open:focus-visible {
    outline: 2px solid var(--primary-color);
    outline-offset: 2px;
  }
  .wcard__org {
    margin: 6px 0 0 52px;
    font-size: 12px;
    color: var(--color-textColor3);
  }
  .wcard__grid {
    display: grid;
    grid-template-columns: max-content 1fr;
    gap: 6px 16px;
    margin: 14px 0 0;
    padding-top: 12px;
    border-top: 1px solid #eaecf0;
    font-size: 13px;
  }
  .wcard__grid dt {
    color: var(--color-textColor3);
  }
  .wcard__grid dd {
    margin: 0;
    color: var(--color-textColor0);
    font-weight: 500;
  }
  .wcard__badges {
    display: flex;
    gap: 6px;
    margin-top: 12px;
  }
  .wcard__badge {
    font-size: 12px;
    padding: 2px 8px;
    border-radius: 999px;
    background: #f2f4f7;
    color: var(--color-textColor3);
  }
  .wcard__badge.is-on {
    background: #ecfdf3;
    color: #067647;
  }

  @media (max-width: 479.98px) {
    .wcard__open span {
      display: none;
    }
  }

  [data-theme='dark'] .wcard:not(.is-single) {
    background: rgba(255, 255, 255, 0.03);
    border-color: var(--surface-line);
  }
  [data-theme='dark'] .wcard__grid {
    border-color: rgba(255, 255, 255, 0.08);
  }
  [data-theme='dark'] .wcard__open,
  [data-theme='dark'] .wcard__avatar--empty {
    background: rgba(46, 144, 250, 0.16);
    color: #84caff;
  }
  [data-theme='dark'] .wcard__badge {
    background: rgba(255, 255, 255, 0.08);
  }
  [data-theme='dark'] .wcard__badge.is-on {
    background: rgba(18, 183, 106, 0.16);
    color: #75e0a7;
  }
</style>
