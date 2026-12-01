<template>
  <q-layout view="hHh lpR fFf">
    <q-header elevated>
      <q-toolbar>
        <q-btn
          v-if="$route.name === 'exercise'"
          flat
          round
          dense
          icon="arrow_back"
          @click="$router.back()"
        />
        <q-toolbar-title>{{ title }}</q-toolbar-title>
      </q-toolbar>
    </q-header>

    <q-page-container>
      <router-view />
    </q-page-container>

    <q-footer bordered class="bg-white text-grey-8">
      <q-tabs
        dense
        no-caps
        active-color="primary"
        indicator-color="primary"
        class="full-width"
      >
        <q-route-tab :to="{ name: 'exercises' }" exact icon="fitness_center" label="Exercicis" />
        <q-route-tab :to="{ name: 'catalog' }" icon="star" label="Catàleg" />
        <q-route-tab :to="{ name: 'settings' }" icon="settings" label="Configuració" />
      </q-tabs>
    </q-footer>
  </q-layout>
</template>

<script setup>
import { computed } from 'vue'
import { useRoute } from 'vue-router'

const route = useRoute()

const TITLES = {
  exercises: 'Els meus exercicis',
  exercise: 'Exercici',
  catalog: 'Catàleg',
  settings: 'Configuració'
}

const title = computed(() => TITLES[route.name] || 'TrainingApp')
</script>
