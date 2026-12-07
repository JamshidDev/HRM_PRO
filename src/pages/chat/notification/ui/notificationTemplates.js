// Bildirishnoma uchun tayyor xabarlar — tanlanganda sarlavha va matn 3 tilda birdan to'ladi,
// keyin kerak bo'lsa qo'lda tahrirlanadi.
// `uz` — YANGI alifboda (Ö ö, Ğ ğ, Ş ş, Ç ç).
// Nomi: i18n `notificationPage.templates.<key>`.
// 00.00.0000 / 00:00 — yuborishdan oldin qo'lda haqiqiy sana va soatga almashtiriladi.

export const notificationTemplates = [
  // Tayyor hisobot — matn yozilmaydi, har qabul qiluvchi o'z korxonasi bo'yicha bugungi hisobotni oladi.
  {
    key: 'attendance_report',
    report: 'attendance_daily',
    label: {
      uz: 'Kunlik davomat hisoboti',
      ru: 'Ежедневный отчёт о посещаемости',
      en: 'Daily attendance report'
    },
    hint: {
      uz: "Matn yozilmaydi: har bir qabul qiluvchi o'z korxonasi bo'yicha bugungi davomat hisobotini (bo'limlar, sabablar, e'tibor talab qiladigan holatlar) oladi. Faqat kimlarga yuborishni tanlang.",
      ru: 'Текст не нужен: каждый получатель получит сегодняшний отчёт о посещаемости по своей организации (подразделения, причины, случаи, требующие внимания). Выберите только получателей.',
      en: 'No text needed: each recipient gets today’s attendance report for their own organization (departments, reasons, cases needing attention). Just choose the recipients.'
    }
  },
  {
    key: 'works_in_progress',
    title: {
      uz: 'Tizimda texnik işlar olib borilmoqda',
      ru: 'В системе ведутся технические работы',
      en: 'Technical work in progress'
    },
    message: {
      uz:
        'Hurmatli foydalanuvçilar! Hozir tizimda texnik işlar olib borilmoqda. Şu sababli ayrim ' +
        'sahifalar sekin oçilişi yoki vaqtinçalik xatolik berişi mumkin. Noqulaylik uçun uzr söraymiz.',
      ru:
        'Уважаемые пользователи! Сейчас в системе ведутся технические работы. Поэтому некоторые ' +
        'страницы могут открываться медленно или временно выдавать ошибки. Приносим извинения за неудобства.',
      en:
        'Dear users! Technical work is currently underway in the system. Some pages may load slowly ' +
        'or show temporary errors. We apologise for the inconvenience.'
    }
  },
  {
    key: 'maintenance_tonight',
    title: {
      uz: 'Rejali profilaktika işlari',
      ru: 'Плановые профилактические работы',
      en: 'Scheduled maintenance'
    },
    message: {
      uz:
        'Hurmatli foydalanuvçilar! 00.00.0000 kuni soat 00:00 dan 00:00 gaça tizimda profilaktika işlari ' +
        'ötkaziladi. Şu vaqtda tizim vaqtinçalik işlamasligi mumkin. Muhim işlaringizni oldinroq ' +
        'yakunlab qöyişingizni söraymiz.',
      ru:
        'Уважаемые пользователи! 00.00.0000 с 00:00 до 00:00 в системе будут проводиться ' +
        'профилактические работы. В это время система может быть временно недоступна. Просим заранее ' +
        'завершить важные дела.',
      en:
        'Dear users! On 00.00.0000 from 00:00 to 00:00 scheduled maintenance will be carried out. The system ' +
        'may be temporarily unavailable during this time. Please finish any important work in advance.'
    }
  },
  {
    key: 'slow_work',
    title: {
      uz: 'Tizim sekin işlamoqda',
      ru: 'Система работает медленно',
      en: 'The system is running slowly'
    },
    message: {
      uz:
        'Hozir tizimda vaqtinçalik uzilişlar va sekinlaşiş kuzatilmoqda. Mutaxassislarimiz muammoni ' +
        'bartaraf etiş ustida işlamoqda. Iltimos, bir oz kutib, sahifani qayta yuklang.',
      ru:
        'Сейчас в системе наблюдаются временные сбои и замедления. Наши специалисты уже работают над ' +
        'устранением проблемы. Пожалуйста, подождите немного и обновите страницу.',
      en:
        'We are currently experiencing temporary outages and slowdowns. Our specialists are already ' +
        'working on a fix. Please wait a little and reload the page.'
    }
  },
  {
    key: 'issue_fixed',
    title: {
      uz: 'Muammo bartaraf etildi',
      ru: 'Проблема устранена',
      en: 'Issue resolved'
    },
    message: {
      uz:
        'Tizimdagi nosozlik bartaraf etildi, hamma bölimlar odatdagidek işlamoqda. Sabr-toqatingiz ' +
        'uçun rahmat! Muammo takrorlansa, sahifani yangilang (Ctrl + F5).',
      ru:
        'Неисправность в системе устранена, все разделы работают в обычном режиме. Спасибо за ' +
        'терпение! Если проблема повторится, обновите страницу (Ctrl + F5).',
      en:
        'The issue has been fixed and all sections are working normally. Thank you for your ' +
        'patience! If the problem returns, refresh the page (Ctrl + F5).'
    }
  },
  {
    key: 'system_updated',
    title: {
      uz: 'Tizim yangilandi',
      ru: 'Система обновлена',
      en: 'The system has been updated'
    },
    message: {
      uz:
        'HRM PRO tizimiga yangi imkoniyatlar qöşildi va ayrim xatolar tuzatildi. Özgarişlar töğri ' +
        'körinişi uçun sahifani yangilang (Ctrl + F5).',
      ru:
        'В систему HRM PRO добавлены новые возможности и исправлены некоторые ошибки. Чтобы ' +
        'изменения отобразились корректно, обновите страницу (Ctrl + F5).',
      en:
        'New features have been added to HRM PRO and some bugs have been fixed. Refresh the page ' +
        '(Ctrl + F5) to see the changes correctly.'
    }
  },
  {
    key: 'mobile_update',
    title: {
      uz: 'Mobil ilovani yangilang',
      ru: 'Обновите мобильное приложение',
      en: 'Update the mobile app'
    },
    message: {
      uz:
        'Mobil ilovaning yangi versiyasi çiqdi. Barça imkoniyatlardan foydalaniş uçun ilovani ' +
        'Google Play yoki App Store orqali yangilang.',
      ru:
        'Вышла новая версия мобильного приложения. Чтобы пользоваться всеми возможностями, обновите ' +
        'приложение через Google Play или App Store.',
      en:
        'A new version of the mobile app is available. Update it via Google Play or the App Store ' +
        'to use all features.'
    }
  }
]
