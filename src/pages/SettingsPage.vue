<template>
  <q-page class="q-pa-md">
    <div class="text-subtitle1 q-mb-sm">{{ t('common.language') }}</div>
    <q-btn-toggle
      :model-value="i18n.locale"
      spread
      no-caps
      toggle-color="primary"
      :options="localeOptions"
      @update:model-value="setLocale"
    />

    <q-separator class="q-my-lg" />

    <div class="text-subtitle1 q-mb-sm">{{ t('settings.connection') }}</div>

    <q-form class="q-gutter-md" @submit.prevent="save">
      <q-input
        v-model="url"
        outlined
        :label="t('settings.url')"
        hint="https://script.google.com/macros/s/.../exec"
        :rules="[v => !v || /^https:\/\/script\.google\.com\/.+\/exec$/.test(v.trim()) || t('settings.urlRule')]"
      />
      <q-input
        v-model="token"
        outlined
        :label="t('settings.token')"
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
        <q-btn type="submit" color="primary" icon="save" :label="t('common.save')" :disable="!dirty" />
        <q-btn outline color="primary" icon="wifi_tethering" :label="t('settings.test')" :loading="testing" @click="test" />
      </div>
    </q-form>

    <q-separator class="q-my-lg" />

    <div class="text-subtitle1 q-mb-sm">{{ t('settings.sync') }}</div>
    <q-list dense>
      <q-item>
        <q-item-section>{{ t('settings.favorites') }}</q-item-section>
        <q-item-section side>{{ state.exercicis.length }}</q-item-section>
      </q-item>
      <q-item>
        <q-item-section>{{ t('settings.records') }}</q-item-section>
        <q-item-section side>{{ state.registres.length }}</q-item-section>
      </q-item>
      <q-item>
        <q-item-section>{{ t('settings.pendingChanges') }}</q-item-section>
        <q-item-section side>
          <q-badge :color="state.queue.length ? 'warning' : 'positive'">{{ state.queue.length }}</q-badge>
        </q-item-section>
      </q-item>
      <q-item>
        <q-item-section>{{ t('settings.lastSync') }}</q-item-section>
        <q-item-section side>{{ lastSyncText }}</q-item-section>
      </q-item>
    </q-list>

    <q-banner v-if="state.error" class="bg-red-1 text-negative q-mt-sm" rounded dense>
      <template #avatar><q-icon name="error_outline" /></template>
      {{ state.error }}
    </q-banner>

    <div class="row q-gutter-sm q-mt-md">
      <q-btn color="primary" icon="sync" :label="t('settings.syncNow')" :loading="state.syncing" @click="store.sync()" />
      <q-btn flat color="negative" icon="delete_sweep" :label="t('settings.clearLocal')" @click="confirmClear" />
    </div>

    <q-separator class="q-my-lg" />

    <div class="text-subtitle1 q-mb-sm">{{ t('settings.app') }}</div>
    <q-list dense>
      <q-item>
        <q-item-section avatar><q-icon name="info" color="primary" /></q-item-section>
        <q-item-section>{{ t('settings.version') }}</q-item-section>
        <q-item-section side class="text-weight-bold text-dark">{{ version }}</q-item-section>
      </q-item>
      <q-item>
        <q-item-section avatar><q-icon name="build" color="grey-6" /></q-item-section>
        <q-item-section>{{ t('settings.built') }}</q-item-section>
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
import { i18n, LOCALES, setLocale, t, intlLocale } from 'src/i18n'

const $q = useQuasar()
const state = store.state
const version = process.env.APP_VERSION
const buildText = computed(() => new Date(process.env.APP_BUILD).toLocaleString(intlLocale(), { dateStyle: 'short', timeStyle: 'short' }))
const localeOptions = Object.entries(LOCALES).map(([value, l]) => ({ value, label: l.label }))

const saved = ref(getConfig())
const url = ref(saved.value.url)
const token = ref(saved.value.token)
const showToken = ref(false)
const testing = ref(false)

const dirty = computed(() => url.value.trim() !== saved.value.url || token.value.trim() !== saved.value.token)

const lastSyncText = computed(() =>
  state.lastSync ? new Date(state.lastSync).toLocaleString(intlLocale(), { dateStyle: 'short', timeStyle: 'short' }) : t('settings.never')
)

function save () {
  setConfig({ url: url.value, token: token.value })
  saved.value = getConfig()
  $q.notify({ type: 'positive', message: t('settings.saved') })
  store.sync()
}

async function test () {
  if (dirty.value) save()
  testing.value = true
  try {
    await api.ping()
    $q.notify({ type: 'positive', message: t('settings.ok') })
  } catch (e) {
    $q.notify({ type: 'negative', message: e.message })
  } finally {
    testing.value = false
  }
}

function confirmClear () {
  const pending = state.queue.length
  $q.dialog({
    title: t('settings.clearLocal'),
    message: pending ? t('settings.clearPending', { n: pending }) : t('settings.clearNone'),
    cancel: true,
    ok: { label: t('settings.clear'), color: 'negative', flat: true }
  }).onOk(() => {
    store.clearLocalData()
    store.sync()
  })
}
</script>
