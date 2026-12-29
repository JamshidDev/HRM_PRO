<script setup>
  // «Shaxsiy ma'lumotlar» sahifasi (profil menyusidan, Kabinet ostida). Tuzilishi my.gov «Foydalanuvchi profili» kabi,
  // ranglar loyihaniki: yuqorida o'raladigan tab tugmalari, ostida bitta kartada bo'limlar ketma-ket — sarlavha
  // (ikonka + nom, o'ngda amallar) va «nom | qiymat» qatorlari. Har bo'lim o'ng yuqori burchakdagi qalam bilan tahrirlanadi; «Saqlash» → tasdiqlash oynasi → saqlanadi.
  // Manba: yuqori karta — `accountStore.account.worker` (hamma uchun); bo'limlar — HR ko'rish oynasi ma'lumoti
  // (`useMyWorkerCard` → `componentStore.workerPreview`), manba `GET /v1/user/worker-card` (DAS-20619).
  // BACKEND: o'z ma'lumotini saqlash endpointi yo'q — hozir saqlash faqat sahifadagi ma'lumotni o'zgartiradi
  // Shu sababli qalam hozircha ko'rinmaydi (`canEdit`).
  import { Airplane20Filled, ArrowClockwise16Regular, Edit20Regular, Eye16Regular, EyeOff16Regular } from '@vicons/fluent'
  import { useAccountStore, useComponentStore } from '@/store/modules/index.js'
  import Utils from '@/utils/Utils.js'
  import i18n from '@/i18n/index.js'
  import icons from '@/assets/icons'
  import UserIcon from '@/assets/icons/user.svg'
  import LocationIcon from '@/assets/icons/locationIcon.svg'
  import { confirmDialog } from '@/components/notify/alertDialog.js'
  // HR «Ko'rish» oynasidagi bo'limlar — aynan o'sha komponentlar (`componentStore.workerPreview` ni o'qiydi)
  import CareerInfo from '@/components/worker/ui/CareerInfo.vue'
  import RelativesSection from './RelativesSection.vue'
  import WorkerMedals from '@/components/worker/WorkerMedals.vue'
  import MedList from '@/components/worker/ui/MedList.vue'
  import VacationView from '@/components/worker/ui/VacationView.vue'
  import IncentiveInfo from '@/components/worker/ui/IncentiveInfo.vue'
  import DisciplinaryInfo from '@/components/worker/ui/DisciplinaryInfo.vue'
  import ExamInfo from '@/components/worker/ui/ExamInfo.vue'
  import Edocument from '@/components/worker/ui/Edocument.vue'
  import TurnstileInfo from '@/components/worker/ui/TurnstileInfo.vue'
  import { useMyWorkerCard } from './useMyWorkerCard.js'

  const { t } = i18n.global
  const accStore = useAccountStore()
  const compStore = useComponentStore()
  const { loading, ready, load } = useMyWorkerCard()

  const accWorker = computed(() => accStore.account?.worker ?? null)
  const card = computed(() => (ready.value ? compStore.workerPreview : null))
  // Yangilash: eski ma'lumot ustida spinner; tugagach xabar.
  const refreshing = computed(() => loading.value && !!card.value)
  const refresh = async () => {
    if (await load()) $Toast.success(L('refreshed'))
  }
  const w = computed(() => card.value?.worker ?? null)
  const awards = computed(() => w.value?.incentives)
  // BACKEND: o'z ma'lumotini saqlash API'si yo'q — chiqmaguncha qalam ko'rinmaydi
  const canEdit = computed(() => false)

  // Yuqori karta: avval to'liq kartochka, bo'lmasa profil javobi
  const head = computed(() => w.value ?? accWorker.value ?? {})
  const pin = computed(() => head.value.pin || accWorker.value?.pin || '')

  // O'ng yon karta: qisqa xulosa (rasm, F.I.O., lavozim, korxona, bo'lim, JSHSHIR, telefon)
  // «Asosiy rasm» (current) olinadi; belgilanmagan bo'lsa, birinchisi
  const photo = computed(() => {
    const photos = head.value.photos ?? []
    const main = photos.find((p) => Number(p.current) > 0) ?? photos[0]
    return main?.photo || head.value.photo || accWorker.value?.photo
  })
  const fullName = computed(() =>
    [head.value.last_name, head.value.first_name, head.value.middle_name].filter(Boolean).join(' ')
  )
  const currentCareer = computed(() => (w.value?.new_careers ?? []).find((c) => !c.to) ?? null)
  const activeRoleOrg = computed(() => accStore.roleList?.find((x) => x.key === accStore.activeRole)?.name)
  const summaryRows = computed(() =>
    [
      {
        key: 'org',
        icon: icons.Organizations,
        label: t('content.organization'),
        value: card.value?.organization?.name || currentCareer.value?.organization?.name || activeRoleOrg.value
      },
      { key: 'dep', icon: icons.departmentIcon, label: L('department'), value: card.value?.department?.name },
      { key: 'birthday', icon: icons.calendarIcon, label: L('birthday'), value: date(head.value.birthday) },
      { key: 'pin', icon: icons.jshirIcon, label: L('pin'), value: pin.value, mono: true, secret: 'pin', sid: 'pin' },
      {
        key: 'phone',
        icon: icons.figPhone,
        label: t('workerView.general.phone'),
        value: Utils.formatPhoneDisplay(head.value.phones?.[0]?.phone || accStore.account?.phone || ''),
        secret: 'phone',
        sid: 'phone'
      }
    ].filter((r) => r.value)
  )

  const isMasked = (v) => !v || String(v).includes('*')

  // JSHSHIR, pasport va telefon doim yashirin ochiladi; ko'z tugmasi bilan ko'rsatiladi (`sid` — qaysi qiymat).
  const revealed = reactive({})
  const maskPhone = (v) => {
    let n = 0
    const total = String(v).replace(/\D/g, '').length
    return String(v).replace(/\d/g, (d) => (++n <= 5 || n > total - 2 ? d : '*'))
  }
  const MASKS = { pin: Utils.maskPin, passport: Utils.maskPassport, phone: maskPhone }
  const canToggle = (r, v) => !!r.secret && !!v && !isMasked(v)
  const shown = (r, v) => (canToggle(r, v) && !revealed[r.sid] ? MASKS[r.secret](v) : v)
  const toggle = (sid) => (revealed[sid] = !revealed[sid])

  // Jins: kartochkadagi `sex` (true — erkak); bo'lmasa JSHSHIR birinchi raqami (toq — erkak, juft — ayol).
  const gender = computed(() => {
    const sex = w.value?.sex
    if (sex === true || sex === false) return sex ? t('profilePage.personal.male') : t('profilePage.personal.female')
    const p = String(pin.value)
    if (isMasked(p) || p.length !== 14) return ''
    const d = Number(p[0])
    if (!d) return ''
    return d % 2 ? t('profilePage.personal.male') : t('profilePage.personal.female')
  })

  const date = (v) => (v ? Utils.timeOnlyDate(v) : '')
  const join = (...parts) => parts.filter(Boolean).join(', ')
  const period = (a, b) => [date(a), date(b)].filter(Boolean).join(' – ')

  // 'worker.passports.0.serial_number' kabi yo'l bo'yicha o'qish / yozish
  const getPath = (obj, path) => path.split('.').reduce((o, k) => (o == null ? undefined : o[k]), obj)
  const setPath = (obj, path, value) => {
    const keys = path.split('.')
    let o = obj
    keys.slice(0, -1).forEach((k, i) => {
      if (o[k] == null) o[k] = /^\d+$/.test(keys[i + 1]) ? [] : {}
      o = o[k]
    })
    o[keys[keys.length - 1]] = value
  }

  /* Maydon: `path` — kartochkadagi joyi (tahrirlanadi), `type` text | date, `view` — ko'rinishdagi qiymat
     (bir nechta maydondan yig'ilgan bo'lsa), `viewOnly` — faqat ko'rinishda, `editOnly` — faqat tahrirda,
     `readonly` — tahrirda o'chiq (kadrlar boshqaradi), `wide` — 2 ustun, `secret` — yashirin (ko'z tugmasi). */
  const L = (k) => t(`profilePage.personal.${k}`)
  const sections = computed(() => {
    const list = [
      {
        key: 'profile',
        id: 'pi-profile',
        title: t('workerView.general.name'),
        icon: UserIcon,
        groups: [
          [
            { label: L('lastName'), path: 'worker.last_name' },
            { label: L('firstName'), path: 'worker.first_name' },
            { label: L('middleName'), path: 'worker.middle_name' },
            { label: L('pin'), path: 'worker.pin', mono: true, secret: 'pin', sid: 'pin' }
          ]
        ]
      }
    ]
    if (!card.value) return list
    list.push(
      {
        key: 'passport',
        id: 'pi-passport',
        title: L('passport'),
        icon: icons.figIdCard,
        groups: [
          [
            { label: L('passportNumber'), path: 'worker.passports.0.serial_number', secret: 'passport', sid: 'passport' },
            { label: L('gender'), view: () => gender.value, viewOnly: true },
            { label: L('issuedAt'), path: 'worker.passports.0.from_date', type: 'date' },
            { label: L('expiresAt'), path: 'worker.passports.0.to_date', type: 'date' },
            { label: L('birthday'), path: 'worker.birthday', type: 'date' },
            { label: L('nationality'), path: 'worker.nationality.name' },
            {
              label: L('birthPlace'),
              view: () => join(w.value?.region?.name, w.value?.city?.name),
              viewOnly: true
            },
            { label: t('workerView.general.birthdayRegion'), path: 'worker.region.name', editOnly: true },
            { label: t('workerView.general.birthdayCity'), path: 'worker.city.name', editOnly: true },
            { label: L('birthCountry'), path: 'worker.country.name' },
            { label: L('citizenship'), view: () => w.value?.country?.name, viewOnly: true },
            { label: L('issuedBy'), path: 'worker.passports.0.address' }
          ]
        ]
      },
      {
        key: 'address',
        id: 'pi-address',
        title: L('addressTitle'),
        icon: LocationIcon,
        groups: [
          [
            { label: L('address'), path: 'worker.address', wide: true },
            { label: L('maritalStatus'), path: 'worker.marital_status.name' },
            { label: L('position'), path: 'post_name', readonly: true },
            { label: L('department'), path: 'department.name', readonly: true, wide: true }
          ]
        ]
      },
      {
        key: 'education',
        id: 'pi-education',
        title: L('education'),
        icon: icons.figGraduationHat,
        empty: !(w.value?.universities ?? []).length,
        groups: (w.value?.universities ?? []).map((u, i) => {
          const p = `worker.universities.${i}`
          return [
            { label: L('university'), path: `${p}.university.name`, wide: true },
            { label: L('degree'), path: `${p}.university.education.name` },
            { label: L('period'), view: () => period(u.from_date, u.to_date), viewOnly: true },
            { label: L('startDate'), path: `${p}.from_date`, type: 'date', editOnly: true },
            { label: L('endDate'), path: `${p}.to_date`, type: 'date', editOnly: true },
            { label: L('specialty'), path: `${p}.speciality.name`, wide: true }
          ]
        })
      }
    )
    const foreign = w.value?.foreign_passports ?? []
    if (foreign.length) {
      list.push({
        key: 'foreign',
        id: 'pi-foreign',
        title: L('foreignPassport'),
        icon: Airplane20Filled,
        groups: foreign.map((_, i) => {
          const p = `worker.foreign_passports.${i}`
          return [
            { label: L('passportNumber'), path: `${p}.serial_number`, secret: 'passport', sid: `foreign${i}` },
            { label: L('issuedBy'), path: `${p}.given_place` },
            { label: L('issuedAt'), path: `${p}.from_date`, type: 'date' },
            { label: L('expiresAt'), path: `${p}.to_date`, type: 'date' }
          ]
        })
      })
    }
    return list
  })

  // Ko'rinishdagi qiymat. Yuqori karta kartochkasiz ham profil javobidan to'ladi.
  const viewValue = (f) => {
    if (f.view) return f.view() ?? ''
    const src = card.value ?? { worker: head.value }
    const v = getPath(src, f.path)
    if (f.path === 'worker.pin') return pin.value
    return (f.type === 'date' ? date(v) : v) ?? ''
  }
  const viewFields = (group) => group.filter((f) => !f.editOnly)
  const editFields = (group) => group.filter((f) => !f.viewOnly)

  // ── Tahrirlash ──────────────────────────────────────────────────────────────
  const editing = ref(null) // bo'lim kaliti
  const draft = reactive({})
  const original = {}

  const toDraft = (f, v) => (f.type === 'date' && v ? String(v).slice(0, 10) : (v ?? null))

  const startEdit = (sec) => {
    Object.keys(draft).forEach((k) => delete draft[k])
    Object.keys(original).forEach((k) => delete original[k])
    sec.groups.flat().forEach((f) => {
      if (!f.path || f.viewOnly) return
      const v = toDraft(f, getPath(card.value, f.path))
      draft[f.path] = v
      original[f.path] = v
    })
    editing.value = sec.key
  }

  const cancelEdit = () => {
    editing.value = null
  }

  const clean = (v) => (typeof v === 'string' ? v.trim() : v) || null
  const dirty = computed(() =>
    Object.keys(draft).some((k) => clean(draft[k]) !== clean(original[k]))
  )

  const saveEdit = (sec) => {
    confirmDialog({
      type: 'confirm',
      title: L('saveConfirmTitle'),
      message: t('profilePage.personal.saveConfirmText', { section: sec.title }),
      confirmText: t('content.save'),
      onConfirm: async () => {
        // BACKEND: bu yerda saqlash so'rovi bo'ladi (hozircha faqat sahifadagi ma'lumot)
        Object.keys(draft).forEach((path) => {
          if (clean(draft[path]) !== clean(original[path])) setPath(card.value, path, clean(draft[path]))
        })
        editing.value = null
        $Toast.success(L('saved'))
      }
    })
  }

  // HR oynasidagi qolgan bo'limlar (faqat ko'rish, tahrir yo'q) — tartib va ikonkalar `UIWorkerView` dagidek
  const extraTabs = computed(() => {
    if (!card.value) return []
    return [
      { id: 'pi-career', label: t('workerView.tabs.career'), icon: icons.positionIcon, comp: CareerInfo },
      {
        id: 'pi-relative',
        label: t('workerView.tabs.relative'),
        icon: icons.usersIcon,
        comp: RelativesSection,
        // Tahrirlanadigan o'z bo'limi (HR oynasidagi `RelativeInfo` faqat ko'rish uchun)
        props: {
          relatives: w.value?.relatives ?? [],
          canEdit: canEdit.value,
          onSave: (list) => setPath(card.value, 'worker.relatives', list)
        }
      },
      { id: 'pi-med', label: t('workerView.tabs.med'), icon: icons.monitorHeartRate, comp: MedList },
      { id: 'pi-vacation', label: t('workerView.tabs.vacation'), icon: icons.calendarIcon, comp: VacationView },
      { id: 'pi-incentive', label: t('workerView.tabs.incentive'), icon: icons.awardIcon, comp: IncentiveInfo },
      {
        id: 'pi-punishment',
        label: t('workerView.tabs.punishment'),
        icon: icons.punishmentIcon,
        comp: DisciplinaryInfo
      },
      { id: 'pi-exams', label: t('workerView.tabs.exams'), icon: icons.examIcon, comp: ExamInfo },
      { id: 'pi-edocs', label: t('workerView.tabs.e_documents'), icon: icons.jshirIcon, comp: Edocument },
      // Turniket API'si alohida ruxsat talab qiladi — ruxsatsizga ko'rsatilmaydi (HR oynasidagidek)
      accStore.canView(accStore.pn.turnstileHikCentralEventsRead) && {
        id: 'pi-turnstile',
        label: t('workerView.tabs.turnstile'),
        icon: icons.turnstileIcon,
        comp: TurnstileInfo
      }
    ].filter(Boolean)
  })

  // ── Yuqoridagi tablar (my.gov tuzilishi): «Umumiy ma'lumotlari» = barcha shaxsiy bo'limlar ketma-ket,
  // qolganlari = HR oynasidagi bo'limlar (har biri o'z tabida) ──
  const navItems = computed(() => [{ id: 'pi-general', label: t('workerView.tabs.general') }, ...extraTabs.value])
  const activeNav = ref('pi-general')
  const activeSections = computed(() => (activeNav.value === 'pi-general' ? sections.value : []))
  const activeExtra = computed(() => extraTabs.value.find((x) => x.id === activeNav.value) ?? null)

  // Tab almashganda ochiq tahrir bekor qilinadi (saqlanmagan o'zgarish boshqa tabda «osilib» qolmasin)
  const navOptions = computed(() => navItems.value.map((x) => ({ label: x.label, value: x.id })))
  const goTo = (id) => {
    if (activeNav.value === id) return
    editing.value = null
    activeNav.value = id
  }

  // Bo'lim yo'qolsa (masalan kartochka kelmadi) birinchi tabga qaytiladi
  watch(navItems, (items) => {
    if (!items.some((i) => i.id === activeNav.value)) activeNav.value = items[0]?.id
  })


  // Sahifa skroll qilmaydi — faqat kulrang quti (o'ng chetida skrollbar). Tablar va yon karta joyida turadi.
  // Yon karta kulrang quti bilan bir chiziqdan boshlanadi: tablar qatori balandligi (pb-4 bilan) pastga.
  // Karta skrollsiz to'liq sig'sin: balandligi = sahifa balandligi − shu chekinish; sig'masa rasm kichrayadi.
  const pageRef = ref(null)
  const tabsRef = ref(null)
  const scrollRef = ref(null)
  const tabsOffset = ref(0)
  const asideMaxHeight = ref(null)
  let tabsObserver = null
  const measureAside = () => {
    tabsOffset.value = tabsRef.value?.offsetHeight ?? 0
    asideMaxHeight.value = pageRef.value ? pageRef.value.clientHeight - tabsOffset.value : null
  }
  onMounted(() => {
    tabsObserver = new ResizeObserver(measureAside)
    if (tabsRef.value) tabsObserver.observe(tabsRef.value)
    if (pageRef.value) tabsObserver.observe(pageRef.value)
  })
  onBeforeUnmount(() => tabsObserver?.disconnect())
  // Tab almashganda quti tepadan boshlanadi
  watch(activeNav, () => scrollRef.value?.scrollTo({ top: 0, behavior: 'instant' }))

  // Sahifa to'g'ridan-to'g'ri ochilsa akkaunt keyin yuklanadi — worker id kelishi bilan kartochka so'raladi.
  watch(() => accWorker.value?.id, (id) => id && load(), { immediate: true })
