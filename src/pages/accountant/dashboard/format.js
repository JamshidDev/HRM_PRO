import Utils from '@/utils/Utils.js'
import i18n from '@/i18n/index.js'

/**
 * Maketda barcha summalar mln da va bo'sh joy bilan ajratib beriladi:
 * `28152000000` → `28 152`.
 */
export const toMln = (value) =>
  Utils.formatNumberToMoney(Math.round(Number(value || 0) / 1_000_000)) || '0'

/** Maketdagi vergulli foiz: `-3.24` → `-3,2`, `17.4` → `+17,4`. */
export const toPercent = (value) => {
  // Avval yaxlitlanadi: -0,04 → «0,0» (ishorasiz), «-0,0» chiqmaydi.
  const rounded = Math.round(Number(value || 0) * 10) / 10
  const sign = rounded > 0 ? '+' : rounded < 0 ? '-' : ''
  return `${sign}${Math.abs(rounded).toFixed(1).replace('.', ',')}`
}

/** Sahifa ochilgandagi «jonli» effekt davomiyligi (ms): raqamlar sanalishi, ustunlar, halqa, chiziqlar. */
export const ANIM_MS = 1600

const MONTHS = [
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

/**
 * Backend oy yorlig'i `2026-07` → «Iyul 2026» (`withYear: false` → «Iyul»).
 * Nomlar render paytida i18n dan olinadi — til almashsa ham yangilanadi.
 */
export const monthName = (label, withYear = true) => {
  const [y, m] = String(label || '').split('-')
  const key = MONTHS[Number(m) - 1]
  if (!key) return label
  const name = i18n.global.t(`month.${key}`)
  return withYear ? `${name} ${y}` : name
}
