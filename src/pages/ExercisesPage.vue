<template>
  <q-page>
    <q-tabs
      v-model="group"
      dense
      outside-arrows
      mobile-arrows
      align="left"
      class="bg-primary text-white"
    >
      <q-tab name="tots" label="Tots" />
      <q-tab v-for="g in GROUPS" :key="g.id" :name="g.id" :label="g.label" />
    </q-tabs>

    <!-- TODO (pas 5): llistat de preferits (ExerciseCard) filtrat per grup -->
    <div class="q-pa-lg text-center text-grey-7">
      <q-icon name="star_border" size="48px" />
      <p class="q-mt-md">Encara no tens exercicis preferits.</p>
      <q-btn color="primary" icon="add" label="Afegir des del catàleg" :to="{ name: 'catalog' }" />
    </div>
  </q-page>
</template>

<script setup>
import { ref } from 'vue'
import { GROUPS } from 'src/data/groups'

const group = ref('tots')
</script>
