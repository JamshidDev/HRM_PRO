<script setup>
  import {
    ArrowCircleRight20Regular,
    Info16Regular,
    CursorClick20Regular,
    Navigation20Regular,
    Edit20Regular,
    TextBulletListLtr20Regular,
    Signature20Regular,
    ChevronDown12Regular
  } from '@vicons/fluent'

  const props = defineProps({
    meta: { type: Object, required: true },
    compact: { type: Boolean, default: false }
  })

  // «Nom» dan keyingi so'z uning turini bildiradi: tugma / maydon / menyu.
  const kindOf = (after) => {
    const a = after.trimStart().toLowerCase()
    if (/^(tugma|кнопк|button)/.test(a)) return 'btn'
    if (/^(maydon|поле|field|qiymat)/.test(a)) return 'field'
    if (/^(menyu|bo.?lim|sahifa|tab|меню|раздел|вкладк)/.test(a)) return 'menu'
    return 'name'
  }

  // Qadam matnini bo'laklarga ajratadi (v-html ishlatilmaydi).
  const tokens = (text) => {
    const parts = String(text || '')
      .split(/(«[^»]+»)/g)
      .filter(Boolean)
    return parts.map((part, i) =>
      part.startsWith('«')
        ? { ui: kindOf(parts[i + 1] || ''), text: part.slice(1, -1) }
        : { ui: null, text: part }
    )
  }

  // Oxiridagi "(...)" izoh alohida kichik qatorga chiqadi.
  const split = (text) => {
    const m = /^(.*?)\s*\(([^()]+)\)\s*\.?$/.exec(String(text || ''))
    return m && m[1].length > 8 ? { main: m[1], hint: m[2] } : { main: text, hint: null }
  }

  // Qadam fe'liga qarab amal ikonkasi.
  const ACTIONS = [
    [/(kiring|o.?ting|oching|menyusi|перейд|открой)/i, Navigation20Regular],
    [/(imzola|подпиш)/i, Signature20Regular],
    [/(tanlang|belgilang|выбер)/i, TextBulletListLtr20Regular],
    [/(to.?ldiring|kiriting|yozing|заполн|введи)/i, Edit20Regular],
    [/(bosing|bosib|нажм)/i, CursorClick20Regular]
  ]
  const steps = computed(() =>
    (props.meta.qadamlar || []).map((raw) => {
      const { main, hint } = split(raw)
      const icon = ACTIONS.find(([re]) => re.test(main))?.[1] || null
      // Ochiladigan ro'yxat belgisi faqat tanlash qadamida.
      return { tokens: tokens(main), hint, icon, select: /(tanlang|выбер)/i.test(main) }
    })
  )

  // "Kadr boshqaruvi → Xodimlar" ko'rinishidagi menyu yo'li.
  const menuPath = computed(() =>
    (props.meta.menyu || '')
      .split(/\s*(?:→|->|>)\s*/)
      .map((x) => x.replace(/[«»]/g, '').trim())
      .filter(Boolean)
  )
  const title = computed(() => props.meta.sarlavha || props.meta.amal?.nomi || '')
</script>

<template>
  <div class="steps-card" :class="compact ? 'is-compact' : ''">
    <div v-if="title" class="steps-card__head">
      <span class="steps-card__title">{{ title }}</span>
      <span class="steps-card__count">{{
        $t('aiConversation.card.steps', { n: steps.length })
      }}</span>
    </div>

    <div v-if="menuPath.length" class="steps-card__path">
      <n-icon size="14" class="text-[#175cd3]"><Navigation20Regular /></n-icon>
      <template v-for="(m, i) in menuPath" :key="i">
        <span class="steps-card__crumb">{{ m }}</span>
        <span v-if="i < menuPath.length - 1" class="steps-card__sep">›</span>
      </template>
    </div>

    <ol class="steps-card__list">
      <li v-for="(step, i) in steps" :key="i" class="steps-card__step">
        <span class="steps-card__num">{{ i + 1 }}</span>
        <div class="steps-card__body">
          <p class="steps-card__text">
            <n-icon v-if="step.icon" size="15" class="steps-card__act">
              <component :is="step.icon" />
            </n-icon>
            <template v-for="(tk, j) in step.tokens" :key="j">
              <span v-if="tk.ui === 'btn'" class="ui-btn">{{ tk.text }}</span>
              <span v-else-if="tk.ui === 'field'" class="ui-field">
                {{ tk.text }}
                <n-icon v-if="step.select" size="10" class="ui-field__chev"><ChevronDown12Regular /></n-icon>
              </span>
              <span v-else-if="tk.ui" class="ui-menu">{{ tk.text }}</span>
              <template v-else>{{ tk.text }}</template>
            </template>
          </p>
          <p v-if="step.hint" class="steps-card__hint">{{ step.hint }}</p>
        </div>
      </li>
    </ol>

    <div v-if="meta.keyin" class="steps-card__next">
      <n-icon size="18" class="shrink-0"><ArrowCircleRight20Regular /></n-icon>
      <p>
        <span class="font-semibold">{{ $t('aiConversation.card.next') }}</span>
        <template v-for="(tk, j) in tokens(meta.keyin)" :key="j">
          <span v-if="tk.ui" class="font-semibold">{{ tk.text }}</span>
          <template v-else>{{ tk.text }}</template>
        </template>
      </p>
    </div>

    <p v-if="meta.eslatma" class="steps-card__note">
      <n-icon size="14" class="shrink-0 mt-[2px]"><Info16Regular /></n-icon>
      {{ meta.eslatma }}
    </p>
  </div>
