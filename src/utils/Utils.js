import dayjs from 'dayjs'
import { v4 as uuidv4 } from 'uuid'
import { AppPaths } from '@/utils/AppPaths.js'
import i18n from '@/i18n/index.js'
import { useAppSetting } from '@/utils/AppSetting.js'
import { useDebounceFn } from '@vueuse/core'
const { t } = i18n.global
import numeral from 'numeral'

const lang = localStorage.getItem(useAppSetting.languageKey) || useAppSetting.defaultLanguage
i18n.global.locale = lang

const fileToBase64 = (file) => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.readAsDataURL(file)
    reader.onload = () => resolve(reader.result)
    reader.onerror = (error) => reject(error)
  })
}

export const generateUUIDKey = uuidv4

/**
 * Ro'yxatlarda shaxsiy ma'lumotni niqoblash (QA-50). Faqat ko'rinish uchun — haqiqiy himoya backend'da
 * (to'liq qiymat baribir javobda keladi). Tahrirlash formasi to'liq qiymat bilan ishlaydi.
 */
// JSHSHIR: 30310012345678 → 3031******5678
const maskPin = (value) => {
  const v = String(value ?? '').trim()
  if (!v) return ''
  if (v.length <= 8) return v
  return `${v.slice(0, 4)}${'*'.repeat(v.length - 8)}${v.slice(-4)}`
}
// Pasport: AB1234567 → AB*****67 (seriya harflari va oxirgi 2 raqam)
const maskPassport = (value) => {
  const v = String(value ?? '').trim()
  if (!v) return ''
  // Backend allaqachon maskalagan — qayta maskalanmaydi (seriyasiz pasportda raqam yo'qolardi).
  if (v.includes('*')) return v
  const series = (v.match(/^[A-Za-zА-Яа-яЎўҚқҒғҲҳ]+/) || [''])[0]
  const digits = v.slice(series.length)
  if (digits.length <= 2) return v
  return `${series}${'*'.repeat(digits.length - 2)}${digits.slice(-2)}`
}
// Manzil: faqat birinchi qism (viloyat) — «Qoraqalpog'iston Respublikasi, …»
const maskAddress = (value) => {
  const v = String(value ?? '').trim()
  if (!v) return ''
  const cut = v.indexOf(',')
  return cut > 0 ? `${v.slice(0, cut)}, …` : v.length > 16 ? `${v.slice(0, 16)}…` : v
}

const onlyAllowNumber = (value) => !value || /^\d+$/.test(value)

// Backend maskalagan qiymat (`*` bor) — to'liq qiymat emas, yozuvga yuborilmaydi.
const isMasked = (value) => String(value ?? '').includes('*')

// Masklangan JSHSHIR ("1234-5678-9012-34") → raqamli qiymat (12345678901234) yoki null.
const unmaskPin = (value) => {
  if (value === null || value === undefined || value === '' || isMasked(value)) return null
  const digits = String(value).replace(/\D/g, '')
  return digits ? Number(digits) : null
}

// Raqamli JSHSHIR (12345678901234) → masklangan ko'rinish ("1234-5678-9012-34"). Bo'sh → ''.
const formatPin = (value) => {
  if (value === null || value === undefined || value === '') return ''
  const d = String(value).replace(/[^\d*]/g, '')
  if (!d) return ''
  // Maskali qiymat standart ko'rinishda (`**********0059`) qoladi.
  if (d.includes('*')) return d
  const parts = [d.slice(0, 4), d.slice(4, 8), d.slice(8, 12), d.slice(12, 14)]
  return parts.filter(Boolean).join('-')
}

const getMyLocation = () => {
  return new Promise((resolve, reject) => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition((position) => {
        resolve({
          lat: position.coords.latitude,
          long: position.coords.longitude
        })
      })
    } else {
      console.warn('Geolocation is not supported')
      reject(null)
    }
  })
}

