<script setup>
  // Oy almashtirgich: ‹ Dekabr 2026 › — strelka qo'shni oyga o'tkazadi, oy nomi yil va oylar panelini ochadi.
  // Qiymat — 'YYYY-MM' satri. Ko'rinishi UIDayPicker (mode="month") bilan bir xil; forma maydoni uchun o'shani ishlating.
  import dayjs from 'dayjs'
  import { ChevronDown16Filled, ChevronLeft16Filled, ChevronRight16Filled } from '@vicons/fluent'
  import i18n from '@/i18n/index.js'

  const MONTH_KEYS = [
    'january',
    'february',
    'march',
    'april',
    'may',
    'june',
    'july',
    'august',
    'september',
    'october',
    'november',
    'december'
  ]

  const { t } = i18n.global
  const model = defineModel({ type: String, required: true })
  defineProps({ disabled: { type: Boolean, default: false } })

  const show = ref(false)
  const year = ref(dayjs().year())
  const today = ref(dayjs().format('YYYY-MM'))

  // Panel har ochilganda tanlangan oyning yilidan boshlanadi.
  watch(show, (v) => {
    if (!v) return
    year.value = Number(model.value.slice(0, 4))
    today.value = dayjs().format('YYYY-MM')
  })

  const label = (key) => {
    const [y, m] = key.split('-').map(Number)
    return `${t(`month.${MONTH_KEYS[m - 1]}`)} ${y}`
  }
  const months = computed(() =>
    MONTH_KEYS.map((k, i) => ({
      key: `${year.value}-${String(i + 1).padStart(2, '0')}`,
      name: t(`month.${k}`)
    }))
  )
  const step = (n) => {
    model.value = dayjs(`${model.value}-01`).add(n, 'month').format('YYYY-MM')
  }
  const pick = (key) => {
    show.value = false
    if (key !== model.value) model.value = key
  }
</script>

<template>
  <div class="ums" :class="{ 'is-open': show, 'is-disabled': disabled }">
    <button
      type="button"
      class="ums-nav"
      :disabled="disabled"
      :aria-label="$t('dayPicker.prevMonth')"
      @click="step(-1)"
    >
      <n-icon :size="16"><ChevronLeft16Filled /></n-icon>
    </button>
    <n-popover
      v-model:show="show"
      trigger="click"
      placement="bottom"
      class="px-0! py-0!"
      :show-arrow="false"
      :disabled="disabled"
    >
      <template #trigger>
        <button
          type="button"
          class="ums-label"
          aria-haspopup="dialog"
          :aria-expanded="show"
          :disabled="disabled"
        >
          <span aria-live="polite">{{ label(model) }}</span>
          <n-icon :size="12" class="ums-caret"><ChevronDown16Filled /></n-icon>
        </button>
      </template>

      <div class="ums-panel" @keydown.esc.stop="show = false">
        <div class="ums-head">
          <button
            type="button"
            class="ums-nav"
            :aria-label="$t('dayPicker.prevYear')"
            @click="year -= 1"
          >
            <n-icon :size="14"><ChevronLeft16Filled /></n-icon>
          </button>
          <span class="ums-year">{{ year }}</span>
          <button
            type="button"
            class="ums-nav"
            :aria-label="$t('dayPicker.nextYear')"
            @click="year += 1"
          >
            <n-icon :size="14"><ChevronRight16Filled /></n-icon>
          </button>
        </div>
        <div class="ums-grid">
          <button
            v-for="m in months"
            :key="m.key"
            type="button"
            class="ums-month"
            :class="{ 'is-selected': m.key === model, 'is-today': m.key === today }"
            :aria-pressed="m.key === model"
            :aria-current="m.key === today ? 'date' : undefined"
            @click="pick(m.key)"
          >
            {{ m.name }}
          </button>
        </div>
        <button
          type="button"
          class="ums-today"
          :class="{ 'is-active': model === today }"
          @click="pick(today)"
        >
          <span>{{ $t('dayPicker.currentMonth') }}</span>
          <span class="ums-hint">{{ label(today) }}</span>
        </button>
      </div>
    </n-popover>
    <button
      type="button"
      class="ums-nav"
      :disabled="disabled"
      :aria-label="$t('dayPicker.nextMonth')"
      @click="step(1)"
    >
      <n-icon :size="16"><ChevronRight16Filled /></n-icon>
    </button>
  </div>
