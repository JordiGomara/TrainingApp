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
      <q-tab name="tots" :label="`${t('exercises.all')} (${exercises.length})`" />
      <q-tab
        v-for="g in groupsWithCount"
        :key="g.id"
        :name="g.id"
        :label="`${groupLabel(g.id)} (${g.count})`"
      />
    </q-tabs>

    <q-banner v-if="!configured" class="bg-orange-1 q-ma-md" rounded>
      <template #avatar><q-icon name="link_off" color="warning" /></template>
      {{ t('exercises.notConfigured') }}
      <template #action>
        <q-btn flat color="primary" :label="t('common.configure')" :to="{ name: 'settings' }" />
      </template>
    </q-banner>

    <q-pull-to-refresh @refresh="refresh">
      <q-list v-if="filtered.length" separator>
        <template v-for="section in sections" :key="section.id">
          <q-item-label v-if="group === 'tots'" header class="text-weight-bold text-primary">
            {{ groupLabel(section.id) }}
          </q-item-label>
          <ExerciseCard v-for="ex in section.items" :key="ex.id" :exercise="ex" />
        </template>
      </q-list>

      <div v-else class="q-pa-lg text-center text-grey-7">
        <q-icon name="star_border" size="48px" />
        <p class="q-mt-md">
          {{ exercises.length ? t('exercises.emptyGroup') : t('exercises.empty') }}
        </p>
        <q-btn color="primary" icon="add" :label="t('exercises.addFromCatalog')" :to="{ name: 'catalog' }" />
      </div>
    </q-pull-to-refresh>

    <q-page-sticky v-if="exercises.length" position="bottom-right" :offset="[16, 16]">
      <q-btn fab icon="add" color="accent" :to="{ name: 'catalog' }" />
    </q-page-sticky>
  </q-page>
</template>

<script setup>
import { computed, ref } from 'vue'
import { useQuasar } from 'quasar'
import store from 'src/store'
import { isConfigured } from 'src/services/api'
import { GROUPS, groupLabel } from 'src/data/groups'
import ExerciseCard from 'src/components/ExerciseCard.vue'
import { t, exerciseName } from 'src/i18n'

const $q = useQuasar()
const group = ref('tots')
const configured = isConfigured()

const groupOrder = Object.fromEntries(GROUPS.map((g, i) => [g.id, i]))

const exercises = computed(() =>
  [...store.activeExercises()].sort((a, b) =>
    (groupOrder[a.grup] ?? 99) - (groupOrder[b.grup] ?? 99) ||
    (Number(a.ordre) || 0) - (Number(b.ordre) || 0) ||
    exerciseName(a).localeCompare(exerciseName(b))
  )
)

const groupsWithCount = computed(() =>
  GROUPS
    .map(g => ({ ...g, count: exercises.value.filter(e => e.grup === g.id).length }))
    .filter(g => g.count > 0)
)

const filtered = computed(() =>
  group.value === 'tots' ? exercises.value : exercises.value.filter(e => e.grup === group.value)
)

const sections = computed(() => {
  const map = new Map()
  for (const ex of filtered.value) {
    if (!map.has(ex.grup)) map.set(ex.grup, { id: ex.grup, items: [] })
    map.get(ex.grup).items.push(ex)
  }
  return [...map.values()]
})

async function refresh (done) {
  await store.sync()
  done()
  if (store.state.error) $q.notify({ type: 'warning', message: store.state.error })
}
</script>
