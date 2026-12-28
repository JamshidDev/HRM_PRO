<script setup>
  // Grafikdagi davrlar: sana oralig'i, reja oyi va ishlatilgan/jami kun.
  import i18n from '@/i18n/index.js'
  import { periodLabel } from './vacationGrant.js'

  const props = defineProps({
    value: { type: Number, default: null },
    periods: { type: Array, required: true },
    loading: { type: Boolean, default: false },
    // To'liq berishda boshlangan davr tanlanmaydi.
    fullOnly: { type: Boolean, default: false },
    status: { type: String, default: undefined }
  })
  defineEmits(['update:value'])
  const { t } = i18n.global

  const options = computed(() =>
    props.periods.map((p) => ({
      value: p.id,
      label: periodLabel(p),
      period: p,
      disabled: props.fullOnly ? p.used > 0 : !p.left
    }))
  )
  const renderPeriod = ({ label, period, disabled }) => {
    if (!period) return label
    return h('div', { class: 'flex items-center gap-2 text-sm' }, [
      h('span', { class: 'w-[160px] shrink-0' }, label),
      // Oy tanlanmagan bo'lsa chiziqcha.
      h('span', { class: 'w-[62px] shrink-0' }, period.month ? t(`commandPage.form_46.months.m${period.month}`) : '—'),
      h(
        'span',
        { class: 'shrink-0', title: t('commandPage.form_46.opt_used_hint') },
        t('commandPage.form_46.opt_used', { used: period.used, all: period.all_days })
      ),
      disabled && period.left
        ? h('span', { class: 'truncate text-xs' }, t('commandPage.vacation.rest_by_part', { n: period.left }))
        : null
    ])
  }
</script>

<template>
  <div class="min-w-0">
    <div class="mb-1 truncate text-xs text-textColor2">{{ $t('commandPage.vacation.period') }}</div>
    <n-select
      :value="value"
      :options="options"
      :render-label="renderPeriod"
      :loading="loading"
      :status="status"
      :placeholder="$t(periods.length || loading ? 'content.choose' : 'commandPage.form_46.no_schedule')"
      @update:value="(v) => $emit('update:value', v)"
    />
  </div>
</template>
