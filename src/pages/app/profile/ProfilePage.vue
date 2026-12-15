<script setup>
  import Tabs from './ui/Tabs.vue'
</script>

<template>
  <div class="profile-page px-3 pt-3 pb-10">
    <!--    <Banner/>-->
    <Tabs />
  </div>
</template>

<style scoped>
  /* Kabinet foni oq: oq kartalar (bo'lim kartasi va chap menyu) fon bilan qo'shilib ketmasin, ingichka chegara.
     Qorong'i temada `darkTheme.scss` o'z chegarasini beradi. */
  :global(html:not([data-theme='dark']) .profile-page .section-header),
  :global(html:not([data-theme='dark']) .profile-page .profile-sidebar) {
    box-shadow: inset 0 0 0 1px var(--fig-br-disable);
  }
</style>
