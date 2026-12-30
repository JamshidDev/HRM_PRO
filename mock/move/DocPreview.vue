<script setup>
  // 42 hujjat namunasi — 43 shabloni ko'rinishida: grafikdagi oy ko'chiriladi.
  import { dmy } from '@/pages/docFlow/document/command/ui/vacation/vacationGrant.js'
  import { docMonth, paperText } from './moveRules.js'
  const props = defineProps({
    items: { type: Array, required: true },
    wait: { type: String, default: '' },
    basis: { type: String, default: '' }
  })
  const many = computed(() => props.items.length > 1)
  const one = computed(() => props.items[0])
  const yearText = ({ plan: v }) => `${dmy(v.period_from)}-${dmy(v.period_to)} ish yili uchun`
  const causeText = (v) => `${v.reason.text} munosabati bilan`
  // Yil o'zgarmasa, ikkinchi marta yozilmaydi.
  const target = (v) => (v.month.slice(0, 4) === v.plan.month.slice(0, 4) ? docMonth(v.month).slice(9) : docMonth(v.month))
</script>

<template>
  <div class="mt-1 rounded-lg border border-surface-line bg-white px-12 py-8 text-[15px] leading-6 text-black move-doc">
    <div v-if="wait" class="whitespace-pre-line text-center text-sm text-red-600">{{ wait }}</div>
    <template v-else>
      <div class="mb-4 border-b-2 border-black pb-2 text-center text-sm">Korxona blanki</div>
      <div class="mb-4 grid grid-cols-3 items-end text-sm font-bold">
        <span>30-dekabr 2026-yil</span>
        <span class="text-center"><span class="block text-base">BUYRUQ</span>№ ______</span>
        <span class="text-right">Mirobod tumani</span>
      </div>
      <div class="mb-3 font-bold indent-8">“Har yilgi mehnat ta’tilini boshqa muddatga ko‘chirish to‘g‘risida”</div>
      <template v-if="many">
        <p class="text-justify indent-8">Quyidagi xodimlarning ta’tillar jadvalida belgilangan har yilgi mehnat ta’tili boshqa oyga ko‘chirilsin:</p>
        <p v-for="(v, i) in items" :key="i" class="text-justify indent-8">
          <b>{{ i + 1 }}. {{ v.name }}</b> – {{ v.post.toLowerCase() }} <i>({{ yearText(v) }})</i>, {{ causeText(v)
          }}<i v-if="paperText(v)"> ({{ paperText(v) }})</i> – {{ docMonth(v.plan.month) }} oyidan {{ target(v) }} oyiga.
        </p>
      </template>
      <p v-else class="text-justify indent-8">
        <b>{{ one.name }}</b> – {{ one.post.toLowerCase() }}ning {{ yearText(one) }} ta’tillar jadvaliga muvofiq {{ docMonth(one.plan.month) }} oyida beriladigan har yilgi mehnat ta’tili, {{ causeText(one) }}, {{ docMonth(one.month) }} oyiga ko‘chirilsin.
      </p>
      <p v-if="basis.trim()" class="mt-2 whitespace-pre-line text-justify indent-8 italic"><b>Asos:</b> {{ basis.trim() }}</p>
      <div class="mt-8 flex justify-between font-bold"><span>Rahbar</span><span>F.I.Rahbarov</span></div>
    </template>
  </div>
</template>