</template>

<style scoped>
  /* Maydon — input va UIDayPicker bilan bir xil fon, hoshiya va fokus. */
  .ums {
    display: inline-flex;
    flex: none;
    align-items: center;
    gap: 2px;
    height: 34px;
    padding: 0 2px;
    border: 1px solid var(--input-border);
    border-radius: 10px;
    background: var(--input-fill);
    transition:
      border-color 0.2s,
      background-color 0.2s,
      box-shadow 0.2s;
  }
  .ums:hover {
    border-color: var(--input-border-hover);
  }
  .ums.is-open {
    border-color: var(--primary-color);
    background: var(--input-fill-focus);
    box-shadow: 0 0 0 3px var(--input-ring);
  }
  .ums.is-disabled {
    opacity: 0.6;
  }
  .ums button,
  .ums-panel button {
    border: 0;
    background: transparent;
    font: inherit;
    cursor: pointer;
    transition:
      background-color 0.15s,
      color 0.15s;
  }
  .ums button:disabled {
    cursor: not-allowed;
  }
  .ums button:focus-visible,
  .ums-panel button:focus-visible {
    outline: 2px solid var(--primary-color);
    outline-offset: -2px;
  }
  .ums .ums-nav,
  .ums-panel .ums-nav {
    display: grid;
    flex: none;
    place-items: center;
    width: 28px;
    height: 28px;
    border-radius: 8px;
    color: var(--textColor1);
  }
  .ums .ums-label {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 4px;
    min-width: 122px;
    height: 28px;
    padding: 0 6px;
    border-radius: 8px;
    color: var(--textColor0);
    font-size: 14px;
    font-weight: 600;
    white-space: nowrap;
  }
  .ums-caret {
    color: var(--textColor3);
    transition: transform 0.2s;
  }
  .is-open .ums-caret {
    transform: rotate(180deg);
  }
  .ums button:not(:disabled):hover,
  .ums-panel .ums-nav:hover,
  .ums-panel .ums-month:hover {
    background: color-mix(in srgb, var(--primary-color) 8%, transparent);
    color: var(--primary-color);
  }

  .ums-panel {
    width: 224px;
    padding: 6px;
  }
  .ums-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: 2px;
  }
  .ums-year {
    color: var(--textColor0);
    font-size: 14px;
    font-weight: 700;
    font-variant-numeric: tabular-nums;
  }
  .ums-grid {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 2px;
  }
  .ums-panel .ums-month {
    position: relative;
    height: 32px;
    border-radius: 8px;
    color: var(--textColor0);
    font-size: 13px;
    font-weight: 600;
  }
  .ums-panel .ums-month.is-selected {
    background: color-mix(in srgb, var(--primary-color) 13%, transparent);
    color: var(--primary-color);
  }
  /* Joriy oy — ostida nuqta (UIDayPicker'dagi «bugun» kabi). */
  .ums-month.is-today::after {
    content: '';
    position: absolute;
    bottom: 3px;
    left: 50%;
    width: 4px;
    height: 4px;
    margin-left: -2px;
    border-radius: 50%;
    background: var(--primary-color);
  }
  .ums-panel .ums-today {
    display: flex;
    align-items: center;
    justify-content: space-between;
    width: 100%;
    height: 32px;
    margin-top: 6px;
    padding: 0 10px;
    border: 1px solid var(--input-border);
    border-radius: 8px;
    background: var(--input-fill);
    color: var(--textColor0);
    font-size: 13px;
    font-weight: 600;
  }
  .ums-panel .ums-today:hover {
    border-color: var(--input-border-hover);
  }
  .ums-hint {
    color: var(--textColor3);
    font-size: 12px;
    font-weight: 400;
  }
  .ums-panel .ums-today.is-active {
    border-color: var(--primary-color);
    background: color-mix(in srgb, var(--primary-color) 10%, transparent);
    color: var(--primary-color);
  }
  .is-active .ums-hint {
    color: inherit;
  }
</style>
