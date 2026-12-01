<template>
  <q-page class="q-pa-md">
    <q-input v-model="search" dense outlined clearable placeholder="Cercar exercici..." class="q-mb-md">
      <template #prepend><q-icon name="search" /></template>
    </q-input>

    <div class="text-caption text-grey-7">Grup muscular</div>
    <div class="q-mb-sm">
      <q-chip
        v-for="g in GROUPS"
        :key="g.id"
        clickable
        :selected="group === g.id"
        :color="group === g.id ? 'primary' : undefined"
        :text-color="group === g.id ? 'white' : undefined"
        @click="group = group === g.id ? null : g.id"
      >
        {{ g.label }}
      </q-chip>
    </div>

    <div class="text-caption text-grey-7">Tipus</div>
    <div class="q-mb-md">
      <q-chip
        v-for="e in EQUIPMENT"
        :key="e.id"
        clickable
        :color="equipment.includes(e.id) ? 'secondary' : undefined"
        :text-color="equipment.includes(e.id) ? 'white' : undefined"
        @click="toggleEquipment(e.id)"
      >
        {{ e.label }}
      </q-chip>
    </div>

    <!-- TODO (pas 6b): resultats de free-exercise-db amb miniatura i botó ⭐
         per afegir/treure dels preferits (pestanya Exercicis). -->
    <div class="text-center text-grey-7 q-pa-lg">
      Aquí apareixeran els exercicis del catàleg.
    </div>
  </q-page>
</template>

<script setup>
import { ref } from 'vue'
import { GROUPS, EQUIPMENT } from 'src/data/groups'

const search = ref('')
const group = ref(null)
const equipment = ref([])

function toggleEquipment (id) {
  const i = equipment.value.indexOf(id)
  if (i >= 0) equipment.value.splice(i, 1)
  else equipment.value.push(id)
}
</script>
