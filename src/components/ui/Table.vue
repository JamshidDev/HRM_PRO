<script setup>
  import {
    NoDataPicture,
    UIDeleteConfirm,
    UIPagination,
    UISortButton,
    UITableActionsMenu,
    UITableColumns,
    UITableSelectAll,
    UITableSelectRow
  } from '@/components/index.js'
  import { useTableColumnFit, useTableColumns } from '@/composables/index.js'
  import { useElementSize } from '@vueuse/core'
  import Utils from '@/utils/Utils.js'
  import i18n from '@/i18n/index.js'
  import { NEllipsis, NTooltip } from 'naive-ui'
  import { useAccountStore } from '@/store/modules/app/accountStore.js'

  const { t } = i18n.global
  const accStore = useAccountStore()

  defineOptions({ inheritAttrs: false })

  const props = defineProps({
    columns: { type: Array, required: true }, // [{ key, title, fullTitle, width, minWidth, maxWidth, className, resizable, ellipsis, align, fixed, sortable }]
    data: { type: Array, default: () => [] },
    rowKey: { type: String, default: 'id' },
    size: { type: String, default: 'small' }, // small | medium | large
    bordered: { type: Boolean, default: false },
    columnBorder: { type: Boolean, default: false },
    rowBorder: { type: Boolean, default: false },
    striped: { type: Boolean, default: true },
    loading: { type: Boolean, default: false },
    bottomGap: { type: Number, default: 28 }, // gap below the card
    showIndex: { type: Boolean, default: true },
    page: { type: Number, default: 1 },
    perPage: { type: Number, default: 15 },
    // Ixtiyoriy: 1-sahifada pastdagi bo'sh joyni qatorlar bilan to'ldirish (sahifa hajmini oshiradi). Faqat
    // `change-page` da `per_page` ni qabul qiladigan sahifalarda yoqing.
    fillScreen: { type: Boolean, default: false },
    total: { type: Number, default: null }, // renders the pagination footer when set
    selectable: { type: Boolean, default: false }, // swaps the row-number for a checkbox
    selectedKeys: { type: Array, default: () => [] },
    allSelected: { type: Boolean, default: false },
    actions: { type: Array, default: () => [] }, // "..." menu + right-click options; visible/label/icon/disabled can be static or (row) => value
    // Amallar ustuniga sarlavha matni (masalan "Amallar"). Berilsa ustun kengayadi va
    // sarlavha o'rnida ustun sozlash tugmasi emas, shu matn ko'rinadi.
    actionsTitle: { type: String, default: null },
    // Ruxsat prefiksi (masalan "hr-workers"): standart edit/delete amallari mos
    // `-write`/`-delete` ruxsati bo'lmasa avtomatik disabled bo'ladi.
    permissionPrefix: { type: String, default: null },
    storageKey: { type: String, default: null }, // persists column visibility/order/width
    onLoad: { type: Function, default: null }, // async tree children loader: (row) => Promise<void>
    // Daraxt: ochish strelkasi o'rniga o'z ikonkasi ({ expanded, rowData }) => VNode va
    // har daraja uchun surilish (px). Berilmasa Naive default'i (strelka, 16px).
    renderExpandIcon: { type: Function, default: undefined },
    indent: { type: Number, default: 16 },
    rowClassName: { type: Function, default: null }, // (row, index) => string
    sortBy: { type: String, default: null }, // current sort field, paired with a column's { sortable: true }
    sortOrder: { type: Number, default: 1 }, // 1 | -1
    deleteWarning: { type: [String, Function], default: null }, // custom confirm message for the delete action; static or (row) => string
    // Bir sahifada bir nechta jadval ustma-ust turganda (masalan xodim profili):
    // jadval qolgan bo'sh joyni egallamaydi, balki qatorlari bo'yicha o'sadi.
    autoHeight: { type: Boolean, default: false }
  })

  const emit = defineEmits([
    'row-click',
    'row-contextmenu',
    'action',
    'toggle-row',
    'toggle-all',
    'change-page',
    'sort' // (key) — fired when a { sortable: true } column's header is clicked
  ])

  const slots = useSlots()
  const instance = getCurrentInstance()
  const empty = computed(() => props.data.length === 0)
  // Birinchi yuklanishda (ma'lumot hali yo'q) "Ma'lumot topilmadi" o'rniga skeleton
  // ko'rsatiladi — aks holda so'rov ketayotganda bo'sh holat chaqnab o'tadi.
  const showSkeleton = computed(() => props.loading && empty.value)
  // Skeleton qator soni QAT'IY berilmaydi: haqiqiy qator balandligi jadvalga qarab
  // farq qiladi (`UIUser` avatarli qator ~64px, oddiy matnli ~48px), shu bois har
  // qanday qat'iy son ba'zi jadvallarda konteynerni to'ldirmay, pastini bo'sh
  // qoldirardi. Buning o'rniga konteynerni O'LCHAB, unga sig'adigan sonni
  // hisoblaymiz — ortiqchasi `overflow-hidden` bilan kesiladi, ya'ni bo'sh joy
  // qolmaydi. `flex-1 min-h-0` tufayli konteyner balandligi kontentga bog'liq
  // emas, shu sababli o'lchash tsiklga tushmaydi.
  const SKELETON_ROW_H = 48
  const skeletonBodyRef = ref(null)
  const { height: skeletonBodyHeight } = useElementSize(skeletonBodyRef)
  const skeletonRows = computed(() => {
    // Sarlavha qatori (42px) o'lchanadigan blok ichida — uni ayiramiz.
    const usable = skeletonBodyHeight.value - 42
    const fits = Math.ceil(usable / SKELETON_ROW_H)
    // O'lchov hali kelmagan birinchi render'da `perPage` ga tayanamiz.
    if (!Number.isFinite(fits) || fits < 1) return Math.min(props.perPage, 25)
    return Math.min(fits, 40)
  })

  // avoids naive-ui misreading a row's own domain `children` field as tree-row nesting when we never asked for tree mode
  const isTreeTable = computed(() => Boolean(props.onLoad) || props.columns.some((c) => c.tree))
  const childrenKey = computed(() => (isTreeTable.value ? 'children' : '__uiTableNoChildren'))

  const tableColumns = props.storageKey
    ? useTableColumns(
        props.storageKey,
        computed(() => props.columns)
      )
    : null

  const getCellValue = (row, key) =>
    key.includes?.('.') ? key.split('.').reduce((o, k) => o?.[k], row) : row[key]

  const visibleActions = computed(() => props.actions.filter((a) => a.visible !== false))
  // row can be undefined before any delete is triggered, since this is evaluated eagerly in the template
  const resolveDeleteWarning = (row) =>
    typeof props.deleteWarning === 'function'
      ? row
        ? props.deleteWarning(row)
        : null
      : props.deleteWarning

  /**
   * `permissionPrefix` berilsa, standart amallar (`Utils.ActionTypes.edit` va
   * `.delete`) mos ruxsat bo'lmasa avtomatik KULRANG bo'ladi (yashirilmaydi —
   * foydalanuvchi imkoniyat borligini ko'rib, admindan so'ray olsin).
   *
   * Amal obyektida `disabled` aniq berilgan bo'lsa, u avtomatikadan ustun turadi —
   * nostandart amallarni (`confirm`, `finish`, ...) o'z slug'iga bog'lash uchun.
   */
  const autoDisabled = (a) => {
    if (!props.permissionPrefix) return false
    if (a.key === Utils.ActionTypes.delete)
      return !accStore.checkPermission(`${props.permissionPrefix}-delete`)
    if (a.key === Utils.ActionTypes.edit)
      return !accStore.checkPermission(`${props.permissionPrefix}-write`)
    return false
  }

  const rowActionsFor = (row) =>
    visibleActions.value
      .filter((a) => (typeof a.visible === 'function' ? a.visible(row) : true))
      .map((a) => ({
        ...a,
        label: typeof a.label === 'function' ? a.label(row) : a.label,
        // icon is normally a 0-arg naive-ui render-prop (UIHelper.renderIcon result); only a (row) => ... accessor takes an arg
        icon: typeof a.icon === 'function' && a.icon.length > 0 ? a.icon(row) : a.icon,
        disabled:
          a.disabled !== undefined
            ? typeof a.disabled === 'function'
              ? a.disabled(row)
              : a.disabled
            : autoDisabled(a)
      }))
  const indexOffset = computed(() => (props.page - 1) * props.perPage)

  const allCols = computed(() => {
    const cols = [...(tableColumns ? tableColumns.columns.value : props.columns)]
    if (props.showIndex) {
      cols.unshift({ key: '__index', width: 56, align: 'center', fixed: 'left' })
    }
    if (visibleActions.value.length || tableColumns) {
      cols.push({
        key: '__actions',
        width: props.actionsTitle ? 100 : 56,
        align: 'center',
        // Qatorlarda amal (⋮) bo'lmasa ustun faqat sarlavhadagi ⊕ uchun — uni o'ngga qotirmaymiz,
        // aks holda gorizontal skrollda bo'sh, soyali yo'lak qolib ketadi.
        fixed: visibleActions.value.length ? 'right' : undefined
      })
    }
    return cols
  })

  // Skeleton ustunlari haqiqiy ustun kengliklarini takrorlaydi, shunda yuklanish
  // tugagach jadval "sakramaydi". Kengligi yo'q ustunlar qolgan joyni teng bo'lishadi.
  const skeletonColStyle = (col) =>
    col.width ? { flex: `0 0 ${col.width}px` } : { flex: '1 1 0', minWidth: 0 }

  const {
    wrapperRef: tableWrapperRef,
    scrollX,
    getKey,
    getWidth,
    onUnstableColumnResize,
    reset: resetColumnFit
  } = useTableColumnFit(allCols, {
    onResize: (key, width) => tableColumns?.setColumnWidth(key, width)
  })

  // «|» bilan sudrab o'zgartirish chegaralari — HAMMA jadvallar uchun bir xil qoida (ustun o'zi bermagan bo'lsa):
  //  • kengligi qat'iy ustun: min = kengligining 60% (kamida 60px), max = 2.5 baravar (kamida +150px), 1000px dan oshmaydi;
  //  • moslashuvchan (keng) ustun: min = o'z minWidth i (yo'q bo'lsa 100px), max = 1000px.
  // Ichki «№» va «amallar» ustunlariga tegilmaydi.
  const RESIZE_MAX = 1000
  const resizeLimits = (col) => {
    if (col.key === '__actions' || col.key === '__index') return { min: col.minWidth ?? col.width, max: col.maxWidth }
    if (col.width) {
      return {
        min: col.minWidth ?? Math.min(col.width, Math.max(60, Math.round(col.width * 0.6))),
        max: col.maxWidth ?? Math.min(RESIZE_MAX, Math.max(col.width + 150, Math.round(col.width * 2.5)))
      }
    }
    return { min: col.minWidth ?? 100, max: col.maxWidth ?? RESIZE_MAX }
  }

  const ndtColumns = computed(() => {
    return allCols.value.map((col) => {
      const limits = resizeLimits(col)
      return {
        key: getKey(col),
        width: getWidth(col),
        minWidth: limits.min,
        maxWidth: limits.max,
        className: col.className,
        resizable: col.resizable ?? true,
        ellipsis:
          col.ellipsis ??
          (slots[`cell-${col.key}`] || col.render
            ? false
            : {
                tooltip: {
                  style: {
                    maxWidth: '300px'
                  }
                }
              }),
        align: col.align,
        fixed: col.fixed,
        tree: col.tree,
        title: () => renderHeader(col),
        render: (row, index) => renderCell(col, row, index)
      }
    })
  })

  const rowKeyFn = (row) => row[props.rowKey]

  // Daraxt jadvali — AKKORDEON. Naive ichki qatorlarni animatsiyasiz qo'yadi/olib
  // tashlaydi, jadval qatori balandligini esa CSS bilan silliq o'zgartirib bo'lmaydi.
  // Shuning uchun FLIP usuli: o'zgarishdan oldin qatorlar o'rni o'lchanadi, keyin
  // PASTDAGI qatorlar eski joyidan yangi joyiga silliq suriladi (`transform`).
  //  • Ochish: pastdagilar pastga suriladi va yangi ichki qatorlarni «ochib» beradi,
  //    yangilar shu vaqtda so'nib chiqadi.
  //  • Yopish: ketayotgan qatorlar so'nadi, pastdagilar shu vaqtda yuqoriga chiqib
  //    ularni yopadi; tugagach qatorlar haqiqatan olib tashlanadi.
  // Ikkala tomon bir xil tezlikda. Davomiyligi CSS'dagi 0.25s bilan bir xil.
  // Katak foni to'liq (`tdColor` = `--surface-section`), shuning uchun suriladigan
  // qatorlar ketayotganlarini to'liq yopadi.
  const ACCORDION_MS = 250
  const ACCORDION_EASE = 'cubic-bezier(0.4, 0, 0.2, 1)'
  const expandedKeys = ref([])
  const leavingKeys = ref(new Set())
  const topRows = computed(() => new Set(props.data))
  const findRow = (key, rows = props.data) => {
    for (const r of rows) {
      if (rowKeyFn(r) === key) return r
      const hit = r.children?.length ? findRow(key, r.children) : null
      if (hit) return hit
    }
    return null
  }
  const descendantKeys = (row, out = []) => {
    for (const c of row?.children || []) {
      out.push(rowKeyFn(c))
      descendantKeys(c, out)
    }
    return out
  }
  const reduceMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

  // `fillScreen` yoqilgan jadvallar uchun. Ekranga sig'adigan qator soni: 1-sahifada pastda bo'sh joy qolsa, sahifa hajmini sig'adigan qatorlar
  // soniga oshirib (masalan 15 → 16) qayta so'raymiz — bo'sh joy haqiqiy qatorlar bilan to'ladi.
  // Joy o'zgarsa (filtrlar keyin yuklanib, sahifa animatsiyasi tugab, oyna kattalashib) qayta tekshiriladi.
  // Foydalanuvchi pagination'da o'zi hajm tanlasa — boshqa tegmaymiz.
  const tableBody = () => tableWrapperRef.value?.querySelector('.n-data-table-base-table-body')
  const tableBodyRows = (body) => body?.querySelectorAll('.n-data-table-tbody > tr.n-data-table-tr')
  let autoPerPage = null // biz so'ragan hajm
  let userPickedSize = false
  let naturalRowHeight = 0 // cho'zilmagan qator balandligi

  watch(
    () => props.perPage,
    (v, old) => {
      if (old != null && v !== autoPerPage) userPickedSize = true
    }
  )

  const fitRowsToScreen = (body, rows) => {
    if (userPickedSize || props.total === null || props.page !== 1 || props.loading) return false
    // Sahifa `per_page` ni qabul qilmadi (handler faqat `page` ni oladi) — qayta so'ramaymiz, aks holda
    // cheksiz qayta yuklash bo'lardi. Faqat bir urinish.
    if (autoPerPage !== null && props.perPage !== autoPerPage) return false
    if (!naturalRowHeight || props.total <= rows.length) return false
    const fits = Math.floor((body.clientHeight + 1) / naturalRowHeight)
    if (fits > props.perPage && fits <= 100) {
      autoPerPage = fits
      emit('change-page', { page: 1, per_page: fits })
      return true
    }
    return false
  }

  // Sahifa to'la bo'lsa ham pastda bir qatordan kichik bo'sh yo'lak qoladi (masalan 16 qator = 640px,
  // joy 667px). Shu qoldiqni qatorlarga teng bo'lib beramiz — oxirgi qator footer'ga tegib turadi.
  // Qatorlar kam bo'lsa (oxirgi sahifa) cho'zmaymiz.
  const rowFillHeight = ref(null)
  const fillRows = () => {
    rowFillHeight.value = null
    if (!props.fillScreen || props.autoHeight || props.loading) return
    nextTick(() => {
      const body = tableBody()
      const rows = tableBodyRows(body)
      if (!body || !rows?.length) return
      const used = Array.from(rows).reduce((sum, r) => sum + r.getBoundingClientRect().height, 0)
      naturalRowHeight = used / rows.length
      if (fitRowsToScreen(body, rows)) return
      if (rows.length < props.perPage) return
      const free = body.clientHeight - used
      if (free <= 0 || free >= naturalRowHeight) return
      rowFillHeight.value = `${Math.floor((body.clientHeight / rows.length) * 100) / 100}px`
    })
  }

  // Jadval qutisi o'lchami o'zgarsa (oyna, filtrlar, sidebar) — qayta hisoblaymiz
  let resizeTimer = null
  const wrapperObserver = new ResizeObserver(() => {
    clearTimeout(resizeTimer)
    resizeTimer = setTimeout(fillRows, 150)
  })
  watch(tableWrapperRef, (el, old) => {
    if (old) wrapperObserver.unobserve(old)
    if (el) wrapperObserver.observe(el)
  })
  onBeforeUnmount(() => {
    clearTimeout(resizeTimer)
    wrapperObserver.disconnect()
  })

  watch(
    () => [props.data, props.loading],
    () => {
      if (props.loading || !props.data?.length) return
      nextTick(() => requestAnimationFrame(fillRows))
    },
    { immediate: true }
  )

  // `rowProps` har qatorga `data-row-key` qo'yadi — DOM'dagi qatorni kalit bo'yicha topish uchun.
  const bodyRows = () =>
    Array.from(tableWrapperRef.value?.querySelectorAll('.n-data-table-tbody tr[data-row-key]') ?? [])
  const slideCells = (tr, from, to, fill) =>
    Array.from(tr.children).map((td) =>
      td.animate([{ transform: `translateY(${from}px)` }, { transform: `translateY(${to}px)` }], {
        duration: ACCORDION_MS,
        easing: ACCORDION_EASE,
        fill
      })
    )

  const expandWithSlide = (keys) => {
    const before = new Map(bodyRows().map((tr) => [tr.dataset.rowKey, tr.getBoundingClientRect().top]))
    expandedKeys.value = keys
    nextTick(() => {
      for (const tr of bodyRows()) {
        const prev = before.get(tr.dataset.rowKey)
        if (prev === undefined) continue // yangi qator — CSS bilan so'nib chiqadi
        const dy = prev - tr.getBoundingClientRect().top
        if (Math.abs(dy) >= 1) slideCells(tr, dy, 0)
      }
    })
  }

  const collapseWithSlide = (closed) => {
    const leaving = closed.flatMap((k) => descendantKeys(findRow(k)))
    const leavingDom = new Set(leaving.map(String))
    // Har bir qolayotgan qator o'zidan YUQORIDAGI ketayotgan qatorlar balandligicha ko'tariladi.
    const movers = []
    let removed = 0
    for (const tr of bodyRows()) {
      if (leavingDom.has(tr.dataset.rowKey)) removed += tr.getBoundingClientRect().height
      else if (removed) movers.push({ tr, shift: removed })
    }
    leavingKeys.value = new Set(leaving)
    const anims = movers.flatMap(({ tr, shift }) => slideCells(tr, 0, -shift, 'forwards'))
    setTimeout(() => {
      expandedKeys.value = expandedKeys.value.filter((k) => !closed.includes(k))
      leavingKeys.value = new Set()
      // Qatorlar olib tashlangach pastdagilar o'z-o'zidan shu joyda turadi — siljishni bekor qilamiz.
      nextTick(() => anims.forEach((a) => a.cancel()))
    }, ACCORDION_MS)
  }

  const onUpdateExpanded = (keys) => {
    // Yopilish animatsiyasi tugamaguncha yangi bosish e'tiborga olinmaydi (aks holda ikki marta yopiladi).
    if (leavingKeys.value.size) return
    const closed = expandedKeys.value.filter((k) => !keys.includes(k))
    const opened = keys.filter((k) => !expandedKeys.value.includes(k))
    if (reduceMotion() || (!closed.length && !opened.length)) {
      expandedKeys.value = keys
      return
    }
    if (closed.length) collapseWithSlide(closed)
    else expandWithSlide(keys)
  }
  // Naive ichki qatorlarni hech qachon «zebra» qilmaydi va tashqi qatorlarni o'z
  // indeksi bo'yicha bo'yaydi. Daraxtda zebrani o'zimiz hisoblaymiz: ko'rinib turgan
  // barcha qatorlar (ochilgan ichkilari bilan) ketma-ket navbatma-navbat bo'yaladi.
  const treeStriped = computed(() => {
    const map = new Map()
    if (!props.striped || !isTreeTable.value) return map
    const open = new Set(expandedKeys.value)
    let s = true
    const walk = (rows) => {
      for (const r of rows) {
        s = !s
        map.set(r, s)
        // `children` ro'yxat yuklanmaguncha `true` (bayroq) bo'lishi mumkin — faqat massivni aylanamiz
        if (open.has(rowKeyFn(r)) && Array.isArray(r.children)) walk(r.children)
      }
    }
    walk(props.data)
    return map
  })
  const mergedRowClassName = (row, index) =>
    [
      props.rowClassName?.(row, index),
      isTreeTable.value && !topRows.value.has(row) && 'ui-table__row--child',
      treeStriped.value.get(row) && 'n-data-table-tr--striped',
      leavingKeys.value.has(rowKeyFn(row)) && 'ui-table__row--leaving'
    ]
      .filter(Boolean)
      .join(' ')

  const onActionSelect = (key, option, row) => {
    if (option.action) {
      option.action(row)
      return
    }
    emit('action', key, row)
  }

  const renderIndexHeader = () => {
    if (props.selectable) {
      return h(UITableSelectAll, {
        checked: props.allSelected,
        label: t('exportPage.checkAll'),
        onToggle: () => emit('toggle-all')
      })
    }
    return '№'
  }

  const renderActionsHeader = () => {
    if (props.actionsTitle) return renderHeaderLabel({ title: props.actionsTitle })
    if (!tableColumns) return null
    return h(UITableColumns, {
      columns: tableColumns.allColumns.value,
      'onUpdate:columns': (v) => tableColumns.setAllColumns(v),
      onReset: () => {
        resetColumnFit()
        tableColumns.reset()
      }
    })
  }

  const renderHeaderLabel = (col) => {
    const label = h(
      NEllipsis,
      {
        class: 'text-sm text-textColor2 w-full leading-[1.2]',
        tooltip: { style: { maxWidth: '300px' } }
      },
      { default: () => col.title }
    )
    // Qisqartma sarlavha (G, R, F ...) — sichqoncha ustiga kelganda to'liq nomi chiqadi.
    // Nuqtali tagchiziq — «bu yerda izoh bor» belgisi.
    if (!col.fullTitle || col.fullTitle === col.title) return label
    return h(
      NTooltip,
      { placement: 'top', style: { maxWidth: '300px' } },
      {
        trigger: () =>
          h(
            'span',
            {
              class:
                'inline-flex max-w-full cursor-help underline decoration-dotted decoration-textColor3 underline-offset-4'
            },
            [label]
          ),
        default: () => col.fullTitle
      }
    )
  }

  const renderSortableHeader = (col) =>
    h(
      UISortButton,
      {
        by: col.key,
        value: props.sortBy,
        order: props.sortOrder,
        onClick: () => emit('sort', col.key)
      },
      { default: () => renderHeaderLabel(col) }
    )

  const renderHeader = (col) => {
    const slotName = `header-${col.key}`
    if (slots[slotName]) return slots[slotName]({ column: col })
    if (col.key === '__index') return renderIndexHeader()
    if (col.key === '__actions') return renderActionsHeader()
    if (col.sortable) return renderSortableHeader(col)
    if (typeof col.title !== 'string') return col.title
    return renderHeaderLabel(col)
  }

  const renderCell = (col, row, index) => {
    const slotName = `cell-${col.key}`
    if (slots[slotName]) return slots[slotName]({ row, index, value: getCellValue(row, col.key) })

    if (col.key === '__index') {
      if (props.selectable) {
        return h(UITableSelectRow, {
          checked: props.selectedKeys.includes(row[props.rowKey]) || props.allSelected,
          disabled: props.allSelected,
          onToggle: () => emit('toggle-row', row)
        })
      }
      return `${indexOffset.value + index + 1}`
    }

    if (col.key === '__actions') {
      const rowActions = rowActionsFor(row)
      if (!rowActions.length) return null
      return h(UITableActionsMenu, {
        options: rowActions,
        deleteWarning: resolveDeleteWarning(row),
        onSelect: (key, option) => onActionSelect(key, option, row)
      })
    }

    if (col.render) return col.render(row, index)

    return getCellValue(row, col.key)
  }

  const rowProps = (row, index) => ({
    'data-row-key': isTreeTable.value ? rowKeyFn(row) : undefined,
    onClick: () => emit('row-click', row, index),
    onContextmenu: (e) => onRowContextmenu(e, row, index),
    style: instance.vnode.props?.onRowClick ? 'cursor: pointer' : undefined
  })

  const contextMenu = reactive({ show: false, x: 0, y: 0, row: null })

  const contextMenuActions = computed(() => (contextMenu.row ? rowActionsFor(contextMenu.row) : []))

  const onRowContextmenu = (e, row, index) => {
    emit('row-contextmenu', e, row, index)
    if (!rowActionsFor(row).length) return
    e.preventDefault()
    contextMenu.row = row
    contextMenu.show = false
    nextTick().then(() => {
      contextMenu.show = true
      contextMenu.x = e.clientX
      contextMenu.y = e.clientY
    })
  }

  const pendingDelete = ref(null)
  const deleteConfirmVisible = ref(false)

  const onSelectContextAction = (key, option) => {
    contextMenu.show = false
    if (key === Utils.ActionTypes.delete) {
      pendingDelete.value = { key, option, row: contextMenu.row }
      deleteConfirmVisible.value = true
      return
    }
    onActionSelect(key, option, contextMenu.row)
  }

  const onConfirmDelete = () => {
    deleteConfirmVisible.value = false
    const pending = pendingDelete.value
    pendingDelete.value = null
    if (pending) onActionSelect(pending.key, pending.option, pending.row)
  }
