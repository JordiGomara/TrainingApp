<template>
  <q-page class="column no-wrap" :style-fn="(offset, height) => ({ height: `${height - offset}px` })">
    <div class="q-px-md q-pt-md">
      <q-input v-model="search" dense outlined clearable debounce="200" placeholder="Cercar (en anglès: press, curl, row...)">
        <template #prepend><q-icon name="search" /></template>
      </q-input>

      <div class="text-caption text-grey-7 q-mt-sm">Grup muscular</div>
      <div class="chips-row">
        <q-chip
          v-for="g in GROUPS"
          :key="g.id"
          clickable
          dense
          :color="group === g.id ? 'primary' : undefined"
          :text-color="group === g.id ? 'white' : undefined"
          @click="group = group === g.id ? null : g.id"
        >
          {{ g.label }}
        </q-chip>
      </div>

      <div class="text-caption text-grey-7">Tipus</div>
      <div class="chips-row">
        <q-chip
          v-for="e in EQUIPMENT"
          :key="e.id"
          clickable
          dense
          :color="equipment.includes(e.id) ? 'secondary' : undefined"
          :text-color="equipment.includes(e.id) ? 'white' : undefined"
          @click="toggleEquipment(e.id)"
        >
          {{ e.label }}
        </q-chip>
      </div>

      <div class="row items-center q-py-xs">
        <q-toggle v-model="onlyFavorites" dense label="Només preferits" />
        <q-space />
        <span class="text-caption text-grey-7">{{ results.length }} exercicis</span>
      </div>
    </div>

    <q-separator />

    <div v-if="loading" class="flex flex-center q-pa-xl">
      <q-spinner size="lg" color="primary" />
    </div>

    <q-virtual-scroll
      v-else
      v-slot="{ item }"
      :items="results"
      :virtual-scroll-item-size="72"
      class="col"
    >
      <q-item :key="item.id" clickable @click="preview = item">
        <q-item-section avatar>
          <ExerciseThumb :src="catalogImages(item)[0]" />
        </q-item-section>
        <q-item-section>
          <q-item-label>{{ displayName(item) }}</q-item-label>
          <q-item-label caption>
            {{ groupLabel(item.grup) }} · {{ equipmentLabel(item.equipment) }}
            <template v-if="group && !item.primaryGroups.has(group)"> · secundari</template>
          </q-item-label>
        </q-item-section>
        <q-item-section side>
          <q-btn
            flat
            round
            :icon="isFavorite(item.id) ? 'star' : 'star_border'"
            :color="isFavorite(item.id) ? 'amber-8' : 'grey-6'"
            @click.stop="toggleFavorite(item)"
          />
        </q-item-section>
      </q-item>
    </q-virtual-scroll>

    <q-page-sticky position="bottom-right" :offset="[16, 16]">
      <q-btn fab-mini icon="edit_note" color="accent" @click="customOpen = true">
        <q-tooltip>Exercici personalitzat</q-tooltip>
      </q-btn>
    </q-page-sticky>

    <!-- Vista prèvia -->
    <q-dialog :model-value="!!preview" @update:model-value="v => !v && (preview = null)">
      <q-card v-if="preview" style="width: 100%; max-width: 480px">
        <q-carousel
          v-model="slide"
          animated
          swipeable
          infinite
          navigation
          height="240px"
          class="bg-grey-2"
        >
          <q-carousel-slide
            v-for="(src, i) in catalogImages(preview)"
            :key="src"
            :name="i"
            class="q-pa-none"
          >
            <q-img :src="src" fit="contain" height="240px" />
          </q-carousel-slide>
        </q-carousel>
        <q-card-section>
          <div class="text-h6">{{ preview.name }}</div>
          <div class="text-caption text-grey-7">
            {{ equipmentLabel(preview.equipment) }} · {{ preview.primaryMuscles.join(', ') }}
            <template v-if="preview.secondaryMuscles?.length"> (+ {{ preview.secondaryMuscles.join(', ') }})</template>
          </div>
        </q-card-section>
        <q-card-actions align="right">
          <q-btn flat label="Tancar" v-close-popup />
          <q-btn
            :icon="isFavorite(preview.id) ? 'star' : 'star_border'"
            :label="isFavorite(preview.id) ? 'Treure dels preferits' : 'Afegir als preferits'"
            :color="isFavorite(preview.id) ? 'grey-7' : 'primary'"
            @click="toggleFavorite(preview)"
          />
        </q-card-actions>
      </q-card>
    </q-dialog>

    <!-- Exercici personalitzat (màquina que no surt al catàleg) -->
    <q-dialog v-model="customOpen">
      <q-card style="width: 100%; max-width: 480px">
        <q-card-section class="text-h6">Exercici personalitzat</q-card-section>
        <q-card-section class="q-gutter-md">
          <q-input v-model="custom.nom" outlined label="Nom *" autofocus />
          <q-select v-model="custom.grup" outlined label="Grup *" :options="groupOptions" emit-value map-options />
          <q-input v-model="custom.imatge_url" outlined label="URL d'una imatge (opcional)" />
        </q-card-section>
        <q-card-actions align="right">
          <q-btn flat label="Cancel·lar" v-close-popup />
          <q-btn color="primary" label="Afegir" :disable="!custom.nom || !custom.grup" @click="addCustom" />
        </q-card-actions>
      </q-card>
    </q-dialog>
  </q-page>
