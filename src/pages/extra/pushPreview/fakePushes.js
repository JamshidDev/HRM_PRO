// Sinov uchun soxta push'lar (v3 tuzilmasi) — faqat dev'dagi «Push ko'rinishlari» sahifasi uchun.
import dayjs from 'dayjs'

const now = (min = 0) => dayjs().subtract(min, 'minute').format('YYYY-MM-DD HH:mm:ss')
const csv = (rows) => 'data:text/csv;charset=utf-8,' + encodeURIComponent(rows.map((r) => r.join(';')).join('\n'))
const SAMPLE_PDF = '/terms/FaceID_UZ.pdf'
const in90 = dayjs().add(90, 'day').format('YYYY-MM-DD')

const attendanceRows = [
  ['Toshkent temir yo\'l uzeli', 186, 158, 7, 21, 4],
  ['Lokomotiv deposi №2', 142, 121, 5, 16, 3],
  ['Vagon xo\'jaligi', 98, 82, 4, 12, -2],
  ['Yo\'l masofasi PCh-4', 120, 106, 3, 11, 0],
  ['Signalizatsiya va aloqa', 74, 63, 2, 9, 5],
  ['Yuk tashish boshqarmasi', 66, 57, 2, 7, -1],
  ['Moliya bo\'limi', 31, 28, 1, 2, 0],
  ['Kadrlar bo\'limi', 45, 42, 1, 2, -1]
]

