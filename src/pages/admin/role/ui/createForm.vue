<script setup>
  import validationRules from '@/utils/validationRules.js'
  import { computed, nextTick, ref, watch } from 'vue'
  import { useResizeObserver } from '@vueuse/core'
  import i18n from '@/i18n/index.js'
  import { useUserRoleStore, useAccountStore } from '@/store/modules/index.js'
  import {
    PERMISSION_GROUPS,
    ACTION_LABELS,
    MEANINGFUL,
    ENFORCED
  } from '@/utils/permissionGroups.js'
  import { OWNER_USER_ID } from '@/utils/privileged.js'
  import { isDeptScopedGroup } from '../roleScope.js'
  import PermMethods from './PermMethods.vue'
  import PermHit from './PermHit.vue'
  import { endpointsOf, endpointHit, normQuery, showSlugs } from '../permSearch.js'
  // Modul tab iconlari — sidebardagi (navigations.js) bilan bir xil SVG'lar.
  import { Apps24Filled, Info16Regular, Search24Regular, SearchInfo24Regular } from '@vicons/fluent'
  import HrModIcon from '@assets/icons/HrManagement.svg'
  import DocFlowModIcon from '@assets/icons/DocumentFlow.svg'
  import AttestationModIcon from '@assets/icons/Attestation.svg'
  import TurnstileModIcon from '@assets/icons/TurnstileMenu.svg'
  import GeneralModIcon from '@assets/icons/General.svg'
  import LmsModIcon from '@assets/icons/LmsManagement.svg'
  import EconomistModIcon from '@assets/icons/Economist.svg'
  import HospitalModIcon from '@assets/icons/Hospital.svg'
  import ChatModIcon from '@assets/icons/Chat.svg'
  import ExtraModIcon from '@assets/icons/Extra.svg'
  import AdminModIcon from '@assets/icons/Admin.svg'
  import ProfileModIcon from '@assets/icons/user.svg'

  // PERMISSION_GROUPS.module → sidebar iconi.
  const MODULE_ICONS = {
    hr: HrModIcon,
    confirmation: DocFlowModIcon,
    exam: AttestationModIcon,
    turnstile: TurnstileModIcon,
    useful: GeneralModIcon,
    lms: LmsModIcon,
    economist: EconomistModIcon,
    hospital: HospitalModIcon,
    chat: ChatModIcon,
    extra: ExtraModIcon,
    admin: AdminModIcon,
    profile: ProfileModIcon
  }
  const moduleIcon = (mod) => MODULE_ICONS[mod.module] || Apps24Filled

  const formRef = ref(null)
  const store = useUserRoleStore()

  // Ruxsat → API ro'yxati (backend @Permission'dan); label yonida method badge'lari.
  const endpointMap = ref({})
  $ApiService.userRoleService
    ._permissionEndpoints()
    .then((res) => (endpointMap.value = res.data?.data ?? res.data ?? {}))
    .catch(() => {})
  const accStore = useAccountStore()
  const t = i18n.global.t

  // `ownerOnly` guruhlar (masalan "Yashirilgan oyliklar" / salary-hidden) FAQAT tizim
  // egasiga ko'rinadi — boshqa adminlar bu ruxsatni rolга bera olmasin (backend ham
  // enforce qiladi). Qolganlar uchun karta umuman render qilinmaydi.
  const isOwner = computed(() => accStore.account?.id === OWNER_USER_ID)
  const canSeeGroup = (g) => !g.ownerOnly || isOwner.value

  // Har modulning modul-kirish guruhi shu label bilan belgilangan.
  const MODULE_ACCESS_LABEL = 'userRole.form.moduleAccess'

  // name -> {id, name}
  const permByName = computed(() => {
    const m = new Map()
    for (const p of store.originAllPermissionList || []) m.set(p.name, p)
    return m
  })
  const selectedSet = computed(() => new Set(store.payload.permissions))

  const idOf = (name) => permByName.value.get(name)?.id ?? null
  const has = (name) => permByName.value.has(name)
  const isOn = (name) => {
    const id = idOf(name)
    return id != null && selectedSet.value.has(id)
  }
  const setOn = (name, val) => {
    const id = idOf(name)
    if (id == null) return
    const arr = store.payload.permissions
    const i = arr.indexOf(id)
    if (val && i === -1) arr.push(id)
    else if (!val && i !== -1) arr.splice(i, 1)
  }

  // Integration guard uchun MEANINGFUL/ENFORCED filtri QO'LLANMAYDI: bu ro'yxatlar
  // sanctum (frontend) sluglaridan yig'ilgan, shuning uchun 34 ta integration
  // guruhidan 33 tasi filtrdan o'tmay, tab amalda bo'sh qolardi. API allaqachon
  // faqat shu guard'ning sluglarini qaytaradi — `has()` ning o'zi yetarli.
  const isIntegrationGuard = computed(() => store.payload.guard_name === 'integration')
  const grantable = (name) => isIntegrationGuard.value || MEANINGFUL.has(name) || ENFORCED.has(name)
  const mutable = (name) => (isIntegrationGuard.value ? true : ENFORCED.has(name))

  /**
   * Bitta "Ko'rish" switch'i ortida turgan BARCHA nomlar.
   *
   * Tarixan ko'rish ruxsati ikki xil yozilgan: bare `hr-workers` (menyu ko'rinishi) va
   * `hr-workers-read`. Ilgari switch faqat BITTASINI boshqarardi — `-read` mavjud bo'lsa
   * bare slug UI'da umuman ko'rinmasdi (u `mappedNames` ichida bo'lgani uchun "Boshqa"
   * tabiga ham tushmasdi). Natijada eski rolda qolgan bare slug KO'RINMAS va
   * O'CHIRIB BO'LMAYDIGAN grantga aylanardi: admin "Ko'rish"ni o'chirsa ham menyu
   * bandi joyida qolaverardi. Endi switch ikkalasini birga yoqadi/o'chiradi.
   */
  // Ko'rish uchun BITTA permission yetadi: `<prefix>-read` mavjud bo'lsa faqat SHU
  // ishlatiladi (bare `<prefix>` — eski, ortiqcha; menyu/route ham endi `-read` tekshiradi).
  // `-read` bo'lmasa (masalan modul-kirish slug'i `hr`) bare qoladi.
  const readNames = (prefix) => {
    const read = `${prefix}-read`
    if (has(read) && grantable(read)) return [read]
    return [prefix].filter((n) => has(n) && grantable(n))
  }

  // Guruh sarlavhasi ostida ko'rsatiladigan slug — menyu/page KO'RINISHI shu READ
  // permission orqali (sidebarda menu bo'lib chiqadi). `-read` bo'lmasa bare (modul-kirish).
  const groupReadSlug = (g) => (has(`${g.prefix}-read`) ? `${g.prefix}-read` : g.prefix)

  /**
   * Guruh switchlari. Har switch — `{ key, names: string[], label }`.
   * write/delete FAQAT backend enforce qilsa chiqadi (o'lik switch bo'lmasin).
   */
  const groupSwitches = (g) => {
    // Custom per-option guruh (Dashboard, Foydalanuvchilar): har amal alohida switch.
    if (g.actions) {
      const out = []
      for (const a of g.actions) {
        if (!has(a.slug) || !grantable(a.slug)) continue
        const label = a.labelKey ? t(a.labelKey) : a.label
        // `<prefix>-read` amali bare slugni ham o'ziga oladi (yuqoridagi izohga qarang).
        const names = a.slug === `${g.prefix}-read` ? readNames(g.prefix) : [a.slug]
        out.push({ key: a.slug, names, label })
      }
      // Bare slug'ni alohida "Ko'rish" switch qilib faqat `-read` YO'Q bo'lganda
      // chiqaramiz (aks holda bare ortiqcha — `-read` yetadi).
      const covered = new Set(out.flatMap((s) => s.names))
      if (
        has(g.prefix) &&
        grantable(g.prefix) &&
        !has(`${g.prefix}-read`) &&
        !covered.has(g.prefix)
      ) {
        out.unshift({ key: g.prefix, names: [g.prefix], label: ACTION_LABELS.read })
      }
      return out
    }

    const out = []
    const rn = readNames(g.prefix)
    if (rn.length) out.push({ key: `${g.prefix}-read`, names: rn, label: ACTION_LABELS.read })
    for (const a of ['write', 'delete']) {
      const name = `${g.prefix}-${a}`
      if (has(name) && mutable(name))
        out.push({ key: name, names: [name], label: ACTION_LABELS[a] })
    }
    return out
  }

  // Bo'linma kesimida bo'linma doirasini qo'llamaydigan guruh berilmaydi.
  const isDeptLevel = computed(
    () => !isIntegrationGuard.value && store.payload.scope_level === 'department'
  )
  const groupOff = (g) => isDeptLevel.value && !isDeptScopedGroup(g.prefix)
  const moduleOff = (mod) =>
    isDeptLevel.value && mod.groups.every((g) => !isDeptScopedGroup(g.prefix))

  // Switch yoqilgan hisoblanadi, agar nomlaridan BIRORTASI tanlangan bo'lsa;
  // o'chirilganda esa BARCHASI olib tashlanadi (grant-all / revoke-all).
  const switchOn = (sw) => sw.names.some((n) => isOn(n))
  const setSwitch = (sw, val) => {
    sw.names.forEach((n) => setOn(n, val))
    if (val) ensureModuleAccess(sw.names[0])
  }

  /**
   * Modul-kirish slug'ini avtomatik yoqadi.
   *
   * Router endi `meta.permission`ni ota route'dan meros qildiradi, ya'ni `/hrm/*`
   * ostidagi hamma narsa modul slug'i (`hr`) bo'lmasa ochilmaydi. Shu sababli
   * "xodimlarni ko'rishni berdim, lekin foydalanuvchi hech narsa ko'rmayapti"
   * degan eng ko'p uchraydigan xatoni oldini olamiz.
   */
  const ensureModuleAccess = (name) => {
    const mod = visibleModules.value.find((m) =>
      m.groups.some((g) => groupSwitches(g).some((sw) => sw.names.includes(name)))
    )
    if (!mod) return
    const moduleSlug = mod.groups.find((g) => g.label === MODULE_ACCESS_LABEL)?.prefix
    if (!moduleSlug || moduleSlug === name) return
    if (has(moduleSlug) && !isOn(moduleSlug)) setOn(moduleSlug, true)
  }

  // DIQQAT: agregatlar SWITCH darajasida sanaladi, nom darajasida emas. Aks holda
  // `-read` bor, bare yo'q rollarda (ya'ni to'g'ri sozlangan deyarli barcha rollarda)
  // master switch OFF ko'rinardi va badge ikki barobar shishardi.
  const groupAllOn = (g) => {
    const sw = groupSwitches(g)
    return sw.length > 0 && sw.every(switchOn)
  }
  const toggleGroup = (g, val) => {
    if (val && groupOff(g)) return
    groupSwitches(g).forEach((sw) => setSwitch(sw, val))
  }

  // modulda yoqilgan switchlar soni — tab badge
  const moduleCount = (mod) => {
    // `sw.key` bo'yicha unique: bitta slug ikki kartada ko'rsatilsa (masalan
    // `hr-contracts-write` — «Xodimlar» va «Shartnomalar») badge ikki marta sanamasin.
    const on = new Set()
    for (const g of mod.groups) {
      if (!canSeeGroup(g)) continue
      for (const sw of groupSwitches(g)) if (switchOn(sw)) on.add(sw.key)
    }
    return on.size
  }

  // Qisman yoqilgan guruh — «Hammasi» belgisida oraliq holat.
  const groupOnCount = (g) => groupSwitches(g).filter(switchOn).length

  /**
   * Qidiruv: guruh nomi, amal nomi, slug va API yo'li (yoki izohi) bo'yicha.
   * `/v1/integration/orders` yozilsa — shu endpoint'ni ochadigan ruxsat topiladi.
   */
  const query = computed(() => normQuery(store.query))
  const swEndpoints = (sw) => endpointsOf(sw.names, endpointMap.value)
  // Switch'ning qidiruvga mos API'lari (qator ostida ko'rsatiladi).
  const swPathHits = (sw) => (query.value ? swEndpoints(sw).filter((e) => endpointHit(e, query.value)) : [])
  const swHit = (sw) => {
    const q = query.value
    if (!q) return false
    return (
      sw.label.toLowerCase().includes(q) ||
      sw.names.some((n) => n.toLowerCase().includes(q)) ||
      swPathHits(sw).length > 0
    )
  }
  const groupLabelHit = (g) => !!query.value && t(g.label).toLowerCase().includes(query.value)
  const groupHit = (g) => groupLabelHit(g) || groupSwitches(g).some(swHit)

  // qidiruv bo'yicha ko'rinadigan sub-guruhlar + mavjud slug bo'lganlar
  const visibleGroups = (mod) =>
    mod.groups.filter(
      (g) => groupSwitches(g).length > 0 && canSeeGroup(g) && (!query.value || groupHit(g))
    )
  // Qidiruvda modulda topilgan kartalar soni (tab xira / tooltip).
  const moduleHits = (mod) => (query.value ? visibleGroups(mod).length : 0)

  // faqat rol guard'iga mos + mavjud slug'ga ega guruhi bor modullar.
  // Modul guard'i default 'sanctum'; Integration moduli guard='integration'.
  const visibleModules = computed(() =>
    PERMISSION_GROUPS.filter(
      (m) =>
        (m.guard ?? 'sanctum') === (store.payload.guard_name || 'sanctum') &&
        m.groups.some((g) => groupSwitches(g).length > 0 && canSeeGroup(g))
    )
  )

  // Chap paneldagi tanlangan modul (yoki '__other').
  const activeTab = ref(null)
  // Guard almashsa yoki forma ochilsa — faol tabni birinchi modulga tiklaymiz.
  watch(
    visibleModules,
    (mods) => {
      const stillThere = mods.some((m) => m.label === activeTab.value)
      if (!stillThere && activeTab.value !== '__other') {
        activeTab.value = mods[0]?.label ?? null
      }
    },
    { immediate: true }
  )

  /**
   * HAQIQATAN chizilgan switch nomlari.
   *
   * Ilgari bu yerda `mappedNames` bor edi — u xaritada NAZARIY mavjud har bir nomni
   * qo'shardi, hatto o'sha switch ekranda chizilmasa ham. Natijada chizilmagan, lekin
   * "xaritalangan" slug "Boshqa" tabiga ham tushmay, butunlay ko'rinmas bo'lib qolardi.
   *
   * Endi faqat chizilgani hisobga olinadi — invariant: BERILGAN HAR BIR RUXSAT
   * UI'da biror joyda ko'rinishi va o'chirilishi mumkin bo'lsin.
   */
  const renderedNames = computed(() => {
    const s = new Set()
    for (const mod of visibleModules.value)
      for (const g of mod.groups)
        for (const sw of groupSwitches(g)) for (const n of sw.names) s.add(n)
    return s
  })

  // Rol turi (guard) o'zgarganда: mos permission ro'yxatini qayta yuklab,
  // tanlangan permissionlarni tozalaymiz (boshqa guard permissioni yaramaydi).
  // `query` ham tozalanadi — aks holda eski qidiruv yangi guard tablarini bo'sh
  // ko'rsatib qo'yadi.
  // Barcha guruhlar prefiks bo'yicha (Boshqa tabidagi slug'ga odam tushunadigan nom berish uchun).
  const groupByPrefix = (() => {
    const m = new Map()
    for (const mod of PERMISSION_GROUPS)
      for (const g of mod.groups) if (!m.has(g.prefix)) m.set(g.prefix, { g, mod })
    return m
  })()
  const ACTION_SUFFIX = /-(read|write|delete)$/

  /**
   * «Boshqa» tabidagi ruxsat: nomi, moduli, API'lari.
   * Ko'pi — eski «bare» slug (`economist-tax-five`): uning o'rnini endi `-read` bosgan.
   */
  const otherInfo = (p) => {
    const action = p.name.match(ACTION_SUFFIX)?.[1]
    const base = action ? p.name.replace(ACTION_SUFFIX, '') : p.name
    const hit = groupByPrefix.get(base)
    const endpoints = endpointsOf([p.name], endpointMap.value)
    let title = p.name
    if (hit) {
      title = t(hit.g.label)
      if (hit.g.label === MODULE_ACCESS_LABEL) title = `${t(hit.mod.label)} · ${title}`
      if (action) title += ` · ${ACTION_LABELS[action]}`
    }
    return {
      p,
      title,
      module: hit ? t(hit.mod.label) : '',
      // API bo'lmasa — «Eskirgan» bo'limiga (ro'yxat yuklangandan keyin)
      legacy: endpointsLoaded.value && endpoints.length === 0,
      summary: endpoints.find((e) => e.summary)?.summary ?? '',
      endpoints
    }
  }
  const endpointsLoaded = computed(() => Object.keys(endpointMap.value).length > 0)

  const otherBase = computed(() =>
    (store.originAllPermissionList || [])
      .filter(
        (p) =>
          !renderedNames.value.has(p.name) &&
          // TANLANGAN grant hech qachon yashirilmaydi, hatto MEANINGFUL bo'lmasa ham —
          // aks holda uni o'chirishning iloji qolmaydi.
          (grantable(p.name) || selectedSet.value.has(p.id))
      )
      .map(otherInfo)
  )
  const otherPerms = computed(() => {
    const q = query.value
    if (!q) return otherBase.value
    return otherBase.value.filter(
      (o) =>
        o.p.name.toLowerCase().includes(q) ||
        o.title.toLowerCase().includes(q) ||
        o.endpoints.some((e) => endpointHit(e, q))
    )
  })
  // «Boshqa»: API'da ishlatiladiganlar va eskirganlar (API yo'q) — alohida bo'limlarda.
  const otherSections = computed(() => [
    { key: 'active', list: otherPerms.value.filter((o) => !o.legacy), title: 'otherActive', hint: 'otherActiveHint' },
    { key: 'legacy', list: otherPerms.value.filter((o) => o.legacy), title: 'otherLegacy', hint: 'otherLegacyHint' }
  ])
  const otherPathHits = (o) => (query.value ? o.endpoints.filter((e) => endpointHit(e, query.value)) : [])

  /**
   * `payload.permissions` ichida bor, lekin API ro'yxatida YO'Q ID'lar soni.
   * Bunday grant hech bir switchda ko'rinmaydi va o'chirib bo'lmaydi, lekin
   * saqlashda jimgina qolib ketadi — shuning uchun ochiq ogohlantiramiz.
   */
  const orphanCount = computed(() => {
    const known = new Set((store.originAllPermissionList || []).map((p) => p.id))
    return store.payload.permissions.filter((id) => !known.has(id)).length
  })
  const otherCount = computed(
    () => otherBase.value.filter((o) => selectedSet.value.has(o.p.id)).length
  )

  // Qidiruvda kartada faqat topilgan amallar; «Yana N ta amal» bosilsa — kartaning hammasi.
  const expanded = ref(new Set())
  const rowsOf = (g) => {
    const all = groupSwitches(g)
    if (!searching.value || groupLabelHit(g) || expanded.value.has(g.prefix)) return all
    return all.filter(swHit)
  }
  const hiddenRows = (g) => groupSwitches(g).length - rowsOf(g).length
  const expandGroup = (g) => (expanded.value = new Set(expanded.value).add(g.prefix))

  // Qidiruv o'zgarsa — natijalar ro'yxati boshidan ko'rinsin.
  watch(query, () => {
    expanded.value = new Set()
    if (contentRef.value) contentRef.value.scrollTop = 0
  })
  const tabDimmed = (mod) => !!query.value && moduleHits(mod) === 0

  /**
   * Yoqilgan ruxsatlar xulosasi (footer'dagi «Tanlangan» oynasi uchun):
   * modul → karta → yoqilgan amallar.
   */
  const summary = computed(() => {
    const out = []
    for (const mod of visibleModules.value) {
      const groups = []
      for (const g of mod.groups) {
        if (!canSeeGroup(g)) continue
        const on = groupSwitches(g).filter(switchOn)
        if (on.length) groups.push({ key: g.prefix, label: t(g.label), actions: on.map((s) => s.label) })
      }
      const count = moduleCount(mod)
      if (count) out.push({ tab: mod.label, label: t(mod.label), count, groups })
    }
    if (otherCount.value) {
      const items = otherBase.value.filter((o) => selectedSet.value.has(o.p.id))
      out.push({
        tab: '__other',
        label: t('userRole.form.otherTab'),
        count: items.length,
        groups: items.map((o) => ({ key: o.p.name, label: o.title, actions: [] }))
      })
    }
    return out
  })
  const summaryTotal = computed(() => summary.value.reduce((s, m) => s + m.count, 0))

  // ── Chap panel (modullar) + o'ng panel (kartalar) ──
  const contentRef = ref(null)
  const searching = computed(() => !!query.value)

  // Modul-kirish guruhi kartada emas, modul sarlavhasida switch bo'lib turadi.
  const accessGroup = (mod) =>
    mod.groups.find(
      (g) => g.label === MODULE_ACCESS_LABEL && canSeeGroup(g) && groupSwitches(g).length > 0
    ) ?? null
  const accessSwitch = (mod) => {
    const g = accessGroup(mod)
    return g ? groupSwitches(g)[0] : null
  }
  // Qidiruvsiz: modul-kirish kartasi sarlavhaga ko'chgan; qidiruvda — topilgan hamma karta.
  const cardGroups = (mod) =>
    searching.value ? visibleGroups(mod) : visibleGroups(mod).filter((g) => g !== accessGroup(mod))

  // Modulda jami / yoqilgan switchlar (bitta slug ikki kartada bo'lsa bir marta).
  const moduleTotal = (mod) => {
    const keys = new Set()
    for (const g of mod.groups) if (canSeeGroup(g)) for (const sw of groupSwitches(g)) keys.add(sw.key)
    return keys.size
  }
  // Butun modulni yoqish (bo'linma kesimida berilmaydiganlarsiz) / o'chirish (hammasi).
  const setModuleAll = (mod, val) => {
    for (const g of mod.groups) {
      if (!canSeeGroup(g) || (val && groupOff(g))) continue
      toggleGroup(g, val)
    }
  }
  const moduleCanEnableMore = (mod) =>
    mod.groups.some((g) => canSeeGroup(g) && !groupOff(g) && groupSwitches(g).some((sw) => !switchOn(sw)))

  const currentModule = computed(() => visibleModules.value.find((m) => m.label === activeTab.value) ?? null)

  // Qidiruvda: natijali modullar bitta ro'yxatda; chap paneldan bosilsa — o'sha bo'limga scroll.
  const hitModules = computed(() => (searching.value ? visibleModules.value.filter((m) => moduleHits(m) > 0) : []))
  const totalHits = computed(
    () => hitModules.value.reduce((s, m) => s + moduleHits(m), 0) + (searching.value ? otherPerms.value.length : 0)
  )
  // Chap paneldagi faol modul ostidagi «surilib boradigan» fon: faol tugma joyi va bo'yi.
  const navListRef = ref(null)
  const pill = ref(null)
  const syncPill = () => {
    const el = !searching.value && navListRef.value?.querySelector('.perm-nav__item.is-active')
    pill.value = el ? { top: el.offsetTop, height: el.offsetHeight } : null
  }
  watch([activeTab, searching, () => visibleModules.value.length], () => nextTick(syncPill), { immediate: true })
  onMounted(() => nextTick(syncPill))
  // Forma «Ruxsatlar» qadamigacha yashirin (v-show) turadi — o'lcham 0 bo'ladi; ko'ringanda qayta o'lchanadi.
  useResizeObserver(navListRef, syncPill)

  const openTab = (tab) => {
    activeTab.value = tab
    if (searching.value) {
      nextTick(() => {
        const el = contentRef.value?.querySelector(`[data-mod="${CSS.escape(tab)}"]`)
        el?.scrollIntoView({ block: 'start', behavior: 'smooth' })
      })
    } else if (contentRef.value) contentRef.value.scrollTop = 0
  }

  const onSubmit = () => {
    formRef.value?.validate((error) => {
      if (!error) {
        store.saveLoading = true
        if (store.visibleType) store._create()
        else store._update()
      }
    })
  }

  // Saqlash/Bekor qilish tugmalari modal header'ida (RolePage.vue) turadi.
  defineExpose({ submit: onSubmit, summary, summaryTotal, openTab })
