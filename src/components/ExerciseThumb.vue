<template>
  <q-img
    v-if="src"
    :src="src"
    :ratio="1"
    fit="cover"
    loading="lazy"
    class="rounded-borders bg-grey-3"
    :style="{ width: size, height: size }"
  >
    <template #error>
      <div class="absolute-full flex flex-center bg-grey-3 text-grey-6">
        <q-icon name="fitness_center" />
      </div>
    </template>
  </q-img>
  <div
    v-else
    class="rounded-borders bg-grey-3 text-grey-6 flex flex-center"
    :style="{ width: size, height: size }"
  >
    <q-icon name="fitness_center" />
  </div>
</template>

<script setup>
defineProps({
  src: { type: String, default: '' },
  size: { type: String, default: '56px' }
})
</script>