// Filtr sanasi → so'rov parametrlari: kun (son) — `key`, davr ([ms, ms]) — `key_from` / `key_to`.
const dateRangeParams = (value, key = 'created') => {
  if (Array.isArray(value)) {
    return { [key]: undefined, [`${key}_from`]: timeToZone(value[0]) ?? undefined, [`${key}_to`]: timeToZone(value[1]) ?? undefined }
  }
  return { [key]: timeToZone(value) ?? undefined, [`${key}_from`]: undefined, [`${key}_to`]: undefined }
}

const timeToZone = (time) => {
  if (time === null || time === undefined) return null
  // `dayjs('')` yoki yaroqsiz qiymat `.format()` da tom ma'noda "Invalid Date"
  // satrini qaytaradi — u payload'ga tushib, backend `date` ustuniga yozganda
  // Postgres yiqiladi. Yaroqsiz sana = qiymat yo'q.
  const d = dayjs(time)
  return d.isValid() ? d.format('YYYY-MM-DD') : null
}

const timeWithMonth = (time) => {
  return time ? dayjs(time).format('YYYY.MM.DD HH:mm:ss') : null
}

const timeHHMMWithMonth = (time) => {
  return time ? dayjs(time).format('YYYY.MM.DD HH:mm') : null
}

// Uzluksiz staj: boshlangan sanadan bugungacha to'liq yil + to'liq oy (kun hisobga olinmaydi).
const experienceSince = (start) => {
  if (!start) return null
  const s = new Date(start)
  if (Number.isNaN(s.getTime())) return null
  const now = new Date()
  let months = (now.getFullYear() - s.getFullYear()) * 12 + (now.getMonth() - s.getMonth())
  if (now.getDate() < s.getDate()) months -= 1
  months = Math.max(0, months)
  return { year: Math.trunc(months / 12), month: months % 12 }
}

/**
 * Ekranda ko'rsatish uchun yagona sana-vaqt formati: `DD.MM.YYYY HH:mm:ss` / `DD.MM.YYYY HH:mm` (QA-47).
 * `timeWithMonth` / `timeHHMMWithMonth` (YYYY.MM.DD) API parametrlarida ham ishlatiladi — ularga tegilmaydi.
 */
const dateTimeLabel = (time) => (time ? dayjs(time).format('DD.MM.YYYY HH:mm:ss') : null)
const dateTimeShortLabel = (time) => (time ? dayjs(time).format('DD.MM.YYYY HH:mm') : null)

const timeOnlyDate = (time) => {
  return time ? dayjs(time).format('DD.MM.YYYY') : null
}

const timeOnlyHour = (time) => {
  return time ? dayjs(time).format('HH:mm') : null
}
const timeOnlySecond = (time) => {
  return time ? dayjs(time).format('HH:mm:ss') : null
}
const timeOnlyYear = (time) => {
  return time ? dayjs(time).format('YYYY') : null
}

const datePickerFormatter = (time) => {
  return time === null || time === undefined ? null : new Date(time).getTime()
}

const timePickerFormatter = (time) => {
  if (!time) return null
  let date = new Date()
  let [hour, min] = time.toString().split(':')
  date.setHours(Number(hour), Number(min), 0)
  return date.getTime()
}

const timeOnlyMonth = (time) => {
  return time ? dayjs(time).format('M') : null
}

const safeBase64Encode = (str) => {
  const utf8Bytes = new TextEncoder().encode(str)
  let binary = ''
  for (let byte of utf8Bytes) {
    binary += String.fromCharCode(byte)
  }
  return binary
}


const noAvailableImage = '/no-picture.png'

const onImgError = (e) => {
  const el = e?.target
  if (el && !el.dataset.fallbackApplied) {
    el.dataset.fallbackApplied = '1'
    el.src = noAvailableImage
  }
}

const fileNameFromUrl = (url) => {
  // Fayl biriktirilmagan yozuvda url null — tahrirlash formasi ochilmay qolardi.
  return String(url || '').split('/').pop()?.split('?')[0].split('#')[0] || ''
}

const formatNumberToMoney = (num) => {
  if (!num) return
  return num.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ')
}