</script>

<template>
  <n-form ref="formRef" :rules="validationRules.userRole" :model="store.payload" class="h-full">
    <div class="perm-layout">
      <!-- ── Chap panel: qidiruv + modullar ro'yxati ── -->
      <aside class="perm-nav">
        <div class="p-2 pb-1.5">
          <n-input
            v-model:value="store.query"
            clearable
            :placeholder="$t('userRole.form.searchPlaceholder')"
          >
            <template #prefix>
              <n-icon :component="Search24Regular" />
            </template>
          </n-input>
          <div v-if="searching" class="perm-nav__hits">
            {{ $t('userRole.form.searchResults', { n: totalHits }) }}
          </div>
        </div>
        <div ref="navListRef" class="perm-nav__list">
          <!-- Faol modul foni — modul almashganda yangi joyga silliq suriladi -->
          <span
            class="perm-nav__pill"
            :class="{ 'is-hidden': !pill }"
            :style="pill ? { transform: `translateY(${pill.top}px)`, height: `${pill.height}px` } : null"
          ></span>
          <button
            v-for="mod in visibleModules"
            :key="mod.label"
            type="button"
            class="perm-nav__item"
            :class="{ 'is-active': !searching && activeTab === mod.label, 'is-dimmed': tabDimmed(mod) }"
            @click="openTab(mod.label)"
          >
            <n-icon :component="moduleIcon(mod)" :size="20" class="flex-none" />
            <span class="perm-nav__name">{{ $t(mod.label) }}</span>
            <n-tooltip v-if="moduleOff(mod)" trigger="hover" placement="right">
              <template #trigger><span class="perm-nav__off">⊘</span></template>
              {{ $t('userRole.form.deptOffModule') }}
            </n-tooltip>
            <span v-if="searching" class="perm-nav__count" :class="{ 'is-zero': !moduleHits(mod) }">
              {{ moduleHits(mod) }}
            </span>
            <span v-else-if="moduleCount(mod)" class="perm-nav__count is-on">{{ moduleCount(mod) }}</span>
          </button>

          <template v-if="otherBase.length">
            <div class="perm-nav__sep"></div>
            <button
              type="button"
              class="perm-nav__item"
              :class="{
                'is-active': !searching && activeTab === '__other',
                'is-dimmed': searching && !otherPerms.length
              }"
              @click="openTab('__other')"
            >
              <n-icon :component="Apps24Filled" :size="20" class="flex-none" />
              <span class="perm-nav__name">{{ $t('userRole.form.otherTab') }}</span>
              <span v-if="searching" class="perm-nav__count" :class="{ 'is-zero': !otherPerms.length }">
                {{ otherPerms.length }}
              </span>
              <span v-else-if="otherCount" class="perm-nav__count is-on">{{ otherCount }}</span>
            </button>
          </template>
        </div>
      </aside>

      <!-- ── O'ng panel: modul sarlavhasi + kartalar (qidiruvda — barcha natijalar) ── -->
      <section ref="contentRef" class="perm-content">
        <!-- Ro'yxatga tushmagan ("ko'rinmas") grantlar haqida ochiq ogohlantirish -->
        <n-alert v-if="orphanCount" type="warning" class="mb-3" :bordered="false">
          {{ $t('userRole.form.orphanWarning', { n: orphanCount }) }}
        </n-alert>

        <div v-if="searching && !totalHits" class="perm-empty">
          <n-icon size="32"><SearchInfo24Regular /></n-icon>
          <span>{{ $t('userRole.form.noMatch', { q: store.query.trim() }) }}</span>
        </div>

        <div
          v-for="mod in searching ? hitModules : currentModule ? [currentModule] : []"
          :key="mod.label"
          :data-mod="mod.label"
          class="perm-module"
        >
          <!-- Modul sarlavhasi: nom, soni, modulga kirish, hammasini yoqish/o'chirish -->
          <header class="perm-module__head" :class="{ 'is-search': searching }">
            <div class="flex items-center gap-2.5 min-w-0">
              <div class="min-w-0">
                <div class="perm-module__title">{{ $t(mod.label) }}</div>
                <div class="perm-module__sub">
                  <template v-if="searching">{{ $t('userRole.form.tabHits', { n: moduleHits(mod) }) }}</template>
                  <template v-else>
                    {{ $t('userRole.form.moduleOnOf', { on: moduleCount(mod), total: moduleTotal(mod) }) }}
                  </template>
                </div>
              </div>
            </div>
            <div v-if="!searching" class="flex items-center gap-3 flex-none">
              <n-tooltip v-if="accessSwitch(mod)" trigger="hover" :style="{ maxWidth: '320px' }">
                <template #trigger>
                  <label class="perm-access">
                    <n-switch
                      :value="switchOn(accessSwitch(mod))"
                      :disabled="groupOff(accessGroup(mod)) && !switchOn(accessSwitch(mod))"
                      @update:value="(v) => setSwitch(accessSwitch(mod), v)"
                    />
                    <span>{{ $t('userRole.form.moduleAccessSwitch') }}</span>
                  </label>
                </template>
                {{ $t('userRole.form.moduleAccessHint') }}
              </n-tooltip>
              <!-- Bitta tugma: yoqiladigani qolgan bo'lsa — «Hammasini yoqish», aks holda — «Hammasini o'chirish» -->
              <n-button
                v-if="moduleCanEnableMore(mod) || moduleCount(mod)"
                size="small"
                secondary
                :type="moduleCanEnableMore(mod) ? 'primary' : 'default'"
                @click="setModuleAll(mod, moduleCanEnableMore(mod))"
              >
                {{ moduleCanEnableMore(mod) ? $t('userRole.form.moduleAllOn') : $t('userRole.form.moduleAllOff') }}
              </n-button>
            </div>
          </header>

          <!-- Bo'linma kesimi: xira kartalar nega o'chiqligi bir joyda tushuntiriladi -->
          <div v-if="!searching && isDeptLevel && cardGroups(mod).some(groupOff)" class="perm-dept-info">
            <n-icon size="16" class="mt-0.5 flex-none"><Info16Regular /></n-icon>
            <span>{{ $t('userRole.form.deptOffWhy') }}</span>
          </div>

          <!-- Modulda faqat «Modulga kirish» bo'lsa — bo'sh joy o'rniga izoh -->
          <div v-if="!searching && !cardGroups(mod).length" class="perm-empty">
            <n-icon size="32"><Info16Regular /></n-icon>
            <span>{{ $t('userRole.form.onlyAccess') }}</span>
          </div>

          <!-- Kartalar ustunlarda (masonry) — qisqa karta uzun qo'shnisi bilan bir xil cho'zilmaydi -->
          <div class="perm-grid">
            <div
              v-for="g in cardGroups(mod)"
              :key="g.prefix"
              class="perm-card"
              :class="{ 'perm-group-off': groupOff(g) }"
            >
              <div class="perm-card__head">
                <div class="flex items-start justify-between gap-2">
                  <span class="font-semibold text-sm leading-5 min-w-0">
                    <PermHit :text="$t(g.label)" :query="query" />
                  </span>
                  <!-- Guruh belgisi faqat 2+ amalda: hammasini yoqadi; qisman yoqilsa — oraliq holat -->
                  <n-checkbox
                    v-if="groupSwitches(g).length > 1"
                    class="perm-all flex-none"
                    size="small"
                    :checked="groupAllOn(g)"
                    :indeterminate="!groupAllOn(g) && groupOnCount(g) > 0"
                    :disabled="groupOff(g) && !groupOnCount(g)"
                    @update:checked="(v) => toggleGroup(g, v)"
                  >
                    <span class="perm-all__count" :title="$t('userRole.form.all')">{{ groupOnCount(g) }}/{{ groupSwitches(g).length }}</span>
                  </n-checkbox>
                </div>
                <div v-if="showSlugs" class="perm-slug mt-0.5">{{ groupReadSlug(g) }}</div>
                <n-tooltip v-if="groupOff(g)" trigger="hover" :style="{ maxWidth: '360px' }">
                  <template #trigger>
                    <span class="perm-off-note">
                      <n-icon size="13"><Info16Regular /></n-icon>
                      {{ $t('userRole.form.deptOffNote') }}
                    </span>
                  </template>
                  {{ $t('userRole.form.deptOffWhy') }}
                </n-tooltip>
              </div>
              <div class="flex flex-col">
                <div
                  v-for="sw in rowsOf(g)"
                  :key="sw.key"
                  class="perm-row"
                  :class="{ 'is-hit': swHit(sw) && !groupLabelHit(g), 'is-on': switchOn(sw) }"
                >
                  <div class="flex items-center justify-between gap-2">
                    <span class="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 min-w-0">
                      <span class="perm-row__label">
                        <PermHit :text="sw.label" :query="query" />
                      </span>
                      <PermMethods :names="sw.names" :map="endpointMap" />
                    </span>
                    <n-switch
                      size="small"
                      class="flex-none"
                      :value="switchOn(sw)"
                      :disabled="groupOff(g) && !switchOn(sw)"
                      @update:value="(v) => setSwitch(sw, v)"
                    />
                  </div>
                  <div v-if="showSlugs" class="perm-slug">
                    <PermHit :text="sw.names.join(', ')" :query="query" />
                  </div>
                  <!-- Qidiruv API yo'li bo'yicha topgan endpoint'lar -->
                  <div v-for="e in swPathHits(sw).slice(0, 3)" :key="e.method + e.path" class="perm-path-hit">
                    <span class="perm-method" :class="`perm-method--${e.method.toLowerCase()}`">{{ e.method }}</span>
                    <span>
                      <PermHit :text="e.path" :query="query" />
                      <span v-if="e.summary?.toLowerCase().includes(query)" class="perm-path-hit__sum">
                        · <PermHit :text="e.summary" :query="query" />
                      </span>
                    </span>
                  </div>
                </div>
                <button v-if="hiddenRows(g)" type="button" class="perm-more" @click="expandGroup(g)">
                  {{ $t('userRole.form.moreActions', { n: hiddenRows(g) }) }}
                </button>
              </div>
            </div>
          </div>
        </div>

        <!-- «Boshqa»: modul kartalariga kirmagan ruxsatlar -->
        <div
          v-if="otherBase.length && (searching ? otherPerms.length : activeTab === '__other')"
          data-mod="__other"
          class="perm-module"
        >
          <header class="perm-module__head" :class="{ 'is-search': searching }">
            <div class="flex items-center gap-2.5 min-w-0">
              <div class="min-w-0">
                <div class="perm-module__title">{{ $t('userRole.form.otherTab') }}</div>
                <div class="perm-module__sub">
                  <template v-if="searching">{{ $t('userRole.form.tabHits', { n: otherPerms.length }) }}</template>
                  <template v-else>{{ $t('userRole.form.otherHint') }}</template>
                </div>
              </div>
            </div>
          </header>
          <n-checkbox-group v-model:value="store.payload.permissions">
            <template v-for="sec in otherSections" :key="sec.key">
              <template v-if="sec.list.length">
                <div class="perm-section">
                  <span class="perm-section__title">{{ $t(`userRole.form.${sec.title}`) }}</span>
                  <span class="perm-section__count">{{ sec.list.length }}</span>
                  <span class="perm-section__hint">{{ $t(`userRole.form.${sec.hint}`) }}</span>
                </div>
                <div class="perm-other-grid">
                  <n-checkbox
                    v-for="o in sec.list"
                    :key="o.p.id"
                    class="perm-other"
                    :value="o.p.id"
                    :disabled="isDeptLevel && !selectedSet.has(o.p.id)"
                  >
                    <span class="flex flex-col min-w-0">
                      <span class="inline-flex flex-wrap items-center gap-1">
                        <span class="text-sm leading-5"><PermHit :text="o.title" :query="query" /></span>
                        <PermMethods :names="[o.p.name]" :map="endpointMap" />
                      </span>
                      <span v-if="o.module || o.summary" class="text-xs text-textColor3 leading-4">
                        {{ [o.module, o.summary].filter(Boolean).join(' · ') }}
                      </span>
                      <span v-if="showSlugs && o.title !== o.p.name" class="perm-slug">
                        <PermHit :text="o.p.name" :query="query" />
                      </span>
                      <span v-for="e in otherPathHits(o).slice(0, 3)" :key="e.method + e.path" class="perm-path-hit">
                        <span class="perm-method" :class="`perm-method--${e.method.toLowerCase()}`">{{ e.method }}</span>
                        <PermHit :text="e.path" :query="query" />
                      </span>
                    </span>
                  </n-checkbox>
                </div>
              </template>
            </template>
          </n-checkbox-group>
        </div>
      </section>
    </div>
  </n-form>
