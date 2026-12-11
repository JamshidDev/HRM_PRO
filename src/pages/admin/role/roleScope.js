// Rol doirasi: kesim (korxona | bo'linma) + doira turi; API bilan moslash shu yerda.

import { PERMISSION_GROUPS } from '@/utils/permissionGroups.js'

export const SCOPE_LEVELS = ['organization', 'department']

// Kesim bo'yicha ruxsat etilgan doira turlari (birinchisi — standart).
export const SCOPE_TYPES = {
  organization: ['single', 'subtree', 'all'],
  department: ['selected', 'timesheet']
}

export const defaultScopeType = (level) => SCOPE_TYPES[level]?.[0] ?? null

// Forma doira turi → roles.scope_type (bo'linma turlarida yo'q).
export const DB_SCOPE = { single: 'local', subtree: 'tree', all: 'global' }

// Faqat Admin beradigan doiralar.
export const isAdminOnlyScope = (level, type) =>
  level === 'organization' && (type === 'all' || type === 'subtree')

// Bo'linma kesimida ruxsat etilgan guruh prefikslari (backend `dept_scoped` kelguncha).
// Manba: NestJS'da bo'linma doirasini qo'llaydigan endpoint'lar + menyu/modul-kirish slug'lari (2026-11-20 tahlili).
export const DEPT_SCOPED_PREFIXES = new Set([
  'confirmation',
  'confirmation-commands',
  'confirmation-contract-additional',
  'confirmation-contracts',
  'confirmation-lms-certificate',
  'confirmation-staffing-approval',
  'confirmation-table',
  'confirmation-worker-applications',
  'educations-structure-menu',
  'extra',
  'hr',
  'hr-archive',
  'hr-business-trip',
  'hr-certificates',
  'hr-commands',
  'hr-contract-additional',
  'hr-contracts',
  'hr-dashboard',
  'hr-departments',
  'hr-discips',
  'hr-edu-plans',
  'hr-incentives',
  'hr-med',
  'hr-positions',
  'hr-report',
  'hr-table-workers',
  'hr-users',
  'hr-vacation-schedule',
  'hr-vacations',
  'hr-worker-applications',
  'hr-workers',
  'profile-activity',
  'turnstile',
  'turnstile-access-levels',
  'turnstile-dashboard',
  'turnstile-hik-central-job',
  'turnstile-hik-central-tg-user',
  'turnstile-hik-central-workers',
  'turnstile-schedule',
  'turnstile-sheets',
  'turnstile-work-duration',
  'useful',
  'mobile-services'
])

export const isDeptScopedGroup = (prefix) => DEPT_SCOPED_PREFIXES.has(prefix)

// Ruxsat slug'i → guruh prefiksi (sanctum guruhlari bo'yicha).
const SLUG_PREFIX = new Map()
const SANCTUM_PREFIXES = []
for (const mod of PERMISSION_GROUPS) {
  if ((mod.guard ?? 'sanctum') !== 'sanctum') continue
  for (const g of mod.groups) {
    SANCTUM_PREFIXES.push(g.prefix)
    for (const s of [g.prefix, `${g.prefix}-read`, `${g.prefix}-write`, `${g.prefix}-delete`])
      if (!SLUG_PREFIX.has(s)) SLUG_PREFIX.set(s, g.prefix)
    for (const a of g.actions ?? []) if (!SLUG_PREFIX.has(a.slug)) SLUG_PREFIX.set(a.slug, g.prefix)
  }
}
SANCTUM_PREFIXES.sort((a, b) => b.length - a.length)

export function permissionGroupPrefix(slug) {
  if (SLUG_PREFIX.has(slug)) return SLUG_PREFIX.get(slug)
  return SANCTUM_PREFIXES.find((p) => slug.startsWith(`${p}-`)) ?? null
}