</template>

<style scoped>
  .steps-card {
    display: flex;
    flex-direction: column;
    gap: 12px;
    min-width: min(460px, 100%);
    color: var(--color-textColor0);
  }
  .steps-card__head {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: 12px;
  }
  .steps-card__title {
    font-size: 16px;
    font-weight: 600;
    line-height: 1.35;
  }
  .is-compact .steps-card__title {
    font-size: 15px;
  }
  .steps-card__count {
    flex-shrink: 0;
    font-size: 12px;
    color: var(--color-textColor3);
  }
  .steps-card__path {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 4px;
  }
  .steps-card__crumb {
    font-size: 12px;
    font-weight: 500;
    padding: 2px 8px;
    border-radius: 6px;
    background: #eff8ff;
    border: 1px solid #d1e9ff;
    color: #175cd3;
  }
  .steps-card__sep {
    color: var(--color-textColor3);
    font-size: 13px;
  }

  /* Vertikal bosqichlar: raqamli doiralar ingichka chiziq bilan bog'langan. */
  .steps-card__list {
    list-style: none;
    margin: 0;
    padding: 0;
  }
  .steps-card__step {
    position: relative;
    display: flex;
    gap: 12px;
    padding-bottom: 12px;
  }
  .steps-card__step:last-child {
    padding-bottom: 0;
  }
  .steps-card__step:not(:last-child)::before {
    content: '';
    position: absolute;
    left: 11px;
    top: 26px;
    bottom: 2px;
    width: 2px;
    border-radius: 1px;
    background: #d1e0ff;
  }
  .steps-card__num {
    flex-shrink: 0;
    width: 24px;
    height: 24px;
    border-radius: 50%;
    display: grid;
    place-items: center;
    font-size: 12px;
    font-weight: 600;
    color: #fff;
    background: #2e90fa;
  }
  .steps-card__body {
    min-width: 0;
    padding-top: 1px;
  }
  .steps-card__text {
    margin: 0;
    font-size: 14px;
    line-height: 1.75;
  }
  .steps-card__act {
    vertical-align: -3px;
    margin-right: 6px;
    color: var(--color-textColor3);
  }
  .steps-card__hint {
    margin: 2px 0 0;
    font-size: 12px;
    line-height: 1.45;
    color: var(--color-textColor3);
  }

  /* Interfeys elementlari ekrandagi ko'rinishiga o'xshatiladi: tugma, maydon, menyu. */
  .ui-btn,
  .ui-field,
  .ui-menu {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    margin: 0 1px;
    padding: 0 8px;
    line-height: 22px;
    font-size: 13px;
    font-weight: 500;
    border-radius: 6px;
    white-space: nowrap;
  }
  .ui-btn {
    color: #fff;
    background: #2e90fa;
    box-shadow: 0 1px 2px rgba(16, 24, 40, 0.12);
  }
  .ui-field {
    color: var(--color-textColor0);
    background: #fff;
    border: 1px solid #d0d5dd;
    border-radius: 6px;
  }
  .ui-field__chev {
    color: var(--color-textColor3);
  }
  .ui-menu {
    color: #175cd3;
    background: #eff8ff;
  }
  .steps-card__next {
    display: flex;
    gap: 8px;
    padding: 10px 12px;
    border-radius: 10px;
    background: #ecfdf3;
    color: #05603a;
    font-size: 13px;
    line-height: 1.5;
  }
  .steps-card__next p {
    margin: 0;
  }
  .steps-card__note {
    display: flex;
    gap: 6px;
    margin: 0;
    font-size: 12px;
    line-height: 1.45;
    color: var(--color-textColor3);
  }

  [data-theme='dark'] .steps-card__crumb {
    background: rgba(46, 144, 250, 0.12);
    border-color: #1849a9;
    color: #84caff;
  }
  [data-theme='dark'] .ui-menu {
    background: rgba(46, 144, 250, 0.16);
    color: #84caff;
  }
  [data-theme='dark'] .ui-field {
    background: transparent;
    border-color: var(--surface-line);
  }
  [data-theme='dark'] .steps-card__step:not(:last-child)::before {
    background: #1849a9;
  }
  [data-theme='dark'] .steps-card__next {
    background: rgba(18, 183, 106, 0.12);
    color: #75e0a7;
  }
</style>
