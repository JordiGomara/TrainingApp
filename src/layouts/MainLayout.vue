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
        <img v-else :src="logo" alt="" class="app-logo q-mr-sm">
        <q-toolbar-title>{{ title }}</q-toolbar-title>
        <q-btn flat dense no-caps icon="translate" :label="current.short" class="q-px-sm">
          <q-menu auto-close anchor="bottom right" self="top right">
            <q-list style="min-width: 160px">
              <q-item
                v-for="(l, code) in LOCALES"
                :key="code"
                clickable
                :active="code === i18n.locale"
                @click="setLocale(code)"
              >
                <q-item-section>{{ l.label }}</q-item-section>
                <q-item-section side>{{ l.short }}</q-item-section>
              </q-item>
            </q-list>
          </q-menu>
        </q-btn>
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
        <q-route-tab :to="{ name: 'exercises' }" exact icon="fitness_center" :label="t('nav.exercises')" />
        <q-route-tab :to="{ name: 'catalog' }" icon="star" :label="t('nav.catalog')" />
        <q-route-tab :to="{ name: 'settings' }" icon="settings" :label="t('nav.settings')" />
      </q-tabs>
    </q-footer>
  </q-layout>
</template>

<script setup>
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { i18n, LOCALES, t, setLocale } from 'src/i18n'
import logo from 'src/assets/logo.svg'

const route = useRoute()

const title = computed(() => (route.name ? t(`titles.${route.name}`) : 'TrainingApp'))
const current = computed(() => LOCALES[i18n.locale])
</script>

<style scoped>
.app-logo {
  width: 30px;
  height: 30px;
}
</style>
