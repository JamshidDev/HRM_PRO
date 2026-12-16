import { h } from 'vue'
import i18n from '@/i18n/index.js'
import { showAlert } from '@/components/notify/alertDialog.js'
import UIChip from '@/components/ui/UIChip.vue'

const { t } = i18n.global

// Rolning bo'lim doirasi (backend `department_scope`): assistant — butun/qisman, timesheet — tabelchi bo'limlari.
export const SCOPE_ASSISTANT = 'assistant'
export const SCOPE_TIMESHEET = 'timesheet'

// Tanlanayotgan rol (enums `id` = rol kaliti) doirasi.
export const scopeOfRole = (roles, role) => roles?.find((r) => r.id === role)?.department_scope ?? null

export const emptyDepartments = () => ({ whole: false, departments: [] })

// «Butun korxona» faqat HR yordamchisida bor (tabelchi doim tanlangan bo'limlar bilan).
export const canWhole = (scope) => scope === SCOPE_ASSISTANT
const isWhole = (scope, value) => canWhole(scope) && !!value?.whole

// Bo'limli rolda: butun korxona yoki kamida bitta bo'lim.
export const departmentsValid = (scope, value) =>
  !scope || isWhole(scope, value) || (value?.departments?.length ?? 0) > 0

export const departmentsPayload = (scope, value) =>
  !scope
    ? {}
    : isWhole(scope, value)
      ? { whole: true, departments: [] }
      : { whole: false, departments: value?.departments ?? [] }

// Rol turi (roles.scope_type): local — o'z korxonasi, tree — korxona + quyi tarkibi, global — barcha korxonalar.
const ROLE_KINDS = {
  local: { order: 0, label: 'Local', tone: 'green' },
  tree: { order: 1, label: 'Tree', tone: 'amber' },
  global: { order: 2, label: 'Global', tone: 'red' }
}
const kindOf = (r) => ROLE_KINDS[r?.scope_type] ?? ROLE_KINDS.local
export const sortRolesByScope = (list) => [...(list ?? [])].sort((a, b) => kindOf(a).order - kindOf(b).order)

// Select option: matn chapda, tur belgisi o'ngda (scope — roles.scope_type).
// `assigned` — foydalanuvchida shu korxonada bu rol allaqachon bor.
export const renderScopeLabel = (text, scope, sub = null, assigned = false) => {
  const kind = ROLE_KINDS[scope]
  return h('div', { class: 'flex w-full items-center justify-between gap-2' }, [
    h('div', { class: 'flex min-w-0 flex-col leading-tight' }, [
      h('span', { class: 'truncate' }, text),
      sub && sub !== text ? h('span', { class: 'truncate font-mono text-[10px] text-textColor3' }, sub) : null
    ]),
    h('div', { class: 'flex shrink-0 items-center gap-1' }, [
      assigned ? h(UIChip, { tone: 'neutral', compact: true }, () => t('workerRole.dept.alreadyAssigned')) : null,
      kind ? h(UIChip, { tone: kind.tone, compact: true }, () => kind.label) : null
    ])
  ])
}
// Nom ostida rol kaliti (roles.name) kichik qilib ko'rsatiladi.
export const renderRoleLabel = (option) =>
  renderScopeLabel(
    option.name,
    option.scope_type ?? 'local',
    option.key ?? (typeof option.id === 'string' ? option.id : null),
    !!option.assigned
  )
// Tanlangan qiymatda faqat nom (kalitsiz).
export const renderRoleTag = ({ option }) => renderScopeLabel(option.name, option.scope_type ?? 'local')

const fullName = (w) => [w?.last_name, w?.first_name, w?.middle_name].filter(Boolean).join(' ')

// Boshqa tabelchidagi bo'limlar: [{ id, name, holders: 'F.I.Sh' }].
export const timekeeperConflicts = (departments, holders, nodes, selfWorkerUuid) =>
  departments
    .map((id) => {
      const others = holders.filter((h) => h.department_id === id && h.worker?.uuid !== selfWorkerUuid)
      if (!others.length) return null
      return { id, name: nodes[id]?.name ?? others[0].department_name ?? `#${id}`, holders: others.map((h) => fullName(h.worker)).join(', ') }
    })
    .filter(Boolean)

// Band bo'lim bo'lsa — tasdiqdan keyingina `transfer: true` bilan saqlanadi.
export function confirmTransfer(conflicts, save) {
  if (!conflicts.length) return save(false)
  showAlert({
    type: 'warning',
    title: t('workerRole.dept.transferTitle'),
    message: t('workerRole.dept.transferHint'),
    errors: conflicts.map((c) => `«${c.name}» — ${c.holders}`),
    listHint: '',
    confirmText: t('workerRole.dept.transferConfirm'),
    onConfirm: () => save(true)
  })
}

// Ro'yxatda ko'rsatish: «Butun korxona» yoki bo'lim nomlari.
export const departmentsLabel = (value) =>
  value?.whole
    ? t('workerRole.dept.whole')
    : (value?.departments ?? []).map((d) => d.name).join(', ') || t('workerRole.dept.none')

export const departmentsCount = (value) => (value?.whole ? 0 : (value?.departments?.length ?? 0))
