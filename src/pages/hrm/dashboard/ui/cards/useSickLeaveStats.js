// Kasallik varaqalari ko'rsatkichlari — karta va oyna uchun umumiy.
import i18n from '@/i18n/index.js'
import { toCount } from '../../format.js'

export const useSickLeaveStats = (data) => {
  const { t } = i18n.global
  return computed(() => {
    const sm = data.value?.summary || {}
    const year = data.value?.year ?? new Date().getFullYear()
    return [
      {
        key: 'open',
        status: 'open',
        label: t('dashboardPage.sickLeave.open'),
        value: toCount(sm.open ?? 0),
        token: '--fig-icon-red',
        cls: 'text-fig-text-primary'
      },
      {
        key: 'expiring',
        status: 'expiring',
        label: t('dashboardPage.sickLeave.expiring'),
        value: toCount(sm.expiring ?? 0),
        token: '--fig-icon-orange',
        cls: 'sl-orange-text'
      },
      {
        key: 'closed',
        label: t('dashboardPage.sickLeave.closedYear', { year }),
        value: toCount(sm.closed_year ?? 0),
        token: '--fig-icon-green',
        cls: 'text-fig-text-primary'
      },
      {
        key: 'unexcused',
        label: t('dashboardPage.sickLeave.unexcusedYear'),
        value: toCount(sm.unexcused_year ?? 0),
        token: '--fig-neutral-300',
        cls: 'text-fig-text-primary'
      }
    ]
  })
}
