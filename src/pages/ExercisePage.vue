<template>
  <q-page v-if="!exercise" class="q-pa-lg text-center text-grey-7">
    <q-icon name="help_outline" size="48px" />
    <p class="q-mt-md">Aquest exercici no existeix.</p>
    <q-btn color="primary" label="Tornar" :to="{ name: 'exercises' }" />
  </q-page>

  <q-page v-else class="q-pb-xl">
    <!-- Imatges -->
    <q-carousel
      v-if="images.length"
      v-model="slide"
      animated
      swipeable
      infinite
      :navigation="images.length > 1"
      :autoplay="images.length > 1 ? 2500 : false"
      height="240px"
      class="bg-grey-2"
    >
      <q-carousel-slide v-for="(src, i) in images" :key="src" :name="i" class="q-pa-none">
        <q-img :src="src" fit="contain" height="240px">
          <template #error>
            <div class="absolute-full flex flex-center bg-grey-3 text-grey-6">Imatge no disponible</div>
          </template>
        </q-img>
      </q-carousel-slide>
    </q-carousel>

    <div class="q-pa-md">
      <div class="row items-start no-wrap">
        <div class="col">
          <div class="text-h6">{{ exercise.nom }}</div>
          <div class="text-caption text-grey-7">
            {{ groupLabel(exercise.grup) }}
            <template v-if="equipment"> · {{ equipment }}</template>
            <template v-if="series"> · {{ series }}</template>
          </div>
        </div>
        <q-btn flat round icon="edit" color="grey-7" @click="openEdit" />
      </div>

      <!-- Últim cop -->
      <q-card flat bordered class="q-mt-md">
        <q-card-section class="q-py-sm">
          <div class="text-overline text-grey-7">Últim cop</div>
          <template v-if="last">
            <div class="text-h5">{{ formatWeights(last) }}</div>
            <div class="text-caption text-grey-7">
              {{ formatDate(last.data) }}
              <template v-if="last.reps"> · {{ last.reps }} reps</template>
            </div>
            <div v-if="last.notes" class="text-body2 q-mt-xs">{{ last.notes }}</div>
          </template>
          <div v-else class="text-grey-7">Encara no hi ha registres.</div>
        </q-card-section>
      </q-card>

      <!-- Avui -->
      <q-card flat bordered class="q-mt-md">
        <q-card-section>
          <div class="row items-center">
            <div class="text-overline text-grey-7">Avui</div>
            <q-space />
            <q-badge v-if="todaySaved && pending" color="warning">Pendent de pujar</q-badge>
            <q-badge v-else-if="todaySaved" color="positive">Desat</q-badge>
          </div>

          <div class="row q-col-gutter-sm q-mt-xs">
            <div class="col-12 col-sm-6">
              <WeightInput v-model="form.pes_min" label="Pes mínim" :placeholder="placeholder(last?.pes_min)" />
            </div>
            <div class="col-12 col-sm-6">
              <WeightInput v-model="form.pes_max" label="Pes màxim" :placeholder="placeholder(last?.pes_max)" />
            </div>
          </div>

          <div v-if="diff !== null" class="q-mt-sm text-body2" :class="diff > 0 ? 'text-positive' : diff < 0 ? 'text-negative' : 'text-grey-7'">
            <q-icon :name="diff > 0 ? 'trending_up' : diff < 0 ? 'trending_down' : 'trending_flat'" />
            {{ diff > 0 ? '+' : '' }}{{ diff }} kg de màxim respecte l'últim cop
          </div>
          <div v-if="minOverMax" class="q-mt-sm text-caption text-warning">
            El mínim és més alt que el màxim.
          </div>

          <div class="row q-col-gutter-sm q-mt-xs">
            <div class="col-4">
              <q-input v-model="form.reps" outlined dense label="Reps" />
            </div>
            <div class="col-8">
              <q-input v-model="form.notes" outlined dense label="Notes" />
            </div>
          </div>
        </q-card-section>
        <q-card-actions align="right">
          <q-btn color="primary" icon="save" label="Desar" :disable="!canSave" @click="save" />
        </q-card-actions>
      </q-card>

      <!-- Historial -->
      <template v-if="history.length">
        <div class="text-overline text-grey-7 q-mt-lg">Historial</div>
        <q-list dense bordered separator class="rounded-borders">
          <q-item v-for="r in history" :key="r.data">
            <q-item-section>{{ formatDate(r.data) }}</q-item-section>
            <q-item-section side class="text-weight-medium text-dark">{{ formatWeights(r) }}</q-item-section>
          </q-item>
        </q-list>
      </template>
    </div>

    <!-- Editar exercici -->
    <q-dialog v-model="editOpen">
      <q-card style="width: 100%; max-width: 480px">
        <q-card-section class="text-h6">Editar exercici</q-card-section>
        <q-card-section class="q-gutter-sm">
          <q-input v-model="edit.nom" outlined dense label="Nom" />
          <q-select v-model="edit.grup" outlined dense label="Grup" :options="groupOptions" emit-value map-options />
          <div class="row q-col-gutter-sm">
            <div class="col-4"><q-input v-model="edit.series" outlined dense label="Sèries" inputmode="numeric" /></div>
            <div class="col-4"><q-input v-model="edit.reps" outlined dense label="Reps" /></div>
            <div class="col-4"><q-input v-model="edit.ordre" outlined dense label="Ordre" inputmode="numeric" /></div>
          </div>
          <q-input v-model="edit.rutina" outlined dense label="Rutina (opcional)" hint="A, B, Dilluns..." />
          <q-input v-model="edit.imatge_url" outlined dense label="URL d'imatge pròpia (opcional)" />
        </q-card-section>
        <q-card-actions>
          <q-btn flat color="negative" icon="star_border" label="Treure dels preferits" @click="removeFavorite" />
          <q-space />
          <q-btn flat label="Cancel·lar" v-close-popup />
          <q-btn color="primary" label="Desar" :disable="!edit.nom" @click="saveEdit" />
        </q-card-actions>
      </q-card>
    </q-dialog>
  </q-page>
