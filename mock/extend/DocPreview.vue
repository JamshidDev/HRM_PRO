<script setup>
  // 43 hujjat matni namunasi — 41/46 buyruqlar uslubida.
  import { dmy } from '@/pages/docFlow/document/command/ui/vacation/vacationGrant.js'
  import { docDay as day } from './extendRules.js'
  defineProps({
    item: { type: Object, default: null },
    wait: { type: String, default: '' },
    basis: { type: String, default: '' }
  })
</script>

<template>
  <div class="mt-1 rounded-lg border border-surface-line bg-white px-10 py-6 text-[15px] leading-6 text-black" style="font-family: 'Times New Roman', serif">
    <div v-if="!item" class="text-center text-sm text-red-600">{{ wait }}</div>
    <template v-else>
      <div class="mb-3 text-center font-bold">“Mehnat ta’tilini uzaytirish to‘g‘risida”</div>
      <p class="text-justify indent-8">
        <b>1. {{ item.name }}</b> – {{ item.post.toLowerCase() }}ning {{ dmy(item.leave.period_from) }}-{{ dmy(item.leave.period_to) }} ish yili uchun
        {{ day(item.leave.order.date) }}dagi {{ item.leave.order.number }}-sonli buyruq bilan {{ day(item.leave.from) }}dan {{ day(item.leave.to) }}gacha berilgan
        {{ item.leave.all_day }} kalendar kunlik har yilgi mehnat ta’tili, {{ day(item.from) }}dan {{ day(item.to) }}gacha {{ item.reason.text }} munosabati bilan,
        {{ item.days }} kalendar kunga uzaytirilsin.
      </p>
      <p class="text-justify indent-8">
        <b>2.</b> Ta’tilning uzaytirilgan qismi
        {{ item.days > 1 ? `${day(item.start)}dan ${day(item.end)}gacha` : `${day(item.start)}` }}, ishga chiqish kuni {{ day(item.back) }} etib belgilansin.
      </p>
      <p class="text-justify indent-8">
        <b>3.</b> Bosh buxgalter tomonidan ta’til uzaytirilganligi munosabati bilan to‘langan ta’til haqi belgilangan tartibda qayta hisob-kitob qilinsin.
      </p>
      <p v-if="basis.trim()" class="mt-2 whitespace-pre-line text-justify indent-8 italic"><b>Asos:</b> {{ basis.trim() }}</p>
    </template>
  </div>
</template>
