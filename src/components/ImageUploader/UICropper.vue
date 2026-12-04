<script setup>
  import 'vue-advanced-cropper/dist/style.css'
  import { Cropper } from 'vue-advanced-cropper'
  import { ArrowRotateClockwise24Regular, ArrowRotateCounterclockwise24Regular } from '@vicons/fluent'
  const cropperRef = ref(null)
  const imageRef = ref(null)
  const visible = ref(false)
  const originFileSizeInBytes = ref(0)
  const croppedFileSizeInKB = ref(0)

  const emits = defineEmits(['onResult'])

  // Hammasi ixtiyoriy — berilmasa avvalgidek (3:4, istalgan rasm, asl o'lcham).
  const props = defineProps({
    // Qirqish nisbati (eni / bo'yi).
    aspectRatio: { type: Number, default: 3 / 4 },
    // Fayl tanlash oynasidagi turlar.
    accept: { type: String, default: 'image/*' },
    // Natija aniq shu o'lchamga keltiriladi, masalan { width: 1200, height: 509 }.
    outputSize: { type: Object, default: null },
    // Fayl tanlangach tekshiruv: false qaytarsa qirqish oynasi ochilmaydi.
    beforeOpen: { type: Function, default: null },
    // Ramka boshida rasmning sig'adigan eng katta qismini oladi (aks holda kutubxona kichikroq ramka beradi).
    fillDefault: { type: Boolean, default: false }
  })

  // Nisbatni saqlagan holda rasmga sig'adigan eng katta ramka.
  const fullDefaultSize = ({ imageSize }) => {
    const r = props.aspectRatio
    return imageSize.width / imageSize.height > r
      ? { width: imageSize.height * r, height: imageSize.height }
      : { width: imageSize.width, height: imageSize.width / r }
  }

  const image = ref({
    src: null,
    type: 'image/jpg'
  })

  const openFile = () => {
    imageRef.value?.click()
  }

  const uploadImage = (event) => {
    const { files } = event.target
    const file = files?.[0]
    // Bir xil faylni qayta tanlash ham ishlashi uchun.
    event.target.value = ''
    if (file && props.beforeOpen && props.beforeOpen(file) === false) return
    if (file) openWith(file)
  }

  // Tayyor faylni qirqish oynasida ochish (tekshiruvdan keyin chaqiruvchi o'zi ochishi mumkin).
  const openWith = (file) => {
    originFileSizeInBytes.value = file.size
    if (image.value.src) {
      URL.revokeObjectURL(image.value.src)
    }
    image.value.src = URL.createObjectURL(file)
    image.value.type = file.type
    visible.value = true
  }

  const onSave = () => {
    let imgUrl = cropperRef.value.getResult().canvas.toDataURL(image.value.type)
    cropperRef.value.getResult().canvas.toBlob((blob) => {
      emits('onResult', { blob, imgUrl })
    }, image.value.type)
    visible.value = false
  }

  // Aniq o'lcham: kutubxona faqat min / max oladi — ikkalasini bir xil beramiz.
  const canvasOptions = computed(() => {
    const o = props.outputSize
    if (!o) return true
    return { minWidth: o.width, maxWidth: o.width, minHeight: o.height, maxHeight: o.height }
  })

  const originSize = computed(() => {
    if (!originFileSizeInBytes.value) return 0
    return (originFileSizeInBytes.value / 1024).toFixed(2)
  })

  const onRotate = (angle) => {
    cropperRef.value?.rotate(angle)
  }

  const onClose = () => {
    visible.value = false
  }

  const onChange = async (v) => {
    let imgUrl = cropperRef.value.getResult().canvas.toDataURL(image.value.type)
    croppedFileSizeInKB.value = calculateBase64Size(imgUrl)
  }

  const calculateBase64Size = (base64) => {
    // `data:image/jpeg;base64,...` qismini olib tashlaymiz
    const base64Data = base64.split(',')[1]

    const padding = (base64Data.match(/=+$/) || [''])[0].length
    const sizeInBytes = (base64Data.length * 3) / 4 - padding
    const sizeInKB = sizeInBytes / 1024

    return Number(sizeInKB.toFixed(2))
  }

  defineExpose({
    openFile,
    openWith
  })
</script>

<template>
  <n-modal v-model:show="visible">
    <n-card
      size="small"
      role="card"
      aria-modal="true"
      class="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2"
      style="width: 600px; position: fixed; right: 50%; top: 50%"
    >
      <cropper
        ref="cropperRef"
        class="cropper !max-h-[90vh] !max-w-[90vw] overflow-hidden"
        :stencil-props="{
          aspectRatio: props.aspectRatio
        }"
        :canvas="canvasOptions"
        :default-size="props.fillDefault ? fullDefaultSize : undefined"
        :src="image.src"
        :autoZoom="true"
        @change="onChange"
      />
      <template #footer>
        <div class="flex justify-center gap-x-2 mb-1">
          <n-button circle secondary @click="onRotate(-90)">
            <template #icon>
              <n-icon><ArrowRotateCounterclockwise24Regular /></n-icon>
            </template>
          </n-button>
          <n-button circle secondary @click="onRotate(90)">
            <template #icon>
              <n-icon><ArrowRotateClockwise24Regular /></n-icon>
            </template>
          </n-button>
        </div>
        <div class="grid grid-cols-2 gap-x-2">
          <n-button ghost @click="onClose" type="error">
            {{ $t('content.cancel') }}
          </n-button>
          <n-button @click="onSave" type="primary">
            {{ $t('content.save') }}
          </n-button>
        </div>
      </template>
    </n-card>
  </n-modal>
  <input type="file" :accept="props.accept" ref="imageRef" @change="uploadImage($event)" v-show="false" />
</template>