</script>

<template>
  <div ref="pageRef" class="pi-page flex items-start gap-4 w-full h-full">
    <div class="flex-1 min-w-0 h-full flex flex-col">
      <!-- Tablar: o'raladigan tugmalar qatori (my.gov kabi) -->
      <div ref="tabsRef" class="shrink-0 pb-4">
        <div class="flex flex-wrap gap-2 max-md:hidden">
          <button
            v-for="item in navItems"
            :key="item.id"
            type="button"
            class="pi-tab"
            :class="activeNav === item.id && 'pi-tab--active'"
            @click="goTo(item.id)"
          >
            {{ item.label }}
          </button>
        </div>
        <!-- Mobil: tablar o'rniga select -->
        <n-select
          class="md:hidden"
          :value="activeNav"
          :options="navOptions"
          :consistent-menu-width="true"
          @update:value="goTo"
        />
      </div>

      <!-- HR «Ko'rish» oynasidagidek: kulrang fon (surface-ground) ustida oq bo'lim qutilari -->
      <!-- Faqat shu joy skroll bo'ladi; skrollbar quti o'ng chetidan tashqarida (burchaklar yumaloq qoladi) -->
      <div ref="scrollRef" class="pi-scroll flex-1 min-h-0 overflow-y-auto pr-2">
        <Transition name="tab-fade" mode="out-in">
          <div :key="activeNav" class="pi-panel bg-surface-ground rounded-3xl p-3 max-md:p-2 flex flex-col gap-3">
            <!-- HR «Ko'rish» oynasidagi bo'lim (o'sha komponent) -->
            <component :is="activeExtra.comp" v-if="activeExtra" v-bind="activeExtra.props" />

            <!-- Har bo'lim alohida oq quti (oynadagi SectionHeader kartasi kabi) -->
            <n-spin v-else :show="refreshing" :delay="150" class="pi-refresh">
            <div class="flex flex-col gap-3">
              <!-- Kichik ekran: yon karta o'rniga qisqa profil (rasm, F.I.Sh., telefon va h.k.) -->
              <section class="xl:hidden bg-surface-section rounded-3xl p-4 flex flex-col gap-3">
                <div class="flex items-center gap-3">
                  <img
                    class="w-14 h-14 rounded-2xl object-cover shrink-0"
                    :src="photo || Utils.noAvailableImage"
                    :alt="fullName"
                    @error="(e) => (e.target.src = Utils.noAvailableImage)"
                  />
                  <div class="min-w-0">
                    <div class="font-semibold text-base leading-5 text-fig-text-primary break-words">{{ fullName }}</div>
                    <div v-if="card?.post_name" class="text-xs text-textColor3 line-clamp-2">{{ card.post_name }}</div>
                  </div>
                  <WorkerMedals :awards="awards" large :max="6" :size="56" class="ml-auto max-md:hidden" />
                </div>
                <WorkerMedals :awards="awards" large :max="6" class="md:hidden justify-center !gap-2" />
                <div v-if="summaryRows.length" class="grid md:grid-cols-2 gap-0.5">
                  <div v-for="r in summaryRows" :key="r.key" class="pi-aside-row info-box-ground">
                    <div class="pi-aside-icon">
                      <n-icon size="18"><component :is="r.icon" /></n-icon>
                    </div>
                    <div class="min-w-0 flex-1">
                      <div class="text-xs text-textColor3">{{ r.label }}</div>
                      <div class="text-sm font-semibold text-fig-text-primary break-words" :class="r.mono && 'tabular-nums'">
                        {{ shown(r, r.value) }}
                      </div>
                    </div>
                    <button
                      v-if="canToggle(r, r.value)"
                      type="button"
                      class="pi-act"
                      :title="revealed[r.sid] ? $t('profilePage.hide') : $t('profilePage.show')"
                      @click="toggle(r.sid)"
                    >
                      <n-icon size="16"><component :is="revealed[r.sid] ? EyeOff16Regular : Eye16Regular" /></n-icon>
                    </button>
                  </div>
                </div>
              </section>
              <section
                v-for="sec in activeSections"
                :id="sec.id"
                :key="sec.key"
                class="bg-surface-section rounded-3xl p-5 max-md:p-4 flex flex-col gap-3"
              >
                <!-- Sarlavha: ikonka + nom, o'ngda amallar -->
                <div class="flex items-center gap-3 min-h-8">
                  <n-icon size="22" class="text-primary shrink-0"><component :is="sec.icon" /></n-icon>
                  <h2 class="flex-1 min-w-0 truncate text-lg font-semibold text-fig-text-primary">{{ sec.title }}</h2>
                  <n-button
                    v-if="sec.key === 'profile' && editing !== 'profile'"
                    size="small"
                    secondary
                    type="primary"
                    :loading="loading"
                    :disabled="loading"
                    :aria-label="L('refresh')"
                    @click="refresh"
                  >
                    <template #icon>
                      <n-icon><ArrowClockwise16Regular /></n-icon>
                    </template>
                    <span class="max-md:hidden">{{ L('refresh') }}</span>
                  </n-button>
                  <n-tooltip v-if="canEdit && editing !== sec.key && !sec.empty" trigger="hover">
                    <template #trigger>
                      <n-button
                        size="small"
                        secondary
                        type="primary"
                        circle
                        :disabled="!!editing"
                        :aria-label="$t('content.edit')"
                        @click="startEdit(sec)"
                      >
                        <template #icon>
                          <n-icon><Edit20Regular /></n-icon>
                        </template>
                      </n-button>
                    </template>
                    {{ $t('content.edit') }}
                  </n-tooltip>
                </div>

                <div>
                  <div class="flex-1 min-w-0">
                    <h4 v-if="sec.empty" class="text-center text-secondary py-3">{{ $t('content.no-data') }}</h4>

                    <!-- Qatorlar: «nom | qiymat». Tahrirda qiymat o'rnida maydon. -->
                    <div v-else class="flex flex-col gap-4">
                      <div v-for="(group, gi) in sec.groups" :key="gi" class="flex flex-col gap-0.5">
                        <template v-if="editing === sec.key">
                          <div v-for="f in editFields(group)" :key="f.path" class="pi-row info-box-ground">
                            <div class="pi-label">{{ f.label }}</div>
                            <div class="pi-value pi-value--edit">
                              <n-date-picker
                                v-if="f.type === 'date'"
                                v-model:formatted-value="draft[f.path]"
                                type="date"
                                size="small"
                                value-format="yyyy-MM-dd"
                                format="dd.MM.yyyy"
                                clearable
                                class="w-full"
                              />
                              <n-input
                                v-else
                                v-model:value="draft[f.path]"
                                size="small"
                                :disabled="f.readonly"
                                :placeholder="f.label"
                                clearable
                              />
                            </div>
                          </div>
                        </template>

                        <template v-else>
                          <div v-for="f in viewFields(group)" :key="f.label" class="pi-row info-box-ground">
                            <div class="pi-label">{{ f.label }}</div>
                            <div class="pi-value">
                              <span class="flex-1 min-w-0 break-words" :class="f.mono && 'tabular-nums'">
                                {{ shown(f, viewValue(f)) }}
                              </span>
                              <button
                                v-if="canToggle(f, viewValue(f))"
                                type="button"
                                class="pi-act"
                                :title="revealed[f.sid] ? $t('profilePage.hide') : $t('profilePage.show')"
                                @click="toggle(f.sid)"
                              >
                                <n-icon size="16"><component :is="revealed[f.sid] ? EyeOff16Regular : Eye16Regular" /></n-icon>
                              </button>
                            </div>
                          </div>
                        </template>
                      </div>
                    </div>

                    <div v-if="editing === sec.key" class="flex justify-end gap-2 mt-3">
                      <n-button size="small" @click="cancelEdit">{{ $t('content.cancel') }}</n-button>
                      <n-button size="small" type="primary" :disabled="!dirty" @click="saveEdit(sec)">
                        {{ $t('content.save') }}
                      </n-button>
                    </div>
                  </div>
                </div>
              </section>

              <!-- Birinchi yuklanish: bo'lim qutilariga o'xshash skeleton -->
              <template v-if="loading && !card">
                <section v-for="n in 2" :key="n" class="bg-surface-section rounded-3xl p-5 max-md:p-4 flex flex-col gap-3">
                  <n-skeleton text width="35%" height="22px" />
                  <div class="flex flex-col gap-0.5">
                    <n-skeleton v-for="r in 5" :key="r" height="40px" class="!rounded-lg" />
                  </div>
                </section>
              </template>
              <!-- To'liq kartochka olinmadi (topilmadi) -->
              <div v-else-if="!card" class="text-sm text-textColor3">{{ L('unavailable') }}</div>
            </div>
            </n-spin>
          </div>
        </Transition>
      </div>
    </div>

    <!-- O'ng yon karta (keng ekranda): qisqa xulosa, joyida turadi -->
    <aside
      class="pi-aside max-xl:hidden w-[360px] shrink-0 flex flex-col bg-surface-ground rounded-3xl p-3"
      :style="{ marginTop: `${tabsOffset}px`, maxHeight: asideMaxHeight ? `${asideMaxHeight}px` : undefined }"
    >
      <div class="bg-surface-section rounded-[20px] p-3 flex flex-col gap-3 min-h-0">
        <!-- Portret rasm 3:4; joy yetmasa butunligicha kichrayadi (kamida 120px), past ekranda ism yonida -->
        <div class="pi-aside-head">
          <img
            class="pi-aside-photo block rounded-2xl"
            :src="photo || Utils.noAvailableImage"
            :alt="fullName"
            @error="(e) => (e.target.src = Utils.noAvailableImage)"
          />
          <div class="flex flex-col gap-1 px-1 min-w-0">
            <div class="font-semibold text-base leading-5 text-fig-text-primary break-words">{{ fullName }}</div>
            <div v-if="card?.post_name" class="pi-aside-post text-xs leading-4 text-textColor3">{{ card.post_name }}</div>
          </div>
        </div>

        <WorkerMedals :awards="awards" large :max="6" class="justify-center !gap-2" />

        <div v-if="summaryRows.length" class="flex flex-col gap-0.5 shrink-0">
          <div v-for="r in summaryRows" :key="r.key" class="pi-aside-row info-box-ground">
            <div class="pi-aside-icon">
              <n-icon size="16"><component :is="r.icon" /></n-icon>
            </div>
            <div class="min-w-0 flex-1">
              <div class="text-[11px] leading-4 text-textColor3">{{ r.label }}</div>
              <div class="flex items-center gap-1 text-[13px] leading-[18px] font-semibold text-fig-text-primary">
                <span class="break-words min-w-0" :class="r.mono && 'tabular-nums'">{{ shown(r, r.value) }}</span>
              </div>
            </div>
            <button
              v-if="canToggle(r, r.value)"
              type="button"
              class="pi-act"
              :title="revealed[r.sid] ? $t('profilePage.hide') : $t('profilePage.show')"
              @click="toggle(r.sid)"
            >
              <n-icon size="16"><component :is="revealed[r.sid] ? EyeOff16Regular : Eye16Regular" /></n-icon>
            </button>
          </div>
        </div>
      </div>
    </aside>
  </div>
</template>

<style scoped>
  /* Tab almashishi: kabinet (`profile/ui/Tabs.vue`) bilan bir xil */
  .tab-fade-enter-active,
  .tab-fade-leave-active {
    transition:
      opacity 0.18s ease,
      transform 0.18s ease;
  }
  .tab-fade-enter-from,
  .tab-fade-leave-to {
    opacity: 0;
    transform: translateY(6px);
  }
  /* Sahifa foni sof oq (--app-bg) — qatorlar ko'rinishi uchun to'qroq fon */
  :global(html:not([data-theme='dark']) .pi-page .pi-row) {
    background-color: color-mix(in srgb, var(--fig-bg-tertiary) 65%, var(--surface-section));
  }
  .pi-tab {
    height: 36px;
    padding: 0 16px;
    border-radius: 999px;
    font-size: 14px;
    font-weight: 500;
    color: var(--fig-text-secondary);
    background: var(--surface-section);
    box-shadow: inset 0 0 0 1px var(--fig-br-secondary);
    cursor: pointer;
    transition:
      background-color 0.15s ease,
      color 0.15s ease;
  }
  .pi-tab:hover {
    background: var(--surface-ground);
  }
  .pi-tab.pi-tab--active {
    background: var(--primary-color);
    color: #fff;
    font-weight: 600;
    box-shadow: none;
  }
  /* «nom | qiymat» qatori: kulrang fon, o'rtada ingichka rangli chiziq */
  .pi-row {
    display: grid;
    grid-template-columns: minmax(140px, 40%) 1fr;
    align-items: center;
    min-height: 40px;
    border-radius: 8px;
  }
  .pi-row:first-child {
    border-top-left-radius: 12px;
    border-top-right-radius: 12px;
  }
  .pi-row:last-child {
    border-bottom-left-radius: 12px;
    border-bottom-right-radius: 12px;
  }
  .pi-label {
    padding: 8px 16px;
    font-size: 14px;
    color: var(--fig-text-secondary, inherit);
  }
  .pi-value {
    display: flex;
    align-items: center;
    gap: 6px;
    min-width: 0;
    margin: 6px 0;
    padding: 2px 16px;
    border-left: 2px solid color-mix(in srgb, var(--primary-color) 55%, transparent);
    font-size: 14px;
    font-weight: 600;
    color: var(--fig-text-primary, inherit);
    word-break: break-word;
  }
  .pi-value--edit {
    padding: 0 8px 0 12px;
  }
  @media (max-width: 767px) {
    .pi-row {
      grid-template-columns: 1fr;
    }
    .pi-label {
      padding-bottom: 0;
    }
    .pi-value {
      border-left: 0;
      margin-top: 2px;
    }
  }
  /* Kulrang quti skrolli: ingichka yumaloq «pill», trek = quti rangi (quti yonida ingichka yo'lak),
     burchaklar (24px) oldidan to'xtaydi; hover'da qalinlashib, asosiy rangga o'tadi.
     `scrollbar-color: auto` — overwrite.scss `*` ga qo'ygan qiymat ::-webkit-scrollbar ni o'chirmasin. */
  .pi-scroll {
    scrollbar-color: auto;
    scrollbar-width: auto;
    scroll-behavior: smooth;
  }
  .pi-scroll::-webkit-scrollbar {
    width: 8px;
  }
  .pi-scroll::-webkit-scrollbar-button {
    display: none;
  }
  .pi-scroll::-webkit-scrollbar-track {
    margin: 24px 0;
    border-radius: 999px;
    background: var(--surface-ground);
  }
  .pi-scroll::-webkit-scrollbar-thumb {
    border-radius: 999px;
    border: 2px solid transparent;
    background-clip: padding-box;
    background-color: color-mix(in srgb, var(--textColor3) 45%, transparent);
  }
  .pi-scroll:hover::-webkit-scrollbar-thumb {
    border-width: 1px;
    background-color: color-mix(in srgb, var(--primary-color) 70%, transparent);
  }
  .pi-scroll::-webkit-scrollbar-thumb:active {
    background-color: var(--primary-color);
  }
  .pi-aside-head {
    display: flex;
    flex-direction: column;
    gap: 12px;
    min-height: 0;
    flex: 0 1 auto;
  }
  /* Past ekranda portret tasmaga aylanmasin: kichik rasm ism yonida. */
  @media (max-height: 959px) {
    .pi-aside-head {
      flex-direction: row;
      align-items: center;
      gap: 12px;
      flex: none;
    }
    .pi-aside-head .pi-aside-photo {
      width: 84px;
      height: 112px;
      min-height: 0;
      flex: none;
    }
    .pi-aside-head .pi-aside-post {
      display: -webkit-box;
      -webkit-line-clamp: 3;
      -webkit-box-orient: vertical;
      overflow: hidden;
    }
  }
  .pi-aside-photo {
    /* 312px eni (360 − 2×24 ichki chekinish) × 4/3 = 416px; ustun sig'masa rasm 3:4 shaklida
       kichrayadi (eni ham torayadi, markazda) — yuz/iyak kesilmaydi */
    height: 416px;
    min-height: 120px;
    width: auto;
    max-width: 100%;
    aspect-ratio: 3 / 4;
    align-self: center;
    flex: 0 1 auto;
    object-fit: cover;
    object-position: 50% 20%;
    background: var(--surface-ground);
  }
  .pi-aside-row {
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 6px 10px;
    border-radius: 12px;
  }
  .pi-aside-icon {
    width: 28px;
    height: 28px;
    flex-shrink: 0;
    display: grid;
    place-items: center;
    border-radius: 10px;
    color: var(--primary-color);
    background: var(--surface-section);
  }
  /* Ko'z tugmasi — qator o'ng chetida, kichik yumaloq tugma. */
  /* Yangilash paytida kontent biroz xiralashadi, ustida spinner. */
  .pi-refresh :deep(.n-spin-content--spinning) {
    opacity: 0.45;
  }
  /* Spinner uzun kontent o'rtasida emas, yuqorida — ko'rinadigan joyda turadi. */
  .pi-refresh :deep(.n-spin-body) {
    top: 140px;
  }
  .pi-act {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 28px;
    height: 28px;
    margin-left: auto;
    flex-shrink: 0;
    border-radius: 8px;
    color: var(--primary-color);
    cursor: pointer;
    transition: background-color 0.15s;
  }
  .pi-act:hover {
    background: color-mix(in srgb, var(--primary-color) 12%, transparent);
  }
</style>
