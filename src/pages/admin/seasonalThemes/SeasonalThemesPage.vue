<script setup>
  /**
   * «Mavsumiy bezaklar» — bayram / fasl bezaklari ro'yxati (utils/seasonalThemes.js), har birining rejimi:
   * sana bo'yicha (har yili o'zi), yoqilgan yoki o'chirilgan. Har yili kodni o'zgartirmaslik uchun.
   * Yangi bayram qo'shish — ro'yxatga bitta obyekt; sahifa o'zgarmaydi.
   */
  import { UIPageContent, UIPageFilter } from '@/components/index.js'
  import { useAppStore } from '@/store/modules/index.js'
  import Table from './ui/Table.vue'

  const appStore = useAppStore()
  // Ro'yxat frontendda — qidiruv shu yerda (serverga so'rov yo'q)
  const search = ref('')

  onMounted(() => appStore._loadSeasonalThemes())
</script>

<template>
  <UIPageContent>
    <UIPageFilter
      v-model:search="search"
      :show-add-button="false"
      :show-filter-button="false"
    />
    <Table :search="search" />
  </UIPageContent>
</template>