/**
 * Ikki davr ko'rsatkichini solishtiradi.
 * @returns {{diff: number, percent: number|null, dir: 'up'|'down'|'flat'}|null}
 *   `null` — solishtirish uchun ma'lumot yetarli emas.
 */
const compareDelta = (cur, prev) => {
  if (cur === null || cur === undefined || prev === null || prev === undefined) return null
  const current = Number(cur)
  const previous = Number(prev)
  if (Number.isNaN(current) || Number.isNaN(previous)) return null
  const diff = current - previous
  return {
    diff,
    percent: previous ? (diff / previous) * 100 : null,
    dir: diff > 0 ? 'up' : diff < 0 ? 'down' : 'flat'
  }
}

/**
 * `[{date, count}]` ro'yxatidan eng oxirgi sanadagi `count` ni qaytaradi.
 * Massiv tartibiga bog'liq emas — backend yangidan eskiga yoki aksincha
 * qaytarishidan qat'i nazar bir xil natija beradi.
 */
const latestByDate = (list) => {
  if (!Array.isArray(list) || list.length === 0) return 0
  const latest = list.reduce((acc, v) => (!acc || v.date > acc.date ? v : acc), null)
  return latest?.count || 0
}

const sumFormat = (v) => {
  // if(isNaN(v)) return v
  return numeral(v).format('0 0.00')
}
const routePathMaker = (mainPath) => `${AppPaths.Admin}${mainPath}`
const routeHrmPathMaker = (mainPath) => `${AppPaths.Hrm}${mainPath}`
const routeLmsPathMaker = (mainPath) => `${AppPaths.Lms}${mainPath}`
const routeAccountantPathMaker = (mainPath) => `${AppPaths.Accountant}${mainPath}`
const routeHospitalPathMaker = (mainPath) => `${AppPaths.Hospital}${mainPath}`
const routeAttestationPathMaker = (mainPath) => `${AppPaths.Attestation}${mainPath}`
const routeTurnstilePathMaker = (mainPath) => `${AppPaths.Turnstile}${mainPath}`
const routeChatPathMaker = (mainPath) => `${AppPaths.Chat}${mainPath}`
const routeExtraPathMaker = (mainPath) => `${AppPaths.Extra}${mainPath}`
const routeDocFlowPathMaker = (mainPath) => `${AppPaths.DocFlow}${mainPath}`

