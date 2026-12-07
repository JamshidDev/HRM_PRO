<script setup>
  // Sahifa OCHIQ bo'lganda chiqadigan o'z toast'imiz (brauzer bildirishnomasi emas —
  // uni `public/firebase-messaging-sw.js` faqat tab ko'rinmaganda chizadi).
  import { useNotify } from '@/composables/useNotify'
  import { notificationTypes } from '@utils'
  import { Dismiss20Filled } from '@vicons/fluent'
  import { useNotificationStore } from '@stores'
  import dayjs from 'dayjs'
  import { usePushDetail } from '@/composables/usePushDetail.js'
  import { useRouter } from 'vue-router'
  import { notificationBanner, notificationKind, notificationTarget } from './notificationKind.js'
  import UIChip from '@/components/ui/UIChip.vue'
  import NotificationText from './NotificationText.vue'

  const { notifications, remove, pause, resume } = useNotify()

  // ---- «Ko'proq»: matn 2 qatordan (telefonda 1) uzun bo'lsa — tugma, bosilsa 4 qatorgacha ochiladi.
  // Undan ko'pi — toast bosilib, to'liq xabar oynasida o'qiladi.
  const clipped = reactive(new Set())
  const expanded = reactive(new Set())
  const measureText = (el, id) => {
    if (!el || expanded.has(id)) return
    nextTick(() => {
      if (el.scrollHeight > el.clientHeight + 1) clipped.add(id)
      else clipped.delete(id)
    })
  }
  // Ochilganda taymer to'xtaydi — o'qib ulgurmay yopilib qolmasin (sichqoncha chiqsa yana davom etadi).
  const expandText = (item) => {
    expanded.add(item.id)
    pause(item.id)
  }
  // Yopilgan toastlar izi qolmasin.
  watch(
    () => notifications.value.map((n) => n.id),
    (ids) => {
      for (const set of [clipped, expanded]) for (const id of set) if (!ids.includes(id)) set.delete(id)
    }
  )

  const store = useNotificationStore()
  const pushDetail = usePushDetail()
  const router = useRouter()

  // `type` allaqachon useNotify'da normallashtirilgan, lekin eski meta'lardan
  // notanish qiymat kelsa ham komponent yiqilmasin.
  const typeOf = (item) => notificationTypes[item.type] || notificationTypes.info

  // Push xabari (meta bor) — panel bilan bir xil tur ikonkasi va rangi; tizim toastlari — eski tur.
  const kindOf = (item) => (item.meta ? notificationKind(item.meta) : null)
  const iconOf = (item) => item.icon || kindOf(item)?.icon || typeOf(item).icon
  const styleOf = (item) => {
    const k = kindOf(item)
    return k ? { '--toast-color': k.color } : null
  }
  const targetOf = (item) => (item.meta ? notificationTarget(item.meta) : null)
  // Hammaga yuborilgan (rasmsiz) xabar — tur bo'yicha standart rasm, kichikroq tasma.
  const bannerOf = (item) => (item.meta ? notificationBanner(item.meta) : null)

  // Toast meta'sidan modal uchun ma'lumot (rasm va tur ham uzatiladi).
  const toViewData = (item) => ({
    alert: item.meta.alert || item.meta.type,
    type: item.meta.type,
    title: item.meta.title,
    message: item.meta.message,
    image_url: item.meta.image_url || null,
    // Tur va bog'langan sahifa ham saqlansin — panel / drawer'da to'g'ri ko'rinsin.
    kind: item.meta.kind,
    category: item.meta.category,
    action: item.meta.action,
    tap: item.meta.tap
  })

  // Qo'ng'iroq badge'i uchun o'qilmaganlar ro'yxatiga qo'shadi (dedup — socket
  // orqali allaqachon jonli qo'shilgan bo'lishi mumkin).
  const pushToUnread = (item, data) => {
    store._addUnread({
      id: item.meta.id,
      created_at: dayjs().format('YYYY-MM-DD HH:mm:ss'),
      read_at: null,
      data
    })
  }

  const onClickClose = (item) => {
    // Tizim ogohlantirishlari (masalan ovoz apparati yo'qligi) `meta` siz keladi — ular
    // bildirishnomalar ro'yxatiga tushmaydi, shunchaki yopiladi
    if (!item.meta) {
      remove(item.id)
      return
    }
    pushToUnread(item, toViewData(item))
    remove(item.id)
  }

  const onClickNotification = (item) => {
    if (!item.meta) {
      remove(item.id)
      return
    }
    const data = toViewData(item)
    pushToUnread(item, data)
    pushDetail.open({
      id: item.meta.id,
      created_at: dayjs().format('YYYY-MM-DD HH:mm:ss'),
      read_at: null,
      data: { ...item.meta, ...data },
      // Toast xabari panel ro'yxati boshiga tushgan — drawer'dagi ↑ ↓ shu tartibda yursin.
      _from: 'panel'
    })
    remove(item.id)
  }

  // Admin xabari HTML bo'lishi mumkin — toastda oddiy matn.
  const plainText = (html) =>
    String(html || '')
      .replace(/<[^>]+>/g, ' ')
      .replace(/&nbsp;/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()

  // «Hujjatni ochish»: xabar ro'yxatda qoladi (o'qilmagan), sahifaga o'tiladi.
  const onClickTarget = (item) => {
    const target = targetOf(item)
    pushToUnread(item, toViewData(item))
    remove(item.id)
    if (target) router.push(target)
  }

  const onClickAction = (item) => {
    remove(item.id)
    item.action.onClick()
  }
</script>

<template>
  <!-- `Teleport`: stack `position: fixed` — ota-elementdagi `transform`/`filter`
       uni o'ziga bog'lab qo'ymasligi uchun to'g'ridan-to'g'ri `body` ga chiqaramiz. -->
  <Teleport to="body">
    <div class="toast-stack">
      <TransitionGroup name="toast">
        <article
          v-for="item in notifications"
          :key="item.id"
          :class="['toast', `toast--${item.type}`, bannerOf(item) && !item.meta?.image_url && 'toast--hero']"
          :style="styleOf(item)"
          @click="onClickNotification(item)"
          @mouseenter="pause(item.id)"
          @mouseleave="resume(item.id)"
        >
          <!-- Turni bir qarashda bildiradigan chap chiziq. -->
          <span class="toast__accent" />

          <span class="toast__icon">
            <component :is="iconOf(item)" class="size-5 nk-bold-icon" />
          </span>

          <div class="toast__body">
            <!-- Sarlavha + o'ng tomonda tur chipi (push xabarlarda). -->
            <div class="toast__head">
              <p class="toast__title">{{ item.content }}</p>
              <UIChip
                v-if="kindOf(item)"
                class="shrink-0"
                compact
                :tone="kindOf(item).tone"
                :label="kindOf(item).label"
              />
            </div>
            <p
              v-if="item.meta?.message || item.description"
              :ref="(el) => measureText(el, item.id)"
              class="toast__text"
              :class="expanded.has(item.id) && 'toast__text--open'"
            >
              <NotificationText v-if="item.meta?.message" :text="plainText(item.meta.message)" />
              <template v-else>{{ item.description }}</template>
            </p>
            <button
              v-if="clipped.has(item.id) && !expanded.has(item.id)"
              type="button"
              class="toast__more"
              @click.stop="expandText(item)"
            >
              {{ $t('notification.more') }}
            </button>
            <button
              v-if="targetOf(item)"
              type="button"
              class="toast__action"
              @click.stop="onClickTarget(item)"
            >
              {{
                kindOf(item).key === 'document'
                  ? $t('notification.openDocument')
                  : $t('content.open')
              }}
            </button>
            <button
              v-else-if="item.action"
              type="button"
              class="toast__action"
              @click.stop="onClickAction(item)"
            >
              {{ item.action.label }}
            </button>
          </div>

          <!-- Rasm — hammasining ostida, toast'ning TO'LIQ kengligida (ikonka ostini ham to'ldiradi).
               Admin rasmi — o'z nisbatida; hammaga yuborilgan xabarning standart rasmi — «hero» tasma:
               sekin yaqinlashadi va ustidan bir marta yorug'lik o'tadi. -->
          <img v-if="item.meta?.image_url" :src="item.meta.image_url" alt="" class="toast__image" />
          <span v-else-if="bannerOf(item)" class="toast__hero">
            <img :src="bannerOf(item).light" alt="" class="nk-theme-light" />
            <img :src="bannerOf(item).dark" alt="" class="nk-theme-dark" />
          </span>

          <button
            type="button"
            class="toast__close"
            aria-label="close"
            @click.stop="onClickClose(item)"
          >
            <Dismiss20Filled class="size-3.5" />
          </button>

          <!-- Qancha vaqt qolganini ko'rsatadi; sichqoncha ustida to'xtaydi. -->
          <span
            v-if="item.duration > 0"
            class="toast__progress"
            :style="{
              animationDuration: `${item.duration}ms`,
              animationPlayState: item.paused ? 'paused' : 'running'
            }"
          />
        </article>
      </TransitionGroup>
    </div>
  </Teleport>
</template>

<style scoped>
  .toast-stack {
    position: fixed;
    top: 56px;
    right: 16px;
    z-index: 9999;
    display: flex;
    width: 360px;
    flex-direction: column;
    gap: 10px;
    /* Konteyner bosishlarni yutmasin — faqat toast'ning o'zi bosiladi. */
    pointer-events: none;
  }

  /* Telefonda qat'iy kenglik sig'maydi — chetlardan 12px qoldirib cho'ziladi. */
  @media (max-width: 479.98px) {
    .toast-stack {
      right: 12px;
      left: 12px;
      width: auto;
    }
  }

  .toast {
    position: relative;
    display: flex;
    flex-wrap: wrap;
    align-items: flex-start;
    gap: 10px;
    overflow: hidden;
    padding: 12px 12px 12px 16px;
    border: 1px solid var(--surface-line);
    border-radius: 12px;
    /* Oldin qat'iy `rgba(255,255,255,.59)` edi — dark temada oqarib ketardi.
       Endi fon tema o'zgaruvchisidan, blur esa ustidan qo'shimcha qatlam. */
    background: color-mix(in srgb, var(--surface-section) 88%, transparent);
    box-shadow: 0 10px 30px rgb(16 24 40 / 12%);
    backdrop-filter: blur(10px);
    -webkit-backdrop-filter: blur(10px);
    cursor: pointer;
    pointer-events: auto;
    transition:
      transform 0.2s ease,
      box-shadow 0.2s ease;
  }

  .toast:hover {
    transform: translateX(-2px);
    box-shadow: 0 14px 36px rgb(16 24 40 / 18%);
  }

  /* Turga qarab rang — bitta joyda, qolgani shu o'zgaruvchidan oziqlanadi. */
  .toast--info {
    --toast-color: var(--info-color);
  }

  .toast--success {
    --toast-color: var(--success-color);
  }

  .toast--warning {
    --toast-color: var(--warning-color);
  }

  .toast--error {
    --toast-color: var(--danger-color);
  }

  .toast__accent {
    position: absolute;
    top: 0;
    bottom: 0;
    left: 0;
    width: 4px;
    background: var(--toast-color);
  }

  .toast__icon {
    display: flex;
    height: 36px;
    width: 36px;
    flex-shrink: 0;
    align-items: center;
    justify-content: center;
    /* Panel / drawer'dagi tur plitkasi (KindTile) bilan bir xil «shisha» ko'rinish. */
    border: 1px solid color-mix(in srgb, var(--toast-color) 22%, transparent);
    border-radius: 10px;
    background: linear-gradient(
      180deg,
      color-mix(in srgb, var(--toast-color) 24%, transparent),
      color-mix(in srgb, var(--toast-color) 6%, transparent)
    );
    box-shadow:
      inset 0 1px 0 rgb(255 255 255 / 55%),
      0 4px 12px -6px color-mix(in srgb, var(--toast-color) 60%, transparent);
    color: var(--toast-color);
  }
  :global([data-theme='dark'] .toast__icon) {
    box-shadow:
      inset 0 1px 0 rgb(255 255 255 / 10%),
      0 4px 12px -6px color-mix(in srgb, var(--toast-color) 60%, transparent);
  }

  .toast__body {
    min-width: 0;
    flex: 1;
    /* Yopish tugmasi ostiga kirib ketmasin. */
    padding-right: 18px;
  }

  .toast__title {
    display: -webkit-box;
    overflow: hidden;
    color: var(--textColor0);
    font-size: 13px;
    font-weight: 600;
    line-height: 18px;
    -webkit-box-orient: vertical;
    -webkit-line-clamp: 2;
  }

  .toast__text {
    display: -webkit-box;
    overflow: hidden;
    margin-top: 2px;
    color: var(--textColor2);
    font-size: 12px;
    line-height: 16px;
    -webkit-box-orient: vertical;
    -webkit-line-clamp: 2;
  }

  /* «Ko'proq» bosilgandan keyin — 4 qatorgacha. */
  .toast__text--open {
    -webkit-line-clamp: 4;
  }

  .toast__more {
    margin-top: 1px;
    color: var(--toast-color);
    font-size: 11px;
    font-weight: 500;
    line-height: 14px;
    cursor: pointer;
  }

  .toast__more:hover {
    text-decoration: underline;
  }

  .toast__action {
    margin-top: 8px;
    padding: 4px 10px;
    border-radius: 8px;
    background: color-mix(in srgb, var(--toast-color) 14%, transparent);
    color: var(--toast-color);
    font-size: 12px;
    font-weight: 600;
    line-height: 16px;
    cursor: pointer;
    transition: background-color 0.2s ease;
  }

  .toast__action:hover {
    background: color-mix(in srgb, var(--toast-color) 24%, transparent);
  }

  .toast__head {
    display: flex;
    align-items: flex-start;
    gap: 8px;
  }

  .toast__head .toast__title {
    flex: 1;
    min-width: 0;
  }

  .toast__image {
    display: block;
    flex-basis: 100%;
    width: 100%;
    height: auto;
    max-height: 160px;
    margin-top: 0;
    border-radius: 10px;
    object-fit: cover;
    background: var(--surface-ground);
  }

  /* Kompyuterda bir vaqtda ko'pi bilan 3 ta toast — rasmli toastlar baland, 4-si ekran pastidan
     chiqib ketardi. Yangi toast ro'yxat OXIRIGA qo'shiladi — eng yangi 3 tasi qoladi, eskisi
     baribir panelga tushgan. (Telefonda — 2 ta, pastdagi media qoidasi.) */
  .toast:nth-last-child(n + 4) {
    display: none;
  }

  /* ---- Hammaga yuborilgan xabar («hero» toast) ---- */
  /* Fonda tur rangidan juda yengil nur (chap yuqoridan). */
  .toast--hero {
    background:
      radial-gradient(120% 90% at 0% 0%, color-mix(in srgb, var(--toast-color) 10%, transparent), transparent 60%),
      color-mix(in srgb, var(--surface-section) 92%, transparent);
  }

  .toast__hero {
    position: relative;
    display: block;
    flex-basis: 100%;
    height: 96px;
    overflow: hidden;
    border-radius: 10px;
    background: color-mix(in srgb, var(--toast-color) 8%, var(--surface-ground));
  }

  .toast__hero img {
    display: block;
    width: 100%;
    height: 100%;
    object-fit: cover;
    /* Asosiy obyekt rasmning chap qismida. */
    object-position: left center;
    transform-origin: 15% 50%;
    animation: toast-hero-zoom 1.6s cubic-bezier(0.22, 1, 0.36, 1) both;
  }

  /* Ustidan bir marta o'tadigan yorug'lik. */
  .toast__hero::after {
    position: absolute;
    inset: 0;
    background: linear-gradient(
      105deg,
      transparent 30%,
      rgb(255 255 255 / 45%) 48%,
      transparent 66%
    );
    content: '';
    transform: translateX(-120%);
    animation: toast-hero-sheen 1.2s ease-out 0.45s both;
    pointer-events: none;
  }


  [data-theme='dark'] .toast__hero::after {
    background: linear-gradient(
      105deg,
      transparent 30%,
      rgb(255 255 255 / 18%) 48%,
      transparent 66%
    );
  }

  .toast:hover .toast__hero img {
    transform: scale(1.03);
    transition: transform 0.6s ease;
  }

  @keyframes toast-hero-zoom {
    from {
      opacity: 0;
      transform: scale(1.12);
    }

    to {
      opacity: 1;
      transform: scale(1);
    }
  }

  @keyframes toast-hero-sheen {
    to {
      transform: translateX(120%);
    }
  }

  /* Oldin faqat hover'da ko'rinardi va kartochkadan tashqariga chiqib turardi —
     teginish qurilmalarida umuman bosib bo'lmasdi. Endi doim joyida. */
  .toast__close {
    position: absolute;
    top: 6px;
    right: 6px;
    display: flex;
    height: 20px;
    width: 20px;
    align-items: center;
    justify-content: center;
    border-radius: 999px;
    color: var(--textColor3);
    cursor: pointer;
    opacity: 0.65;
    transition:
      background-color 0.2s ease,
      color 0.2s ease,
      opacity 0.2s ease;
  }

  .toast:hover .toast__close {
    opacity: 1;
  }

  .toast__close:hover {
    background: var(--surface-line);
    color: var(--textColor0);
  }

  .toast__progress {
    position: absolute;
    bottom: 0;
    left: 0;
    height: 2px;
    width: 100%;
    background: var(--toast-color);
    opacity: 0.55;
    transform-origin: left center;
    animation: toast-progress linear forwards;
  }

  @keyframes toast-progress {
    from {
      transform: scaleX(1);
    }

    to {
      transform: scaleX(0);
    }
  }

  /* Kirish/chiqish — o'ngdan suzib kiradi, `PushPermissionAlert` bilan bir ohangda. */
  .toast-enter-active,
  .toast-leave-active,
  .toast-move {
    transition:
      opacity 0.25s ease,
      transform 0.35s cubic-bezier(0.22, 1, 0.36, 1);
  }

  .toast-enter-from {
    opacity: 0;
    transform: translateX(24px) scale(0.96);
  }

  .toast-leave-to {
    opacity: 0;
    transform: translateX(24px) scale(0.96);
  }

  /* Chiqayotgani oqimdan chiqsin — qolganlari silliq suriladi. */
  .toast-leave-active {
    position: absolute;
    right: 0;
    left: 0;
  }

  /* Telefonda toast ixcham: ekranning yarmini egallamasin. Rasm past tasma, matn 1 qator,
     bir vaqtda ko'pi bilan 2 ta toast (qolganlari panelga baribir tushadi). */
  @media (max-width: 479.98px) {
    .toast-stack {
      gap: 8px;
    }

    .toast {
      gap: 8px;
      padding: 10px 10px 10px 14px;
    }

    .toast__icon {
      height: 30px;
      width: 30px;
    }

    .toast__text {
      -webkit-line-clamp: 1;
    }

    .toast__text--open {
      -webkit-line-clamp: 4;
    }

    .toast__hero {
      height: 64px;
    }

    .toast__image {
      max-height: 72px;
      border-radius: 8px;
    }

    .toast__action {
      margin-top: 6px;
    }

    /* Yangi toast ro'yxat OXIRIGA qo'shiladi — eng yangi 2 tasi qoladi. */
    .toast:nth-last-child(n + 3) {
      display: none;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .toast,
    .toast-enter-active,
    .toast-leave-active,
    .toast-move {
      transition: none;
    }

    .toast__progress,
    .toast__hero img,
    .toast__hero::after {
      animation: none;
    }
  }
</style>
