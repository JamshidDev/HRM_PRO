import i18n from '@/i18n/index.js'

const { t } = i18n.global

const startOfDay = (v) => new Date(v).setHours(0, 0, 0, 0)

// Tugash sanasi boshlanish sanasidan oldinmi (soat hisobga olinmaydi).
export const isBeforeDay = (to, from) => Boolean(to && from) && startOfDay(to) < startOfDay(from)

export const periodInvalidText = () => t('commandPage.form_87.period_invalid')

// Kalendar oldingi kunlarni yopadi, lekin boshlanish sanasi KEYIN o'zgartirilsa davr teskari
// bo'lib qoladi — shuning uchun saqlashda ham tekshiriladi.
export const withDateOrder = (rules, getFrom) => ({
  ...rules,
  to: [
    rules.to,
    {
      type: 'number',
      validator: (_r, v) => !isBeforeDay(v, getFrom()),
      message: periodInvalidText(),
      trigger: ['change', 'blur']
    }
  ]
})