</template>

<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import { useQuasar } from 'quasar'
import store from 'src/store'
import { loadCatalog, catalogImages } from 'src/services/catalog'
import { GROUPS, EQUIPMENT, groupLabel, equipmentLabel } from 'src/data/groups'
import { slugify } from 'src/utils/format'
import ExerciseThumb from 'src/components/ExerciseThumb.vue'

const $q = useQuasar()

const catalog = ref([])
const loading = ref(true)
const search = ref('')
const group = ref(null)
const equipment = ref([])
const onlyFavorites = ref(false)
const preview = ref(null)
const slide = ref(0)
const customOpen = ref(false)
const custom = ref({ nom: '', grup: null, imatge_url: '' })

const groupOptions = GROUPS.map(g => ({ label: g.label, value: g.id }))

onMounted(async () => {
  catalog.value = await loadCatalog()
  loading.value = false
})

watch(preview, () => { slide.value = 0 })

const favorites = computed(() => new Set(store.activeExercises().map(e => e.id)))

function isFavorite (id) {
  return favorites.value.has(id)
}

// Si l'exercici ja és als preferits, es mostra amb el nom que li has posat
function displayName (item) {
  return store.getExercise(item.id)?.nom || item.name
}

const results = computed(() => {
  const q = (search.value || '').trim().toLowerCase()
  const words = q ? q.split(/\s+/) : []
  const list = catalog.value.filter(e =>
    (!group.value || e.primaryGroups.has(group.value) || e.secondaryGroups.has(group.value)) &&
    (!equipment.value.length || equipment.value.includes(e.equipment || 'other')) &&
    (!onlyFavorites.value || favorites.value.has(e.id)) &&
    words.every(w => e.search.includes(w))
  )
  // Primer els que treballen el grup com a múscul principal
  if (group.value) {
    list.sort((a, b) => Number(b.primaryGroups.has(group.value)) - Number(a.primaryGroups.has(group.value)))
  }
  return list
})

function toggleEquipment (id) {
  const i = equipment.value.indexOf(id)
  if (i >= 0) equipment.value.splice(i, 1)
  else equipment.value.push(id)
}

function toggleFavorite (item) {
  const existing = store.getExercise(item.id)
  if (isFavorite(item.id)) {
    store.saveExercise({ ...existing, actiu: false })
    $q.notify({ message: 'Tret dels preferits', timeout: 1200 })
    return
  }
  // Si el grup filtrat és un dels principals de l'exercici, s'assigna a aquest grup
  const grup = existing?.grup ||
    (group.value && item.primaryGroups.has(group.value) ? group.value : item.grup)
  store.saveExercise(existing
    ? { ...existing, actiu: true }
    : {
        id: item.id,
        nom: item.name,
        grup,
        rutina: '',
        series: '',
        reps: '',
        imatge_id: item.id,
        imatge_url: '',
        ordre: store.nextOrder(grup),
        actiu: true
      })
  $q.notify({ type: 'positive', message: 'Afegit als preferits', timeout: 1200 })
}

function addCustom () {
  const { nom, grup, imatge_url } = custom.value
  let id = 'custom-' + slugify(nom)
  if (store.getExercise(id)) id += '-' + Date.now().toString(36)
  store.saveExercise({
    id,
    nom: nom.trim(),
    grup,
    rutina: '',
    series: '',
    reps: '',
    imatge_id: '',
    imatge_url: (imatge_url || '').trim(),
    ordre: store.nextOrder(grup),
    actiu: true
  })
  customOpen.value = false
  custom.value = { nom: '', grup: null, imatge_url: '' }
  $q.notify({ type: 'positive', message: 'Exercici afegit' })
}
</script>

<style scoped>
.chips-row {
  display: flex;
  flex-wrap: nowrap;
  overflow-x: auto;
  margin: 0 -4px 4px;
}
.chips-row .q-chip {
  flex-shrink: 0;
}
</style>
