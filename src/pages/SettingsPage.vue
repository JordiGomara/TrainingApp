<template>
  <q-page class="q-pa-md q-gutter-md">
    <!-- TODO (pas 4): desar a LocalStorage, provar connexió i estat de la cua -->
    <q-input v-model="url" outlined label="URL de l'Apps Script" hint="https://script.google.com/macros/s/.../exec" />
    <q-input v-model="token" outlined label="Token" type="password" />

    <div class="text-caption text-grey-6 text-center q-mt-xl">
      Versió {{ version }}
    </div>
  </q-page>
</template>

<script setup>
import { ref } from 'vue'

const url = ref('')
const token = ref('')
const version = process.env.APP_VERSION
</script>