</script>

<template>
  <!-- Skeleton chizilayotganda spinner qo'shilmaydi (ikki xil yuklanish belgisi
       bo'lib ketmasligi uchun); mavjud ma'lumot ustidan qayta so'rov ketsa esa
       avvalgidek spinner ko'rinadi. -->
  <n-spin
    :show="loading && !empty"
    class="ui-table__spin"
    :class="!autoHeight && 'h-full overflow-auto'"
  >
    <div
      v-if="showSkeleton"
      class="ui-table__wrapper flex flex-col p-1 bg-surface-section rounded-[20px]"
      :class="!autoHeight && 'h-full min-h-[clamp(200px,calc(100vh-100%),600px)]'"
    >
      <!-- `min-h-0`: busiz `min-height: auto` flex elementni kontent balandligidan
           pastga qisqartirmaydi va qatorlar footerni pastga surib yuborardi. -->
      <div ref="skeletonBodyRef" class="flex-1 min-h-0 overflow-hidden rounded-t-2xl">
        <div
          class="flex items-center gap-4 px-4 h-[42px] rounded-t-2xl"
          style="background: var(--table-header)"
        >
          <div v-for="col in allCols" :key="`sh-${col.key}`" :style="skeletonColStyle(col)">
            <n-skeleton height="12px" width="60%" round />
          </div>
        </div>

        <div
          v-for="row in skeletonRows"
          :key="`sr-${row}`"
          class="flex items-center gap-4 px-4 h-[48px] border-b border-table-border"
        >
          <div v-for="col in allCols" :key="`sc-${row}-${col.key}`" :style="skeletonColStyle(col)">
            <n-skeleton height="14px" round />
          </div>
        </div>
      </div>

      <div
        v-if="total !== null || slots.footer"
        class="ui-table__footer rounded-b-2xl px-5 h-[52px] flex items-center justify-end"
        style="background: var(--table-header)"
      >
        <n-skeleton height="16px" width="200px" round />
      </div>
    </div>

    <div v-else-if="empty" class="grid place-items-center" :class="!autoHeight && 'h-full'">
      <slot name="empty">
        <NoDataPicture />
      </slot>
    </div>

    <div
      v-else
      ref="tableWrapperRef"
      class="ui-table__wrapper flex flex-col p-1 bg-surface-section rounded-[20px]"
      :class="[
        !autoHeight && 'h-full min-h-[clamp(200px,calc(100vh-100%),600px)]',
        total === null && !slots.footer && 'ui-table__wrapper--no-footer'
      ]"
      :style="rowFillHeight && { '--ui-row-fill': rowFillHeight }"
    >
      <n-data-table
        class="ui-table__table flex-1"
        :flex-height="!autoHeight"
        :columns="ndtColumns"
        :data="data"
        :size="size"
        :row-key="rowKeyFn"
        :bordered="bordered"
        :single-column="!rowBorder"
        :single-line="!columnBorder"
        :striped="striped && !isTreeTable"
        :scroll-x="scrollX"
        :row-props="rowProps"
        :row-class-name="mergedRowClassName"
        :expanded-row-keys="expandedKeys"
        :on-load="onLoad"
        :render-expand-icon="renderExpandIcon"
        :indent="indent"
        :children-key="childrenKey"
        @unstable-column-resize="onUnstableColumnResize"
        @update:expanded-row-keys="onUpdateExpanded"
      />

      <div
        v-if="total !== null || slots.footer"
        class="ui-table__footer rounded-b-2xl px-5"
        style="background: var(--table-header)"
      >
        <slot name="footer">
          <UIPagination
            :page="page"
            :per_page="perPage"
            :total="total"
            @change-page="(v) => emit('change-page', v)"
          />
        </slot>
      </div>
    </div>
  </n-spin>

  <n-dropdown
    v-if="contextMenuActions.length"
    size="small"
    placement="bottom-start"
    trigger="manual"
    :x="contextMenu.x"
    :y="contextMenu.y"
    :options="contextMenuActions"
    :show="contextMenu.show"
    :on-clickoutside="() => (contextMenu.show = false)"
    @select="onSelectContextAction"
  />

  <UIDeleteConfirm
    v-model:visible="deleteConfirmVisible"
    :warning="resolveDeleteWarning(pendingDelete?.row)"
    @confirm="onConfirmDelete"
  />
