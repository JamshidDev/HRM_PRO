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
      created_at: '2026-12-07 09:05:41',
      read_at: null,
      data: {
        v: 3,
        kind: 'report.attendance_daily',
        category: 'report',
        alert: 'info',
        title: 'Davomat: 07.12.2026',
        message: 'Bugun 963 kishi keldi, 105 kishi kelmadi. 5 ta holatni tekshiring.',
        blocks: [
          { type: 'meta', text: '**09:05 holati** · «Toshkent temir yo\'l uzeli» AJ' },
          { type: 'section', title: 'Umumiy' },
          {
            type: 'table',
            columns: [
              { key: 'k', label: 'Holat' },
              { key: 'v', label: 'Soni', align: 'right' }
            ],
            rows: [
              { k: 'Davomat', v: '90,2%' },
              { k: 'Jami xodim', v: 1240 },
              { k: 'Keldi', v: 963 },
              { k: '↳ turniket', v: 911 },
              { k: '↳ mobil ilova', v: 52 },
              { k: 'Kech keldi (kelganlar ichida)', v: 41, _severity: 'warning' },
              { k: 'Kelmadi', v: 105, _severity: 'danger' },
              { k: '↳ grafik bo\'yicha', v: 87 },
              { k: '↳ grafigi yo\'q', v: 18 },
              { k: 'Sababli', v: 136 },
              { k: 'Smena boshlanmagan', v: 36 }
            ],
            note: 'Kelganlar + kelmaganlar + sababli + smenasi boshlanmagan = jami xodim. Davomat darajasi — dashboard\'dagidek: kelishi kerak bo\'lganlardan (sababli va smenasi boshlanmaganlarsiz) qanchasi keldi.'
          },
          { type: 'section', title: 'Bo\'limlar', text: 'Eng ko\'p kelmagan 10 tasi (48 dan).' },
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
            ].sort((x, y) => y[2] - x[2]).map(([d, c, a]) => ({ d, c, a })),
            total_rows: 48
          },
          { type: 'section', title: 'Sabablar', text: '«Kelmadi»ga qo\'shilmaydi.' },
          {
            type: 'table',
            columns: [
              { key: 'k', label: 'Sabab' },
              { key: 'v', label: 'Soni', align: 'right' }
            ],
            rows: [
              { k: 'Ta\'til', v: 64 },
              { k: 'Dam olish kuni', v: 31 },
              { k: 'Kasallik', v: 17 },
              { k: 'Xizmat safari', v: 12 },
              { k: 'Turniketdan ozod', v: 5 },
              { k: 'Harbiy yig\'in', v: 4 },
              { k: 'Tizimdan ozod', v: 3 }
            ],
            note: 'Xodim bir vaqtda bir nechta sababga ega bo\'lishi mumkin — turlar yig\'indisi jamidan katta bo\'lishi mumkin.'
          },
          { type: 'section', title: 'Tekshiring' },
          {
            type: 'callout',
            severity: 'warning',
            title: '5 ta holat',
            items: [
              '6 xodim 3 kundan beri sababsiz kelmayapti.',
              '4 xodimning ta\'tili kecha tugadi, bugun kelmadi.',
              '2 turniket oflayn (06.12, 22:14 dan) — o\'tishlar yozilmayapti.',
              '18 xodimda ish grafigi yo\'q — «kelmadi» bo\'lib chiqyapti.',
              '9 xodimning yuz rasmi turniketda yo\'q — o\'ta olmaydi.'
            ]
          },
          { type: 'meta', text: 'Hisobot 07.12.2026 kuni soat 09:05 holatiga ko\'ra tayyorlangan — undan keyin kelganlar hisobga olinmagan. Har bir holat bo\'yicha xodimlarning to\'liq ro\'yxatini (kim keldi, kim kelmadi va sababi) Turniket dashboard\'ida ko\'rish mumkin.' }
        ],
        actions: [{ key: 'open', label: 'Dashboardni ochish', style: 'primary', target: { type: 'screen', route: '/turnstile/dashboard' } }]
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
        title: 'Davomat hisoboti: 07.12.2026',
        message: '100 kishi kelmadi, yarmi 3 bo\'limda: Toshkent uzeli, Lokomotiv deposi №2, Vagon xo\'jaligi.',
        blocks: [
          { type: 'meta', text: '**09:30 holati** · Kadrlar boshqarmasi · 48 bo\'lim' },
          {
            type: 'stats',
            items: [
              { label: 'Jami xodim', value: 1240, delta: 2 },
              { label: 'Vaqtida keldi', value: 1102, delta: -10, good: 'up', severity: 'success' },
              { label: 'Kechikdi', value: 38, delta: -5, good: 'down', severity: 'warning' },
              { label: 'Kelmadi', value: 100, delta: 17, good: 'down', severity: 'danger' }
            ],
            note: 'Kechagi kun (06.12.2026) bilan bir xil mezonda solishtirildi.'
          },
          { type: 'section', title: 'Bo\'limlar', text: 'Eng ko\'p kelmagan 8 tasi (48 dan).' },
          {
            type: 'table',
            columns: [
              { key: 'd', label: 'Bo\'lim' },
              { key: 't', label: 'Xodim', align: 'right' },
              { key: 'c', label: 'Vaqtida', align: 'right' },
              { key: 'l', label: 'Kechikdi', align: 'right', severity: 'warning' },
              { key: 'a', label: 'Kelmadi', align: 'right', severity: 'danger' }
            ],
            rows: attendanceRows.map(([d, t, c, l, a, delta]) => ({
              d,
              t,
              c,
              l,
              a: { value: a, delta, good: 'down' }
            })),
            total_rows: 48,
            note: 'To\'liq jadval (48 bo\'lim, 1 240 xodim) biriktirilgan Excel faylda.'
          },
          { type: 'section', title: 'Tekshiring' },
          {
            type: 'callout',
            severity: 'warning',
            title: '3 ta holat',
            items: [
              '12 xodim 3 kundan beri sababsiz kelmayapti.',
              '4 bo\'limda turniket 2 kundan beri ma\'lumot bermayapti.',
              '7 xodimda ish grafigi yo\'q.'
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
            url: csv([['Bo\'lim', 'Xodim', 'Vaqtida keldi', 'Kechikdi', 'Kelmadi'], ...attendanceRows.map((r) => r.slice(0, 5))])
          },
          { id: 'f2', name: 'kelmaganlar_royxati_07-12-2026.pdf', mime: 'application/pdf', size: 114688, expires_at: in90, url: SAMPLE_PDF }
        ],
        actions: [
          { key: 'open', label: 'Davomatni ochish', style: 'primary', target: { type: 'screen', route: '/turnstile/dashboard' } },
          { key: 'excel', label: 'Excel yuklab olish', type: 'download', file_id: 'f1' }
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
        title: 'Hujjatlar: 07.12.2026',
        message: '6 ta hujjatni bugun imzolash kerak.',
        blocks: [
          { type: 'meta', text: '**08:00 holati**' },
          {
            type: 'stats',
            items: [
              { label: 'Bugun tugaydi', value: 6, delta: 2, good: 'down', severity: 'warning' },
              { label: 'Jarayonda', value: 57, delta: 3, good: 'down' },
              { label: 'Kecha tasdiqlandi', value: 24, delta: 9, good: 'up', severity: 'success' }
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
        title: 'Imzolash kerak: Buyruq №45',
        message: '10.12.2026, 18:00 gacha imzolang.',
        blocks: [
          {
            type: 'fields',
            items: [
              { label: 'Muddat', value: '10.12.2026, 18:00', severity: 'warning' },
              { label: 'Turi', value: 'Ishga qabul' },
              { label: 'Xodim', value: 'Aliyev Sardor' },
              { label: 'Hujjat', value: 'Buyruq №45' }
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
        message: '№118 ta\'til arizasi. Rad etdi: Karimova D.',
        blocks: [
          { type: 'callout', severity: 'danger', title: 'Sabab', items: ['Bu sana boshqa xodimga berilgan. Boshqa sana tanlang.'] }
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
        message: '1-yanvar 2027 dan kuchga kiradi. Tanishib chiqing.',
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
        message: '2027-yil grafigini 20-dekabrgacha kiriting. Namuna va yo\'riqnoma ilovada.',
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
        title: 'Hisobingizga vebdan kirildi',
        message: 'Bu siz bo\'lmasangiz — seansni tugating va parolni almashtiring.',
        blocks: [
          {
            type: 'fields',
            items: [
              { label: 'Vaqt', value: '06.12.2026, 11:04' },
              { label: 'Brauzer', value: 'Chrome 131' },
              { label: 'Qurilma', value: 'Windows 11' },
              { label: 'IP', value: '192.168.82.14' }
            ]
          }
        ],
        actions: [{ key: 'sessions', label: 'Seanslar', style: 'primary', target: { type: 'screen', route: '/profile' } }]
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
