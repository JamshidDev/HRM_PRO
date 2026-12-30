<script setup>
  // 43 hujjat matni namunasi — 41/46 buyruqlar uslubida: bitta xodim yoki «1.1, 1.2…» ro'yxati.
  import { dmy } from '@/pages/docFlow/document/command/ui/vacation/vacationGrant.js'
  import { docDay as day, docSpan as span, paperText } from './extendRules.js'
  const props = defineProps({
    items: { type: Array, required: true },
    wait: { type: String, default: '' },
    basis: { type: String, default: '' }
  })
  const many = computed(() => props.items.length > 1)
  const leaveText = ({ leave: v }) =>
    `${dmy(v.period_from)}-${dmy(v.period_to)} ish yili uchun ${day(v.order.date)}dagi ${v.order.number}-sonli buyruq bilan ${day(v.from)}dan ${day(v.to)}gacha berilgan ${v.all_day} kalendar kunlik`
  const causeText = (v) => `${span(v.from, v.to)} ${v.reason.text} munosabati bilan`
  const termText = (v) =>
    `Ta’tilning uzaytirilgan qismi ${v.days > 1 ? `${day(v.start)}dan ${day(v.end)}gacha` : day(v.start)}, ishga chiqish kuni ${day(v.back)} etib belgilansin.`
</script>

<template>
  <div class="mt-1 rounded-lg border border-surface-line bg-white px-10 py-6 text-[15px] leading-6 text-black" style="font-family: 'Times New Roman', serif">
    <div v-if="wait" class="whitespace-pre-line text-center text-sm text-red-600">{{ wait }}</div>
    <template v-else>
      <div class="mb-3 text-center font-bold">“Mehnat ta’tilini uzaytirish to‘g‘risida”</div>
      <template v-if="many">
        <p class="text-justify indent-8"><b>1.</b> Quyidagi xodimlarning har yilgi mehnat ta’tili uzaytirilsin:</p>
        <p v-for="(v, i) in items" :key="i" class="text-justify indent-8">
          <b>1.{{ i + 1 }}. {{ v.name }}</b> – {{ v.post.toLowerCase() }} ({{ leaveText(v) }} ta’til), {{ causeText(v) }} ({{ paperText(v) }}) – {{ v.days }} kalendar kunga.
          {{ termText(v) }}
        </p>
      </template>
      <template v-else>
        <p class="text-justify indent-8">
          <b>1. {{ items[0].name }}</b> – {{ items[0].post.toLowerCase() }}ning {{ leaveText(items[0]) }} har yilgi mehnat ta’tili, {{ causeText(items[0]) }},
          {{ items[0].days }} kalendar kunga uzaytirilsin.
        </p>
        <p class="text-justify indent-8"><b>2.</b> {{ termText(items[0]) }}</p>
      </template>
      <p class="text-justify indent-8">
        <b>{{ many ? 2 : 3 }}.</b> Bosh buxgalter tomonidan ta’til uzaytirilganligi munosabati bilan {{ many ? 'xodimlarga ' : '' }}to‘langan ta’til haqi belgilangan tartibda qayta
        hisob-kitob qilinsin.
      </p>
      <p v-if="basis.trim()" class="mt-2 whitespace-pre-line text-justify indent-8 italic"><b>Asos:</b> {{ basis.trim() }}</p>
    </template>
  </div>
</template>