</template>

<style scoped>
  /* n-spin o'z kontentini balandligi bo'lmagan div ichiga o'raydi — shu sababli jadval
     o'ramidagi `h-full` hech qachon hal bo'lmay, `min-height` ustun kelardi va pagination
     konteyner tubiga emas, qatorlardan keyin osilib qolardi. Ota-element balandligi aniq
     bo'lmagan sahifalarda `height: 100%` `auto` ga aylanadi, ya'ni ular o'zgarishsiz qoladi. */
  .ui-table__spin :deep(.n-spin-content) {
    height: 100%;
  }

  /* `fillRows` hisoblagan balandlik: to'la sahifa qatorlari jadval qutisini oxirigacha to'ldiradi. */
  .ui-table__table :deep(.n-data-table-tbody > .n-data-table-tr) {
    height: var(--ui-row-fill, auto);
  }

  .ui-table__table :deep(.n-data-table-table),
  .ui-table__table :deep(.n-data-table-th:first-child) {
    border-top-left-radius: 16px !important;
  }

  .ui-table__table :deep(.n-data-table-table),
  .ui-table__table :deep(.n-data-table-th:last-child) {
    border-top-right-radius: 16px !important;
  }

  /* Footer (pagination) bo'lmasa oxirgi qator kartaning pastki chetiga tegib turadi:
     uning ajratuvchi chizig'i va to'g'ri burchakli (striped bo'lsa kulrang) kataklari
     kartaning 20px yumaloq burchagidan chiqib, "kesilgan" ko'rinardi. */
  .ui-table__wrapper--no-footer :deep(.n-data-table-wrapper),
  .ui-table__wrapper--no-footer :deep(.n-data-table-table) {
    border-bottom-left-radius: 16px;
    border-bottom-right-radius: 16px;
  }

  .ui-table__wrapper--no-footer
    :deep(.n-data-table-tbody .n-data-table-tr:last-child .n-data-table-td) {
    border-bottom: none;
  }

  .ui-table__wrapper--no-footer
    :deep(.n-data-table-tbody .n-data-table-tr:last-child .n-data-table-td:first-child) {
    border-bottom-left-radius: 16px;
  }

  .ui-table__wrapper--no-footer
    :deep(.n-data-table-tbody .n-data-table-tr:last-child .n-data-table-td:last-child) {
    border-bottom-right-radius: 16px;
  }

  /* Daraxt (akkordeon): yangi ichki qatorlar so'nib chiqadi, ketayotganlari so'nadi —
     pastdagi qatorlarni JS surib beradi. Davomiyligi JS'dagi `ACCORDION_MS` (250ms)
     bilan bir xil bo'lishi kerak. */
  .ui-table__table :deep(.ui-table__row--child > .n-data-table-td) {
    animation: ui-table-row-in 0.25s cubic-bezier(0.4, 0, 0.2, 1) both;
  }

  .ui-table__table :deep(.ui-table__row--leaving > .n-data-table-td) {
    animation: ui-table-row-out 0.25s cubic-bezier(0.4, 0, 0.2, 1) both;
  }

  @keyframes ui-table-row-in {
    from {
      opacity: 0;
    }
  }

  @keyframes ui-table-row-out {
    to {
      opacity: 0;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .ui-table__table :deep(.ui-table__row--child > .n-data-table-td),
    .ui-table__table :deep(.ui-table__row--leaving > .n-data-table-td) {
      animation: none;
    }
  }
</style>
