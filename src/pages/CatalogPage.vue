<template>
  <q-page class="column no-wrap" :style-fn="(offset, height) => ({ height: `${height - offset}px` })">
    <div class="q-px-md q-pt-md">
      <q-input v-model="search" dense outlined clearable debounce="200" :placeholder="t('catalog.search')">
        <template #prepend><q-icon name="search" /></template>
      </q-input>

      <div class="text-caption text-grey-7 q-mt-sm">{{ t('catalog.group') }}</div>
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
          {{ groupLabel(g.id) }}
        </q-chip>
      </div>

      <div class="text-caption text-grey-7">{{ t('catalog.type') }}</div>
      <div class="chips-row">
        <q-chip
          v-for="id in EQUIPMENT"
          :key="id"
          clickable
          dense
          :color="equipment.includes(id) ? 'secondary' : undefined"
          :text-color="equipment.includes(id) ? 'white' : undefined"
          @click="toggleEquipment(id)"
        >
          {{ equipmentLabel(id) }}
        </q-chip>
      </div>

      <div class="row items-center q-py-xs">
        <q-toggle v-model="onlyFavorites" dense :label="t('catalog.onlyFavorites')" />
        <q-space />
        <span class="text-caption text-grey-7">{{ t('catalog.count', { n: results.length }) }}</span>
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
            <template v-if="group && !item.primaryGroups.has(group)"> · {{ t('catalog.secondary') }}</template>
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
        <q-tooltip>{{ t('catalog.custom') }}</q-tooltip>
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
          <div class="text-h6">{{ displayName(preview) }}</div>
          <div class="text-caption text-grey-7">
            {{ equipmentLabel(preview.equipment) }} · {{ preview.primaryMuscles.map(muscleLabel).join(', ') }}
            <template v-if="preview.secondaryMuscles?.length"> (+ {{ preview.secondaryMuscles.map(muscleLabel).join(', ') }})</template>
          </div>
          <div class="text-caption text-grey-5">{{ preview.name }}</div>
        </q-card-section>
        <q-card-actions align="right">
          <q-btn v-close-popup flat :label="t('common.close')" />
          <q-btn
            :icon="isFavorite(preview.id) ? 'star' : 'star_border'"
            :label="isFavorite(preview.id) ? t('catalog.removeFavorite') : t('catalog.addFavorite')"
            :color="isFavorite(preview.id) ? 'grey-7' : 'primary'"
            @click="toggleFavorite(preview)"
          />
        </q-card-actions>
      </q-card>
    </q-dialog>

    <!-- Exercici personalitzat (màquina que no surt al catàleg) -->
    <q-dialog v-model="customOpen">
      <q-card style="width: 100%; max-width: 480px">
        <q-card-section class="text-h6">{{ t('catalog.custom') }}</q-card-section>
        <q-card-section class="q-gutter-md">
          <q-input v-model="custom.nom" outlined :label="t('catalog.name')" autofocus />
          <q-select v-model="custom.grup" outlined :label="t('catalog.groupRequired')" :options="groupOptions" emit-value map-options />
          <q-input v-model="custom.imatge_url" outlined :label="t('catalog.imageUrl')" />
        </q-card-section>
        <q-card-actions align="right">
          <q-btn v-close-popup flat :label="t('common.cancel')" />
          <q-btn color="primary" :label="t('common.add')" :disable="!custom.nom || !custom.grup" @click="addCustom" />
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
import { GROUPS, EQUIPMENT, groupLabel, equipmentLabel, muscleLabel } from 'src/data/groups'
import { t, catalogName, exerciseName, normalizeSearch } from 'src/i18n'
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

const groupOptions = computed(() => GROUPS.map(g => ({ label: groupLabel(g.id), value: g.id })))

onMounted(async () => {
  catalog.value = await loadCatalog()
  loading.value = false
})

watch(preview, () => { slide.value = 0 })

const favorites = computed(() => new Set(store.activeExercises().map(e => e.id)))

function isFavorite (id) {
  return favorites.value.has(id)
}

// Si l'exercici és als preferits es mostra com el tens tu (pots haver-li canviat el nom)
function displayName (item) {
  const fav = store.getExercise(item.id)
  return fav ? exerciseName(fav) : catalogName(item.id, item.name)
}

const results = computed(() => {
  const q = normalizeSearch((search.value || '').trim())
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
    $q.notify({ message: t('catalog.removed'), timeout: 1200 })
    return
  }
  // Si el grup filtrat és un dels principals de l'exercici, s'assigna a aquest grup
  const grup = existing?.grup ||
    (group.value && item.primaryGroups.has(group.value) ? group.value : item.grup)
  store.saveExercise(existing
    ? { ...existing, actiu: true }
    : {
        id: item.id,
        // Es guarda el nom en l'idioma actual; com que és una traducció, l'app el
        // continuarà mostrant en l'idioma que triïs
        nom: catalogName(item.id, item.name),
        grup,
        rutina: '',
        series: '',
        reps: '',
        imatge_id: item.id,
        imatge_url: '',
        ordre: store.nextOrder(grup),
        actiu: true
      })
  $q.notify({ type: 'positive', message: t('catalog.added'), timeout: 1200 })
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
  $q.notify({ type: 'positive', message: t('catalog.customAdded') })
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
