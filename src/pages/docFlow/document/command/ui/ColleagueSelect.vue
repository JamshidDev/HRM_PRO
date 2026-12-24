<script setup>
  import { useCommandFormStore } from '@/pages/docFlow/document/command/commandFormStore.js'
  import { SuperSelect } from '@/components/index.js'
  import ApiService from '@/service/ApiService.js'

  // Buyruq korxonasining barcha xodimlaridan bitta mas'ul tanlash; `option` — yorliq (tahrirda tiklash uchun).
  const props = defineProps({
    excludeIds: { type: Array, default: () => [] }
  })
  const model = defineModel({ type: Number, default: null })
  const option = defineModel('option', { type: Object, default: null })

  const store = useCommandFormStore()
  const perPage = 100
  const state = reactive({ list: [], total: 0, loading: false, search: null, page: 1, reqId: 0 })

  const options = computed(() => {
    const picked = option.value
    const list = picked ? [picked, ...state.list.filter((v) => v.id !== picked.id)] : state.list
    return list.filter((v) => !props.excludeIds.includes(v.id))
  })

  const load = (infinity = false) => {
    const organizationId = store.workerParams.organization_id
    if (!organizationId) return
    const reqId = ++state.reqId
    state.loading = true
    ApiService.workerService
      ._search({
        params: { organization_id: organizationId, page: state.page, per_page: perPage, search: state.search }
      })
      .then((res) => {
        if (reqId !== state.reqId) return
        const data = res.data.data.data.map((v) => ({
          id: v.id,
          name: `${v.worker.last_name} ${v.worker.first_name} ${v.worker.middle_name}`,
          position: v.position?.name || v?.post_name,
          photo: v.worker?.photo
        }))
        state.total = res.data.data.total
        state.list = infinity ? [...state.list, ...data] : data
      })
      .finally(() => {
        if (reqId === state.reqId) state.loading = false
      })
  }

  const onSearch = (v) => {
    state.page = 1
    state.search = v
    load()
  }
  const onScroll = () => {
    state.page += 1
    load(true)
  }
  const onChange = (id) => {
    option.value = options.value.find((v) => v.id === id) ?? null
  }
  const clear = () => {
    model.value = null
    option.value = null
  }

  watch(
    () => store.workerParams.organization_id,
    (v, old) => {
      if (old !== undefined && v !== old) clear()
      state.page = 1
      state.search = null
      state.list = []
      load()
    },
    { immediate: true }
  )
  watch(
    () => props.excludeIds.includes(model.value),
    (excluded) => {
      if (excluded) clear()
    }
  )
</script>

<template>
  <SuperSelect
    :disabled="!store.workerParams.organization_id"
    :options="options"
    :loading="state.loading"
    :total-count="state.total"
    :per-page="perPage"
    v-model:value="model"
    v-model:search="state.search"
    value-field="id"
    @update:value="onChange"
    @onSearch="onSearch"
    @onScrollEv="onScroll"
  />
</template>