</template>

<style scoped>
  /* ── Ikki panel: chap — modullar, o'ng — kartalar; har biri o'zi scroll bo'ladi ── */
  .perm-layout {
    display: flex;
    height: 100%;
    min-height: 0;
    border: 1px solid var(--surface-line);
    border-radius: 12px;
    overflow: clip;
  }
  .perm-nav {
    flex: none;
    width: 236px;
    display: flex;
    flex-direction: column;
    min-height: 0;
    border-right: 1px solid var(--surface-line);
    background: var(--surface-ground-soft);
  }
  .perm-nav__hits {
    margin: 6px 4px 0;
    font-size: 12px;
    color: var(--textColor3);
  }
  .perm-nav__list {
    position: relative;
    flex: 1;
    min-height: 0;
    overflow-y: auto;
    padding: 2px 8px 8px;
  }
  .perm-nav__item {
    display: flex;
    align-items: center;
    gap: 10px;
    width: 100%;
    height: 38px;
    padding: 0 10px;
    border-radius: 8px;
    color: var(--textColor1);
    font-size: 13.5px;
    text-align: left;
    cursor: pointer;
    position: relative;
    z-index: 1;
    transition:
      background-color 0.2s ease,
      color 0.2s ease,
      opacity 0.25s ease;
  }
  .perm-nav__item:hover {
    background: color-mix(in srgb, var(--primary-color) 7%, transparent);
  }
  .perm-nav__item.is-active {
    color: var(--primary-color);
    font-weight: 600;
  }
  .perm-nav__item.is-active:hover {
    background: transparent;
  }
  /* Ikonka hover'da biroz suriladi — tugma «tirik» ko'rinadi. */
  .perm-nav__item :deep(.n-icon) {
    transition: transform 0.2s ease;
  }
  .perm-nav__item:hover :deep(.n-icon) {
    transform: translateX(2px);
  }
  .perm-nav__pill {
    position: absolute;
    top: 0;
    left: 8px;
    right: 8px;
    z-index: 0;
    border-radius: 8px;
    background: color-mix(in srgb, var(--primary-color) 15%, transparent);
    pointer-events: none;
    transition:
      transform 0.32s cubic-bezier(0.22, 1, 0.36, 1),
      height 0.32s cubic-bezier(0.22, 1, 0.36, 1),
      opacity 0.2s ease;
  }
  .perm-nav__pill.is-hidden {
    opacity: 0;
  }
  .perm-nav__item.is-dimmed {
    opacity: 0.4;
  }
  .perm-nav__name {
    flex: 1;
    min-width: 0;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .perm-nav__off {
    font-size: 12px;
    color: var(--textColor3);
  }
  .perm-nav__count {
    flex: none;
    min-width: 22px;
    padding: 0 6px;
    font-size: 11px;
    font-weight: 600;
    line-height: 18px;
    text-align: center;
    border-radius: 9px;
    background: color-mix(in srgb, var(--textColor3) 14%, transparent);
    color: var(--textColor1);
    font-variant-numeric: tabular-nums;
    transition:
      background-color 0.2s ease,
      color 0.2s ease;
  }
  .perm-nav__count.is-on {
    background: var(--primary-color);
    color: #fff;
  }
  .perm-nav__count.is-zero {
    background: transparent;
    color: var(--textColor3);
  }
  .perm-nav__sep {
    height: 1px;
    margin: 6px 4px;
    background: var(--surface-line);
  }

  /* Modul almashganda yangi kontent pastdan yumshoq chiqadi. */
  .perm-module {
    animation: perm-module-in 0.28s cubic-bezier(0.22, 1, 0.36, 1);
  }
  @keyframes perm-module-in {
    from {
      opacity: 0;
      transform: translateY(6px);
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .perm-module,
    .perm-nav__pill,
    .perm-nav__item,
    .perm-nav__item :deep(.n-icon) {
      animation: none;
      transition: none;
    }
  }

  .perm-content {
    flex: 1;
    min-width: 0;
    overflow-y: auto;
    padding: 0 16px 16px;
    container-type: inline-size;
  }
  .perm-module + .perm-module {
    margin-top: 8px;
  }
  /* Modul sarlavhasi — o'ng panel scroll'ida yopishib turadi. */
  .perm-module__head {
    position: sticky;
    top: 0;
    z-index: 5;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    padding: 14px 0 12px;
    margin-bottom: 4px;
    background: var(--surface-section);
    border-bottom: 1px solid var(--surface-line);
  }
  .perm-module__head.is-search {
    padding: 10px 0 8px;
  }
  .perm-module__title {
    font-size: 15px;
    font-weight: 700;
    line-height: 20px;
    color: var(--textColor0);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .is-search .perm-module__title {
    font-size: 14px;
  }
  .perm-module__sub {
    font-size: 12px;
    line-height: 16px;
    color: var(--textColor3);
  }
  /* «Modulga kirish» — sarlavhadagi asosiy switch. */
  .perm-access {
    display: flex;
    align-items: center;
    gap: 8px;
    font-size: 13px;
    font-weight: 500;
    color: var(--textColor1);
    cursor: pointer;
    white-space: nowrap;
  }

  /* Kartalar — ustunlar (masonry), kenglik o'ng panelniki bo'yicha (container query). */
  .perm-grid {
    columns: 1;
    column-gap: 8px;
    padding-top: 6px;
  }
  @container (min-width: 540px) {
    .perm-grid {
      columns: 2;
    }
  }
  @container (min-width: 900px) {
    .perm-grid {
      columns: 3;
    }
  }
  .perm-card {
    break-inside: avoid;
    margin-bottom: 8px;
    padding: 7px 10px 3px;
    border: 1px solid var(--surface-line);
    border-radius: 10px;
    background: var(--surface-section);
  }
  .perm-card__head {
    display: flex;
    flex-direction: column;
    padding-bottom: 5px;
    margin-bottom: 1px;
    border-bottom: 1px solid var(--surface-line);
  }
  /* «Hammasi 2/3» — guruh belgisi. */
  .perm-all {
    font-size: 12px;
    color: var(--textColor3);
  }
  .perm-all__count {
    margin-left: 2px;
    font-variant-numeric: tabular-nums;
    opacity: 0.8;
  }
  /* Bitta amal: nom + switch, ostida API badge'lari (va texnik nom). */
  .perm-row {
    display: flex;
    flex-direction: column;
    gap: 2px;
    padding: 3px 6px;
    margin: 0 -6px;
    border-radius: 6px;
  }
  .perm-row__label {
    min-width: 0;
    font-size: 13.5px;
    line-height: 20px;
    color: var(--textColor1);
  }
  .perm-row.is-on .perm-row__label {
    color: var(--textColor0);
  }
  /* Qidiruvda topilgan qator. */
  .perm-row.is-hit {
    background: var(--fig-chip-brand-bg);
  }
  .perm-path-hit {
    display: flex;
    align-items: flex-start;
    gap: 4px;
    font-size: 11px;
    line-height: 16px;
    font-family: ui-monospace, 'SF Mono', Menlo, monospace;
    color: var(--textColor1);
    word-break: break-all;
  }

  .perm-path-hit__sum {
    font-family: inherit;
    color: var(--textColor3);
  }
  .perm-more {
    margin: 2px 0 4px;
    font-size: 12px;
    color: var(--primary-color);
    cursor: pointer;
  }
  .perm-more:hover {
    text-decoration: underline;
  }

  /* Bo'linma kesimida berilmaydigan guruh — xira; yoqilgan qolgan switch faqat o'chiriladi. */
  .perm-group-off {
    background: var(--surface-ground-soft);
  }
  .perm-group-off .perm-row,
  .perm-group-off .perm-card__head > :not(.perm-off-note) {
    opacity: 0.6;
  }
  .perm-off-note {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    width: fit-content;
    font-size: 11px;
    color: var(--textColor3);
    margin-top: 4px;
    cursor: help;
  }
  .perm-dept-info {
    display: flex;
    gap: 8px;
    margin: 10px 0 2px;
    padding: 8px 12px;
    border-radius: 8px;
    font-size: 13px;
    background: var(--fig-chip-brand-bg);
    color: var(--fig-chip-brand-text);
  }
  .perm-empty {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 8px;
    padding: 80px 16px;
    font-size: 13px;
    color: var(--textColor3);
    text-align: center;
  }

  /* «Boshqa»: bo'lim sarlavhasi + izoh. */
  .perm-section {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    gap: 2px 8px;
    margin: 12px 0 8px;
  }
  .perm-section__title {
    font-size: 13px;
    font-weight: 600;
    color: var(--textColor0);
  }
  .perm-section__count {
    font-size: 12px;
    color: var(--textColor3);
  }
  .perm-section__hint {
    flex-basis: 100%;
    font-size: 12px;
    color: var(--textColor3);
  }
  .perm-other-grid {
    display: grid;
    grid-template-columns: 1fr;
    gap: 8px;
    margin-bottom: 8px;
  }
  @container (min-width: 540px) {
    .perm-other-grid {
      grid-template-columns: 1fr 1fr;
    }
  }
  .perm-other {
    padding: 8px 10px;
    border: 1px solid var(--surface-line);
    border-radius: 10px;
  }
  /* Texnik nom (slug) — kichik, mono, xira. */
  .perm-slug {
    font-size: 10px;
    line-height: 1.25;
    color: var(--textColor1);
    opacity: 0.55;
    font-family: ui-monospace, 'SF Mono', Menlo, monospace;
    word-break: break-all;
  }
</style>