// Bo'linma doirasi turi → backend ruxsati; kesim/tur bilan avtomatik boshqariladi.
export const DEPT_SCOPE_PERMISSIONS = { selected: 'scope-departments', timesheet: 'scope-timesheet-departments' }
const DEPT_SCOPE_NAMES = Object.values(DEPT_SCOPE_PERMISSIONS)

// Guruhga tushmagan ruxsat ham bo'linma kesimida ruxsat etilmaydi (xavfsiz tomon).
export const isDeptScopedPermission = (slug) => {
  if (DEPT_SCOPE_NAMES.includes(slug)) return true
  const prefix = permissionGroupPrefix(slug)
  return prefix != null && isDeptScopedGroup(prefix)
}

// Kesim va turga qarab doira ruxsatini qo'yadi, qolgan doira ruxsatlarini olib tashlaydi.
export function syncDeptScopePermission(permissionIds, level, type, allPermissions) {
  const idOf = new Map((allPermissions || []).filter((p) => DEPT_SCOPE_NAMES.includes(p.name)).map((p) => [p.name, p.id]))
  const scopeIds = new Set(idOf.values())
  const rest = permissionIds.filter((x) => !scopeIds.has(x))
  const want = level === 'department' ? idOf.get(DEPT_SCOPE_PERMISSIONS[type]) : null
  return want != null ? [...rest, want] : rest
}

// API qatori → forma maydonlari.
export function fromApiRole(row) {
  const key = row.key ?? row.name
  // Doira ruxsati bor rol — bo'linma kesimi (backend ham shu ruxsatlarga qaraydi).
  const names = new Set((row.permissions ?? []).map((p) => p.name))
  const deptType = Object.keys(DEPT_SCOPE_PERMISSIONS).find((k) => names.has(DEPT_SCOPE_PERMISSIONS[k])) ?? null
  const level = row.scope_level ?? (deptType ? 'department' : 'organization')
  let type = row.scope_kind ?? null
  if (!type) {
    if (level === 'department') type = deptType ?? 'selected'
    else if (row.scope_type === 'global') type = 'all'
    else type = row.scope_type === 'tree' ? 'subtree' : 'single'
  }
  return {
    key,
    name: row.title?.uz ?? row.name,
    name_ru: row.title?.ru ?? null,
    name_en: row.title?.en ?? null,
    scope_level: level,
    scope_type: type
  }
}

// Forma → API. Hozirgi backend `name`ni kalit sifatida va `scope_type`ni local/tree/global sifatida tushunadi.
export function toApiPayload(p) {
  const integration = p.guard_name === 'integration'
  // Backend scope_type: local — o'z korxonasi, tree — quyi korxonalar bilan, global — barcha korxonalar.
  const legacyScope = integration
    ? null
    : p.scope_level !== 'organization'
      ? 'local'
      : (DB_SCOPE[p.scope_type] ?? 'local')
  return {
    name: p.key,
    guard_name: p.guard_name,
    scope_type: legacyScope,
    permissions: p.permissions,
    ...(integration ? {} : { is_default: !!p.is_default, grantable_roles: p.grantable_roles ?? [] }),
    title: { uz: p.name?.trim() || null, ru: p.name_ru?.trim() || null, en: p.name_en?.trim() || null },
    scope_level: integration ? null : p.scope_level,
    scope_kind: integration ? null : p.scope_type
  }
}

export const ROLE_KEY_RE = /^[A-Za-z][A-Za-z0-9_-]{1,63}$/

// Kalit xatosi faqat yangi rolda tekshiriladi (mavjud rol kaliti qulflangan).
export const isRoleKeyInvalid = (key, isCreate) => !!(isCreate && key && !ROLE_KEY_RE.test(key))

// 1-qadam to'liqmi: kalit, nom, to'g'ri kalit va hal qilinmagan kesim tasdig'i yo'q.
export const isRoleSettingsValid = (payload, isCreate, pendingLevel) =>
  !!payload.key &&
  !!payload.name?.trim() &&
  !isRoleKeyInvalid(payload.key, isCreate) &&
  !pendingLevel