export const FAKE_PUSHES = [
  {
    key: 'hr-attendance',
    label: 'HR kunlik davomati (09:05, o\'z korxonasi) — dashboard bilan bir xil',
    item: {
      id: 'fake-hr-attendance',
      created_at: now(1),
      read_at: null,
      data: {
        v: 3,
        kind: 'report.attendance_daily',
        category: 'report',
        alert: 'info',
        title: 'Kunlik davomat: 07.12.2026',
        message:
          '«Toshkent mintaqaviy temir yo\'l uzeli» AJ bo\'yicha bugungi davomat: kimlar ishga keldi, kimlar kelmadi va qanday sabab bilan, bo\'limlar kesimida. Hisobot ichida bugun e\'tibor berish kerak bo\'lgan holatlar ham ko\'rsatilgan.',
        blocks: [
          { type: 'meta', text: 'Ma\'lumot holati: 07.12.2026, 09:05 · Tayyorlandi: 07.12.2026, 09:05:41' },
          { type: 'section', n: 1, title: 'Umumiy holat', text: 'Korxonadagi barcha xodimlar — dashboard\'dagi «Bugungi davomat» bilan bir xil.' },
          {
            type: 'table',
            columns: [
              { key: 'k', label: 'Ko\'rsatkich' },
              { key: 'v', label: 'Soni', align: 'right' },
              { key: 'p', label: 'Ulushi', align: 'right' }
            ],
            rows: [
              { k: 'Jami xodim', v: 1240, p: '100%' },
              { k: 'Kelganlar', v: 963, p: '77,7%', _target: { type: 'screen', route: '/turnstile/dashboard' } },
              { k: '↳ turniket orqali', v: 911, p: '' },
              { k: '↳ mobil ilova orqali', v: 52, p: '' },
              { k: '↳ shundan kech kelgan', v: 41, p: '' },
              { k: 'Kelmaganlar', v: 105, p: '8,5%', _severity: 'danger', _target: { type: 'screen', route: '/turnstile/dashboard' } },
              { k: '↳ ish kuni, sababsiz', v: 87, p: '' },
              { k: '↳ ish grafigi yo\'q', v: 18, p: '' },
              { k: 'Sababli (ta\'til, dam olish, kasallik va b.)', v: 136, p: '11,0%' },
              { k: 'Smenasi hali boshlanmagan', v: 36, p: '2,9%' }
            ],
            note: 'Kelganlar + kelmaganlar + sababli + smenasi boshlanmagan = jami xodim (963 + 105 + 136 + 36 = 1 240).'
          },
          { type: 'section', n: 2, title: 'Bo\'limlar kesimi', text: 'Eng ko\'p kelmagan 10 ta bo\'lim (jami 48), eng ko\'pi pastda. To\'liq ro\'yxat dashboardda.' },
          {
            type: 'table',
            columns: [
              { key: 'd', label: 'Bo\'lim' },
              { key: 'c', label: 'Keldi', align: 'right' },
              { key: 'a', label: 'Kelmadi', align: 'right', severity: 'danger' }
            ],
            rows: [
              ['Lokomotiv deposi №2', 123, 19],
              ['Vagon xo\'jaligi', 84, 14],
              ['Yo\'l masofasi PCh-4', 109, 11],
              ['Signalizatsiya va aloqa', 65, 9],
              ['Yuk tashish bo\'limi', 58, 8],
              ['Stansiya «Toshkent»', 81, 7],
              ['Energiya ta\'minoti', 51, 6],
              ['Ta\'mirlash sexi', 44, 5],
              ['Moliya bo\'limi', 29, 2],
              ['Kadrlar bo\'limi', 24, 1]
            ].sort((x, y) => x[2] - y[2]).map(([d, c, a]) => ({ d, c, a, _target: { type: 'screen', route: '/turnstile/dashboard' } })),
            total_rows: 48
          },
          { type: 'section', n: 3, title: 'Sabab turlari', text: 'Bugun ishda bo\'lmasa ham sababi bor xodimlar — ular «kelmaganlar» qatoriga qo\'shilmaydi. Jami «Umumiy holat»dagi «Sababli» qatoriga teng.' },
          {
            type: 'table',
            columns: [
              { key: 'k', label: 'Turi' },
              { key: 'v', label: 'Soni', align: 'right' }
            ],
            rows: [
              { k: 'Ta\'tilda', v: 64 },
              { k: 'Dam olish kuni', v: 31 },
              { k: 'Kasallik varaqasi', v: 17 },
              { k: 'Xizmat safari', v: 12 },
              { k: 'Harbiy yig\'in', v: 4 },
              { k: 'Turniketdan ozod', v: 5 },
              { k: 'Tizim bo\'yicha ozod', v: 3 }
            ],
            note: 'Xodim bir vaqtda bir nechta sababga ega bo\'lishi mumkin — turlar yig\'indisi jamidan katta bo\'lishi mumkin.'
          },
          { type: 'section', n: 4, title: 'E\'tibor talab qiladi' },
          {
            type: 'callout',
            severity: 'warning',
            title: 'Bugun tekshirish kerak — 5 ta holat',
            items: [
              { text: '6 xodim 3 kundan beri sababsiz kelmayapti — ta\'til, kasallik yoki safar rasmiylashtirilmagan bo\'lishi mumkin.', target: { type: 'screen', route: '/turnstile/dashboard' } },
              { text: '2 ta turniket qurilmasi oflayn (oxirgi aloqa 06.12.2026, 22:14) — undagi o\'tishlar hisobga tushmayapti.', target: { type: 'screen', route: '/turnstile/devices' } },
              { text: '18 xodimga ish grafigi biriktirilmagan — shu sabab ular «kelmagan» bo\'lib ko\'rinyapti.', target: { type: 'screen', route: '/turnstile/schedule' } },
              { text: '4 xodimning ta\'tili kecha tugagan, lekin bugun ishga kelmadi — ta\'til uzaytirilganini tekshiring.', target: { type: 'screen', route: '/turnstile/dashboard' } },
              { text: '9 xodimning yuz rasmi turniketga yuklanmagan — ular turniketdan o\'ta olmaydi.', target: { type: 'screen', route: '/turnstile/dashboard' } }
            ]
          }
        ],
        actions: [
          { key: 'open', label: 'Dashboardni ochish', style: 'primary', target: { type: 'screen', route: '/turnstile/dashboard' } }
        ]
      }
    }
  },
  {
    key: 'report',
    label: 'Kunlik hisobot — jadval, delta, ogohlantirish, 2 fayl',
    item: {
      id: 'fake-report',
      created_at: now(2),
      read_at: null,
      data: {
        v: 3,
        kind: 'report.daily_attendance',
        category: 'report',
        severity: 'info',
        alert: 'info',
        title: 'Kunlik davomat hisoboti: 07.12.2026',
        message:
          'Asosiy masala: 100 nafar xodim kelmadi, ularning 49 tasi 3 ta bo\'limda. Avval Toshkent uzeli, Lokomotiv deposi №2 va Vagon xo\'jaligi bilan ishlash kerak.',
        blocks: [
          { type: 'meta', text: '07.12.2026, 09:30 holati · Kadrlar boshqarmasi · 312 bo\'lim' },
          {
            type: 'stats',
            items: [
              { label: 'Jami xodim', value: 1240 },
              { label: 'Keldi', value: 1102, delta: 12, good: 'up', severity: 'success' },
              { label: 'Kechikdi', value: 38, delta: -5, good: 'down', severity: 'warning' },
              { label: 'Kelmadi', value: 100, delta: 17, good: 'down', severity: 'danger' }
            ],
            note: 'Kechagi kun (06.12.2026) bilan bir xil mezonda solishtirildi.'
          },
          { type: 'section', n: 1, title: 'Bo\'limlar kesimi', text: 'Eng ko\'p kelmaganlar. Qatorni bossangiz bo\'lim davomati ochiladi.' },
          {
            type: 'table',
            columns: [
              { key: 'd', label: 'Bo\'lim' },
              { key: 't', label: 'Xodim', align: 'right' },
              { key: 'c', label: 'Keldi', align: 'right' },
              { key: 'l', label: 'Kechikdi', align: 'right', severity: 'warning' },
              { key: 'a', label: 'Kelmadi', align: 'right', severity: 'danger' }
            ],
            rows: attendanceRows.map(([d, t, c, l, a, delta]) => ({
              d,
              t,
              c,
              l,
              a: { value: a, delta, good: 'down' },
              _target: { type: 'screen', route: '/turnstile/dashboard' }
            })),
            total_rows: 312,
            note: 'To\'liq jadval (312 bo\'lim, 1 240 xodim) biriktirilgan Excel faylda.'
          },
          { type: 'section', n: 2, title: 'E\'tibor talab qiladi' },
          {
            type: 'callout',
            severity: 'warning',
            title: '3 ta masala',
            items: [
              '12 nafar xodim 3 kundan beri kelmayapti — sababi kiritilmagan.',
              { text: '4 ta bo\'limda turniket ma\'lumoti 2 kundan beri kelmayapti.', target: { type: 'screen', route: '/turnstile/devices' } },
              '7 nafar xodimning ish grafigi biriktirilmagan.'
            ]
          }
        ],
        attachments: [
          {
            id: 'f1',
            name: 'davomat_07-12-2026.xlsx',
            mime: 'text/csv',
            size: 49211,
            expires_at: in90,
            url: csv([['Bo\'lim', 'Xodim', 'Keldi', 'Kechikdi', 'Kelmadi'], ...attendanceRows.map((r) => r.slice(0, 5))])
          },
          { id: 'f2', name: 'kelmaganlar_royxati_07-12-2026.pdf', mime: 'application/pdf', size: 114688, expires_at: in90, url: SAMPLE_PDF }
        ],
        actions: [
          { key: 'open', label: 'Davomat sahifasini ochish', style: 'primary', target: { type: 'screen', route: '/turnstile/dashboard' } },
          { key: 'excel', label: 'Excel\'ni yuklab olish', type: 'download', file_id: 'f1' }
        ]
      }
    }
  },
  {
    key: 'report-small',
    label: 'Kichik hisobot — faqat kartalar, faylsiz',
    item: {
      id: 'fake-report-small',
      created_at: now(30),
      read_at: null,
      data: {
        v: 3,
        kind: 'report.daily_documents',
        category: 'report',
        alert: 'info',
        title: 'Hujjatlar bo\'yicha kunlik holat',
        message: 'Kecha 24 ta hujjat tasdiqlandi. 6 ta hujjatning imzolash muddati bugun tugaydi.',
        blocks: [
          { type: 'meta', text: '07.12.2026, 08:00 holati' },
          {
            type: 'stats',
            items: [
              { label: 'Tasdiqlandi', value: 24, delta: 9, good: 'up' },
              { label: 'Jarayonda', value: 57, delta: 3, good: 'down' },
              { label: 'Bugun muddati', value: 6, severity: 'warning' }
            ]
          }
        ],
        actions: [{ key: 'open', label: 'Hujjatlarni ochish', style: 'primary', target: { type: 'screen', route: '/docflow/conf-command' } }]
      }
    }
  },
  {
    key: 'document',
    label: 'Hujjat imzolashga keldi — hujjat kartasi',
    item: {
      id: 'fake-document',
      created_at: now(45),
      read_at: null,
      data: {
        v: 3,
        kind: 'document.sign_request',
        category: 'document',
        alert: 'info',
        title: 'Hujjat imzolash uchun yuborildi',
        message: '№45 buyruq sizga imzolash uchun yuborildi.',
        blocks: [
          {
            type: 'fields',
            items: [
              { label: 'Hujjat', value: 'Buyruq №45' },
              { label: 'Turi', value: 'Ishga qabul qilish' },
              { label: 'Xodim', value: 'Aliyev Sardor' },
              { label: 'Imzolash muddati', value: '10.12.2026, 18:00', severity: 'warning' }
            ]
          }
        ],
        target: { type: 'document', model: 'commands', id: 45 },
        actions: [{ key: 'open', label: 'Hujjatni ochish', style: 'primary', target: { type: 'document', model: 'commands', id: 45 } }]
      }
    }
  },
  {
    key: 'rejected',
    label: 'Ariza rad etildi — qizil, sabab bilan',
    item: {
      id: 'fake-rejected',
      created_at: now(90),
      read_at: '2026-12-07 08:00:00',
      data: {
        v: 3,
        kind: 'document.rejected',
        category: 'document',
        alert: 'error',
        severity: 'danger',
        title: 'Arizangiz rad etildi',
        message: '№118 ta\'til arizangiz rad etildi. Rad etgan: Karimova D.',
        blocks: [
          { type: 'callout', severity: 'danger', title: 'Rad etish sababi', items: ['Ta\'til grafigida bu sana boshqa xodimga berilgan. Boshqa sanani tanlang.'] }
        ],
        actions: [{ key: 'open', label: 'Arizani ochish', style: 'primary', target: { type: 'document', model: 'worker-application', id: 118 } }]
      }
    }
  },
  {
    key: 'news',
    label: 'Yangilik — rasm va PDF fayl',
    item: {
      id: 'fake-news',
      created_at: now(60 * 20),
      read_at: null,
      data: {
        v: 3,
        kind: 'news.message',
        category: 'news',
        alert: 'success',
        title: 'Ichki mehnat tartibi qoidalari yangilandi',
        message: '2027-yil 1-yanvardan ichki mehnat tartibi qoidalarining yangi tahriri kuchga kiradi. Hujjat bilan tanishib chiqing.',
        attachments: [{ id: 'n1', name: 'ichki_tartib_qoidalari_2027.pdf', mime: 'application/pdf', size: 1468006, expires_at: in90, url: SAMPLE_PDF }],
        actions: [{ key: 'read', label: 'Hujjatni ko\'rish', style: 'primary', type: 'download', file_id: 'n1' }]
      }
    }
  },
  {
    key: 'admin-files',
    label: 'Admin xabari — 3 fayl, biri muddati o\'tgan',
    item: {
      id: 'fake-admin',
      created_at: now(60 * 26),
      read_at: null,
      data: {
        v: 3,
        kind: 'news.message',
        category: 'news',
        alert: 'info',
        title: 'Yillik ta\'til grafigini tasdiqlash',
        message: 'Bo\'limlar 2027-yil ta\'til grafigini 20-dekabrgacha tizimga kiritishi kerak. Namuna va yo\'riqnoma ilova qilingan.',
        attachments: [
          { id: 'a1', name: 'tatil_grafigi_namuna.xlsx', mime: 'text/csv', size: 22528, expires_at: in90, url: csv([['F.I.Sh.', 'Boshlanish', 'Tugash']]) },
          { id: 'a2', name: 'yoriqnoma.pdf', mime: 'application/pdf', size: 356352, expires_at: in90, url: SAMPLE_PDF },
          { id: 'a3', name: 'otgan_yil_grafigi.xlsx', size: 30720, expired: true }
        ]
      }
    }
  },
  {
    key: 'security',
    label: 'Xavfsizlik — vebdan kirish',
    item: {
      id: 'fake-security',
      created_at: now(60 * 30),
      read_at: null,
      data: {
        v: 3,
        kind: 'security.login',
        category: 'security',
        alert: 'warning',
        title: 'Hisobingizga veb orqali kirildi',
        message: 'Agar bu siz bo\'lmasangiz, seansni darhol tugating va parolni almashtiring.',
        blocks: [
          {
            type: 'fields',
            items: [
              { label: 'Brauzer', value: 'Chrome 131' },
              { label: 'Qurilma', value: 'Windows 11' },
              { label: 'IP manzil', value: '192.168.82.14' },
              { label: 'Vaqt', value: '06.12.2026, 11:04' }
            ]
          }
        ],
        actions: [{ key: 'sessions', label: 'Seanslarni ko\'rish', style: 'primary', target: { type: 'screen', route: '/profile' } }]
      }
    }
  },
  {
    key: 'legacy',
    label: 'Eski format (v2) — moslik tekshiruvi',
    item: {
      id: 'fake-legacy',
      created_at: now(60 * 50),
      read_at: '2026-12-05 10:00:00',
      data: {
        title: { uz: 'Tizimda texnik ishlar', ru: 'Технические работы', en: 'Maintenance' },
        message: { uz: 'Bugun 22:00 dan 23:00 gacha tizimda texnik ishlar olib boriladi.', ru: 'Сегодня с 22:00 до 23:00 технические работы.', en: 'Maintenance tonight 22:00–23:00.' },
        type: 'warning',
        alert: 'warning',
        action: { type: 'warning' },
        image_url: null
      }
    }
  }
]
