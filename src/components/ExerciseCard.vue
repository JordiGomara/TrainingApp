<template>
  <q-item clickable :to="{ name: 'exercise', params: { id: exercise.id } }">
    <q-item-section avatar>
      <ExerciseThumb :src="images[0]" />
    </q-item-section>

    <q-item-section>
      <q-item-label class="text-weight-medium">{{ name }}</q-item-label>
      <q-item-label caption>
        {{ groupLabel(exercise.grup) }}<template v-if="series"> · {{ series }}</template>
      </q-item-label>
      <q-item-label caption>
        <template v-if="last">{{ t('exercises.last') }} <b>{{ formatWeights(last) }}</b> ({{ formatDate(last.data) }})</template>
        <template v-else>{{ t('exercises.noRecords') }}</template>
      </q-item-label>
    </q-item-section>

    <q-item-section side>
      <div class="column items-end q-gutter-xs">
        <q-badge v-if="today" color="positive">
          <q-icon name="check" class="q-mr-xs" />{{ formatWeights(today) }}
        </q-badge>
        <q-icon v-if="pending" name="cloud_upload" color="warning" size="xs">
          <q-tooltip>{{ t('common.pending') }}</q-tooltip>
        </q-icon>
      </div>
    </q-item-section>
  </q-item>
</template>

<script setup>
import { computed } from 'vue'
import store from 'src/store'
import { exerciseImages } from 'src/services/catalog'
import { groupLabel } from 'src/data/groups'
import { formatWeights, formatDate, seriesText } from 'src/utils/format'
import { t, exerciseName } from 'src/i18n'
import ExerciseThumb from './ExerciseThumb.vue'

const props = defineProps({
  exercise: { type: Object, required: true }
})

const images = computed(() => exerciseImages(props.exercise))
const name = computed(() => exerciseName(props.exercise))
const series = computed(() => seriesText(props.exercise))
const last = computed(() => store.lastRecord(props.exercise.id))
const today = computed(() => store.todayRecord(props.exercise.id))
const pending = computed(() =>
  store.isPending('exercici', props.exercise.id) ||
  (today.value && store.isPending('registre', `${today.value.data}|${props.exercise.id}`))
)
</script>