// Bosh harf: qo'sh harflar (Sh, Ch, Yu, O', G') to'liq olinadi — backend short-fio bilan bir xil.
const nameInitial = (name) => {
  const s = String(name ?? '').trim()
  if (!s) return ''
  const m = s.match(/^(sh|ch|yu|[og][‘’'ʻʼ`])/i)
  const head = m ? m[0] : s[0]
  return head[0].toUpperCase() + head.slice(1).toLowerCase().replace(/[’'ʻʼ`]/, '‘')
}

// «Familiya I.O.» — Raximov J.Sh.; otasining ismi bo'lmasa Raximov J.
const shortFio = (lastName, firstName, middleName) => {
  const letters = [firstName, middleName]
    .map(nameInitial)
    .filter(Boolean)
    .map((l) => `${l}.`)
    .join('')
  return [lastName, letters].filter(Boolean).join(' ')
}
// «Ko'rish» oynasi sarlavhasi: «№12 — Mehnat shartnomasi» (raqam bo'lmasa faqat turi). Fayl nomi UUID
// bo'lgani uchun ochuvchi sahifa sarlavhani ro'yxat qatoridan beradi (DAS-14196, DAS-15967).
const documentTitle = (number, typeName) =>
  [number ? `№${number}` : null, typeName].filter(Boolean).join(' — ') || undefined
const routeTimesheetPathMaker = (mainPath) => `${AppPaths.TimeSheet}${mainPath}`

const documentModels = {
  contract: 'contracts',
  command: 'commands',
  adContract: 'contract-additional',
  documents: 'documents',
  workerApplication: 'worker-application',
  timesheet: 'timesheet',
  vacationSchedule: 'vacation-schedule',
  lmsCertificate: 'lms-certificate',
  med: 'med',
  staffingApprove: 'staffing-approve',
  report: 'report'
}
const copyToClipboard = async (text, callback) => {
  try {
    await navigator.clipboard.writeText(text)
    callback?.()
  } catch (err) {
    console.warn(err)
    $Toast.error(t('message.unExpectedError'))
  }
}
const convertFromUrlToQuery = (url, status = 0) => {
  if (!url) return url
  const query = url.split('?')[1]
  return `${window.location.origin}${AppPaths.DocumentViewer}/${status}?${query}`
}
const methodTypes = {
  PUT: 'put',
  DELETE: 'delete',
  POST: 'post',
  GET: 'get'
}
const ActionTypes = {
  open: 'open',
  attachment: 'attachment',
  view: 'view',
  edit: 'edit',
  // Tahrirlash v2 — docx-editor.dev (brauzer ichida DOCX tahriri).
  editV2: 'editV2',
  download: 'download',
  delete: 'delete',
  timesheet: 'timesheet',
  verifier: 'verifier',
  close: 'close',
  confirm: 'confirm',
  finish: 'finish',
  send: 'send',
  applications: 'applications'
}
// «Familiya Ism Sharif» — bo'sh qismlar tashlab ketiladi (aks holda maydonda «undefined undefined» chiqadi).
const combineFullName = (user) => {
  if (!user) return
  return [user.last_name, user.first_name, user.middle_name].filter(Boolean).join(' ')
}
const monthList = [
  {
    name: t('month.january'),
    key: '01',
    id: 1
  },
  {
    name: t('month.february'),
    key: '02',
    id: 2
  },
  {
    name: t('month.march'),
    key: '03',
    id: 3
  },
  {
    name: t('month.april'),
    key: '04',
    id: 4
  },
  {
    name: t('month.may'),
    key: '05',
    id: 5
  },
  {
    name: t('month.june'),
    key: '06',
    id: 6
  },
  {
    name: t('month.july'),
    key: '07',
    id: 7
  },
  {
    name: t('month.august'),
    key: '08',
    id: 8
  },
  {
    name: t('month.september'),
    key: '09',
    id: 9
  },
  {
    name: t('month.october'),
    key: '10',
    id: 10
  },
  {
    name: t('month.november'),
    key: '11',
    id: 11
  },
  {
    name: t('month.december'),
    key: '12',
    id: 12
  }
]
const yearList = [
  {
    name: '2023',
    key: '2023',
    id: 2023
  },
  {
    name: '2024',
    key: '2024',
    id: 2024
  },
  {
    name: '2025',
    key: '2025',
    id: 2025
  },
  {
    name: '2026',
    key: '2026',
    id: 2026
  },
  {
    name: '2027',
    key: '2027',
    id: 2027
  }
]
// Oy nomi chaqirilgan paytda tarjima qilinadi (monthList.name import paytida
// qotib qoladi, til almashtirilganda o'zgarmaydi).
const MONTH_I18N_KEYS = [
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
const monthNameByIndex = (n) => {
  const key = MONTH_I18N_KEYS[n - 1]
  return key ? t(`month.${key}`) : undefined
}
const getMonthNameById = (id) => {
  return monthList.some((v) => v.id === id) ? monthNameByIndex(id) : undefined
}
const getMonthNameByKey = (key) => {
  const item = monthList.find((v) => v.key === key)
  return item ? monthNameByIndex(item.id) : undefined
}

const dayMonthYearLabel = (time) => {
  return time
    ? `${dayjs(time).format('DD')}-${getMonthNameById(dayjs(time).month() + 1)} ${dayjs(time).format('YYYY')}`
    : null
}

const maskText = (text, start, end, sign = '*') => {
  const str = text.toString()
  if (str.length <= start + end) return str
  let startText = str.slice(0, start)
  let endText = str.slice(-end)
  let masked = sign.repeat(str.length - (start + end))
  return startText + masked + endText
}
const viewerStatus = {
  signatureDocument: 'document-signature'
}

const debouncedFn = useDebounceFn(
  (callback) => {
    callback?.()
  },
  1000,
  { maxWait: 5000 }
)

// Xodim tanlash ro'yxatida lavozimni ajratish: «O'rindosh · Stavka: 0,5».
const positionMeta = (v) =>
  [
    v?.type_short,
    v?.rate != null ? `${t('documentPage.form.rate')}: ${String(v.rate).replace('.', ',')}` : null
  ]
    .filter(Boolean)
    .join(' · ')

const colorTypes = {
  info: 'Info',
  warning: 'Warning',
  error: 'Error',
  success: 'Success',
  dark: 'Dark',
  secondary: 'Secondary',
  primary: 'Primary'
}

const blobFileDownload = (file, contentType, fileName) => {
  try {
    const blob = new Blob([file], { type: contentType })
    const link = document.createElement('a')
    link.href = window.URL.createObjectURL(blob)
    link.setAttribute('download', fileName)
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
  } catch (e) {
    console.log(e)
  }
}

const downloadFileByUrl = (url, target) => {
  const link = document.createElement('a')
  link.href = url
  link.setAttribute('download', 'file')
  if (target) {
    link.target = target
  }
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
}

const checkRequestBody = (body) => {
  if (body) {
    for (let key in body) {
      if (body[key] === '' || body[key] === null || body[key]?.length === 0) {
        delete body[key]
      }
    }
  }
}

// Ko'rsatish uchun telefon: "90*****67" / "99890*****67" → "+998 90 ***-**-67" (to'liq raqam ham shu shaklda).
const formatPhoneDisplay = (phone) => {
  const raw = String(phone ?? '').trim()
  let d = raw.replace(/[^\d*]/g, '')
  if (d.length === 12 && d.startsWith('998')) d = d.slice(3)
  if (d.length !== 9) return raw
  if (d.includes('*')) return d
  return `+998 ${d.slice(0, 2)} ${d.slice(2, 5)}-${d.slice(5, 7)}-${d.slice(7)}`
}

function formatPhoneWithMask(phone, mask) {
  let digits = phone?.toString()?.replace(/[^\d*]/g, '') ?? ''

  // Maskali telefon standart ko'rinishda (`90*****67`) qoladi.
  if (digits.includes('*')) return digits.length === 12 && digits.startsWith('998') ? digits.slice(3) : digits

  if (!mask || !mask.includes('#')) {
    return "Iltimos, to'g'ri maska kiriting (# belgisi bo'lishi kerak)"
  }

  const maskDigitCount = (mask.match(/#/g) || []).length
  // "998" prefiksli qiymat 9 xonali maskaga — prefiks tashlanadi.
  if (digits.length === maskDigitCount + 3 && digits.startsWith('998')) digits = digits.slice(3)

  let result = mask
  let digitIndex = 0

  while (result.includes('#') && digitIndex < digits.length) {
    result = result.replace('#', digits[digitIndex])
    digitIndex++
  }

  if (result.includes('#')) {
    const parts = result.split('#')
    result = parts[0]

    for (let i = 1; i < parts.length; i++) {
      if (i <= digitIndex) {
        result += parts[i]
      }
    }
  }

  if (digits.length > maskDigitCount) {
    const limitedDigits = digits.slice(0, maskDigitCount)
    return formatPhoneWithMask(limitedDigits, mask)
  }

  return result.trim()
}

const documentStatus = {
  null: {
    id: 2,
    name: t('enum.noCreated')
  },
  1: {
    id: 2,
    name: t('enum.noCreated')
  },
  2: {
    id: 1,
    name: t('enum.working')
  },
  // 15 = UIStatus «DocumentReady» (ko'k) — yashil «Tasdiqlangan» bilan bir xil ko'rinmasin.
  3: {
    id: 15,
    name: t('enum.done')
  },
  // «Xatolik» — standart xato chipi (8, ⚠ doira); 4 = «Rad etilgan» bilan bir xil ko'rinmasin.
  4: {
    id: 8,
    name: t('enum.bug')
  }
}

const formatToMLN = (num, index = 0) => {
  if (!num) return 0
  return (num / 1000000).toFixed(index)
}

const disablePasteDate = (v, date) => {
  if (!date) return false
  return v < date
}

const startWorkTime = [
  {
    name: '09:30',
    id: '09:30'
  },
  {
    name: '09:00',
    id: '09:00'
  },
  {
    name: '08:30',
    id: '08:30'
  },
  {
    name: '08:00',
    id: '08:00'
  }
]

const useDebounce = (fn, delay = 1000) => {
  let timer
  return (...args) => {
    clearTimeout(timer)
    timer = setTimeout(() => {
      fn(...args)
    }, delay)
  }
}

const getMonthRange = (year, month) => {
  const start = new Date(year, month - 1, 1)
  const end = new Date(year, month, 0)
  function format(d) {
    const yyyy = d.getFullYear()
    const mm = String(d.getMonth() + 1).padStart(2, '0')
    const dd = String(d.getDate()).padStart(2, '0')
    return `${yyyy}-${mm}-${dd}`
  }
  return { start_date: format(start), end_date: format(end) }
}

// Time validation functions
const validateTime = (time) => {
  if (!time || time.length !== 5) return false
  const timeRegex = /^([0-1]?[0-9]|2[0-3]):([0-5][0-9])$/
  return timeRegex.test(time)
}

const isValidTimeChar = (char, currentValue, position) => {
  if (char === '' || char === null) return true
  if (!/[\d:]/.test(char)) return false

  if (position === 0) return /[0-2]/.test(char)
  if (position === 1) {
    const firstDigit = currentValue[0]
    return firstDigit === '2' ? /[0-3]/.test(char) : /[0-9]/.test(char)
  }
  if (position === 2) return char === ':'
  if (position === 3) return /[0-5]/.test(char)
  if (position === 4) return /[0-9]/.test(char)

  return false
}

const handleTimeKeydown = (event) => {
  const input = event.target
  const currentValue = input.value
  const cursorPosition = input.selectionStart
  const key = event.key

  if (['Backspace', 'Delete', 'ArrowLeft', 'ArrowRight', 'Tab', 'Enter'].includes(key)) {
    return true
  }

  if (!isValidTimeChar(key, currentValue, cursorPosition)) {
    event.preventDefault()
    return false
  }

  return true
}

export default {
  maskPin,
  maskPassport,
  maskAddress,
  getMonthRange,
  useDebounce,
  formatToMLN,
  startWorkTime,
  disablePasteDate,
  fileToBase64,
  onlyAllowNumber,
  unmaskPin,
  formatPin,
  isMasked,
  formatPhoneDisplay,
  getMyLocation,
  timeToZone,
  dateRangeParams,
  timeWithMonth,
  dateTimeLabel,
  dateTimeShortLabel,
  timeOnlyDate,
  experienceSince,
  timeOnlyHour,
  timeOnlySecond,
  timeOnlyMonth,
  datePickerFormatter,
  timePickerFormatter,
  noAvailableImage,
  onImgError,
  routePathMaker,
  routeHrmPathMaker,
  routeLmsPathMaker,
  routeChatPathMaker,
  routeAttestationPathMaker,
  routeDocFlowPathMaker,
  routeTurnstilePathMaker,
  routeAccountantPathMaker,
  routeHospitalPathMaker,
  routeExtraPathMaker,
  fileNameFromUrl,
  documentModels,
  documentTitle,
  copyToClipboard,
  ActionTypes,
  timeOnlyYear,
  combineFullName,
  monthList,
  yearList,
  getMonthNameById,
  getMonthNameByKey,
  dayMonthYearLabel,
  maskText,
  convertFromUrlToQuery,
  viewerStatus,
  methodTypes,
  routeTimesheetPathMaker,
  formatNumberToMoney,
  compareDelta,
  latestByDate,
  debouncedFn,
  colorTypes,
  positionMeta,
  blobFileDownload,
  downloadFileByUrl,
  checkRequestBody,
  formatPhoneWithMask,
  documentStatus,
  safeBase64Encode,
  sumFormat,
  validateTime,
  isValidTimeChar,
  handleTimeKeydown,
  timeHHMMWithMonth,
  shortFio
}
