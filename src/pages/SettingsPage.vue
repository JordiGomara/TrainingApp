<template>
  <q-page class="q-pa-md">
    <div class="text-subtitle1 q-mb-sm">Connexió amb el Google Sheet</div>

    <q-form class="q-gutter-md" @submit.prevent="save">
      <q-input
        v-model="url"
        outlined
        label="URL de l'Apps Script"
        hint="https://script.google.com/macros/s/.../exec"
        :rules="[v => !v || /^https:\/\/script\.google\.com\/.+\/exec$/.test(v.trim()) || 'Ha de ser la URL /exec del desplegament']"
      />
      <q-input
        v-model="token"
        outlined
        label="Token"
        :type="showToken ? 'text' : 'password'"
        autocomplete="off"
      >
        <template #append>
          <q-icon
            :name="showToken ? 'visibility_off' : 'visibility'"
            class="cursor-pointer"
            @click="showToken = !showToken"
          />
        </template>
      </q-input>

      <div class="row q-gutter-sm">
        <q-btn type="submit" color="primary" icon="save" label="Desar" :disable="!dirty" />
        <q-btn outline color="primary" icon="wifi_tethering" label="Provar connexió" :loading="testing" @click="test" />
      </div>
    </q-form>

    <q-separator class="q-my-lg" />

    <div class="text-subtitle1 q-mb-sm">Sincronització</div>
    <q-list dense>
      <q-item>
        <q-item-section>Exercicis preferits</q-item-section>
        <q-item-section side>{{ state.exercicis.length }}</q-item-section>
      </q-item>
      <q-item>
        <q-item-section>Registres</q-item-section>
        <q-item-section side>{{ state.registres.length }}</q-item-section>
      </q-item>
      <q-item>
        <q-item-section>Canvis pendents de pujar</q-item-section>
        <q-item-section side>
          <q-badge :color="state.queue.length ? 'warning' : 'positive'">{{ state.queue.length }}</q-badge>
        </q-item-section>
      </q-item>
      <q-item>
        <q-item-section>Última sincronització</q-item-section>
        <q-item-section side>{{ lastSyncText }}</q-item-section>
      </q-item>
    </q-list>

    <q-banner v-if="state.error" class="bg-red-1 text-negative q-mt-sm" rounded dense>
      <template #avatar><q-icon name="error_outline" /></template>
      {{ state.error }}
    </q-banner>

    <div class="row q-gutter-sm q-mt-md">
      <q-btn color="primary" icon="sync" label="Sincronitzar ara" :loading="state.syncing" @click="store.sync()" />
      <q-btn flat color="negative" icon="delete_sweep" label="Esborrar dades locals" @click="confirmClear" />
    </div>

    <q-separator class="q-my-lg" />

    <div class="text-subtitle1 q-mb-sm">Aplicació</div>
    <q-list dense>
      <q-item>
        <q-item-section avatar><q-icon name="info" color="primary" /></q-item-section>
        <q-item-section>Versió</q-item-section>
        <q-item-section side class="text-weight-bold text-dark">{{ version }}</q-item-section>
      </q-item>
      <q-item>
        <q-item-section avatar><q-icon name="build" color="grey-6" /></q-item-section>
        <q-item-section>Compilada</q-item-section>
        <q-item-section side>{{ buildText }}</q-item-section>
      </q-item>
    </q-list>
  </q-page>
</template>

<script setup>
import { computed, ref } from 'vue'
import { useQuasar } from 'quasar'
import { api, getConfig, setConfig } from 'src/services/api'
import store from 'src/store'

const $q = useQuasar()
const state = store.state
const version = process.env.APP_VERSION
const buildText = new Date(process.env.APP_BUILD).toLocaleString('ca-ES', { dateStyle: 'short', timeStyle: 'short' })

const saved = ref(getConfig())
const url = ref(saved.value.url)
const token = ref(saved.value.token)
const showToken = ref(false)
const testing = ref(false)

const dirty = computed(() => url.value.trim() !== saved.value.url || token.value.trim() !== saved.value.token)

const lastSyncText = computed(() =>
  state.lastSync ? new Date(state.lastSync).toLocaleString('ca-ES', { dateStyle: 'short', timeStyle: 'short' }) : 'mai'
)

function save () {
  setConfig({ url: url.value, token: token.value })
  saved.value = getConfig()
  $q.notify({ type: 'positive', message: 'Configuració desada' })
  store.sync()
}

async function test () {
  if (dirty.value) save()
  testing.value = true
  try {
    await api.ping()
    $q.notify({ type: 'positive', message: 'Connexió correcta' })
  } catch (e) {
    $q.notify({ type: 'negative', message: e.message })
  } finally {
    testing.value = false
  }
}

function confirmClear () {
  const pending = state.queue.length
  $q.dialog({
    title: 'Esborrar dades locals',
    message: pending
      ? `Hi ha ${pending} canvis sense pujar que es perdran. Les dades del Google Sheet no es toquen.`
      : 'Només s\'esborra la còpia del mòbil; es tornarà a descarregar del Google Sheet.',
    cancel: true,
    ok: { label: 'Esborrar', color: 'negative', flat: true }
  }).onOk(() => {
    store.clearLocalData()
    store.sync()
  })
}
</script>