</template>

<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useQuasar } from 'quasar'
import store from 'src/store'
import { exerciseImages, loadCatalog, catalogEntry } from 'src/services/catalog'
import { GROUPS, groupLabel, equipmentLabel } from 'src/data/groups'
import { formatWeights, formatDate, seriesText, toNum } from 'src/utils/format'
import WeightInput from 'src/components/WeightInput.vue'

const route = useRoute()
const router = useRouter()
const $q = useQuasar()

const id = computed(() => route.params.id)
const exercise = computed(() => store.getExercise(id.value))
const images = computed(() => exerciseImages(exercise.value))
const series = computed(() => exercise.value && seriesText(exercise.value))
const last = computed(() => store.lastRecord(id.value))
const today = computed(() => store.todayRecord(id.value))
const history = computed(() => store.registresOf(id.value).slice(0, 15))
const pending = computed(() => today.value && store.isPending('registre', `${today.value.data}|${id.value}`))

const slide = ref(0)
const catalogLoaded = ref(false)
onMounted(async () => {
  await loadCatalog()
  catalogLoaded.value = true
})
const equipment = computed(() => {
  if (!catalogLoaded.value || !exercise.value?.imatge_id) return ''
  const entry = catalogEntry(exercise.value.imatge_id)
  return entry ? equipmentLabel(entry.equipment) : ''
})

// ---------- formulari d'avui ----------

const form = ref(emptyForm())

function emptyForm () {
  return { pes_min: null, pes_max: null, reps: '', notes: '' }
}

function fillForm () {
  const t = today.value
  form.value = t
    ? { pes_min: toNum(t.pes_min), pes_max: toNum(t.pes_max), reps: t.reps ?? '', notes: t.notes ?? '' }
    : emptyForm()
}

watch(id, fillForm, { immediate: true })
// Si arriben dades noves de la sincronització i no s'ha tocat el formulari
watch(today, () => { if (!dirty.value) fillForm() })

const todaySaved = computed(() => Boolean(today.value))

const dirty = computed(() => {
  const t = today.value
  const f = form.value
  if (!t) return f.pes_min !== null || f.pes_max !== null || f.reps !== '' || f.notes !== ''
  return f.pes_min !== toNum(t.pes_min) || f.pes_max !== toNum(t.pes_max) ||
    String(f.reps ?? '') !== String(t.reps ?? '') || String(f.notes ?? '') !== String(t.notes ?? '')
})

const canSave = computed(() => dirty.value && (form.value.pes_min !== null || form.value.pes_max !== null))

const minOverMax = computed(() =>
  form.value.pes_min !== null && form.value.pes_max !== null && form.value.pes_min > form.value.pes_max
)

const diff = computed(() => {
  const now = form.value.pes_max
  const before = toNum(last.value?.pes_max)
  if (now === null || before === null) return null
  return Math.round((now - before) * 100) / 100
})

function placeholder (v) {
  const n = toNum(v)
  return n === null ? '' : String(n)
}

function save () {
  store.saveRecord(id.value, { ...form.value })
  $q.notify({
    type: 'positive',
    message: navigator.onLine ? 'Desat' : 'Desat al mòbil; es pujarà quan hi hagi connexió',
    timeout: 1500
  })
}

// ---------- editar ----------

const editOpen = ref(false)
const edit = ref({})
const groupOptions = GROUPS.map(g => ({ label: g.label, value: g.id }))

function openEdit () {
  edit.value = { ...exercise.value }
  editOpen.value = true
}

function saveEdit () {
  store.saveExercise({ ...exercise.value, ...edit.value, nom: edit.value.nom.trim() })
  editOpen.value = false
}

function removeFavorite () {
  $q.dialog({
    title: 'Treure dels preferits',
    message: 'L\'exercici deixarà de sortir a la llista, però se\'n conserva l\'historial. El pots tornar a afegir des del catàleg.',
    cancel: true,
    ok: { label: 'Treure', color: 'negative', flat: true }
  }).onOk(() => {
    store.saveExercise({ ...exercise.value, actiu: false })
    editOpen.value = false
    router.replace({ name: 'exercises' })
  })
}
</script>
