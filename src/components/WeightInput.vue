<template>
  <q-input
    :model-value="modelValue"
    :label="label"
    :placeholder="placeholder"
    type="number"
    inputmode="decimal"
    step="0.5"
    min="0"
    suffix="kg"
    outlined
    stack-label
    class="weight-input"
    input-class="text-center text-h6"
    @update:model-value="v => emit('update:modelValue', toNum(v))"
  >
    <template #prepend>
      <q-btn round flat dense icon="remove" @click="add(-step)" />
    </template>
    <template #append>
      <q-btn round flat dense icon="add" @click="add(step)" />
    </template>
  </q-input>
</template>

<script setup>
import { toNum } from 'src/utils/format'

const props = defineProps({
  modelValue: { type: Number, default: null },
  label: { type: String, default: '' },
  placeholder: { type: String, default: '' },
  step: { type: Number, default: 2.5 }
})
const emit = defineEmits(['update:modelValue'])

function add (delta) {
  const base = props.modelValue ?? toNum(props.placeholder) ?? 0
  emit('update:modelValue', Math.max(0, Math.round((base + delta) * 100) / 100))
}
</script>

<style scoped>
/* Amaga les fletxes del navegador: ja hi ha els botons − i + */
.weight-input :deep(input[type=number]) {
  -moz-appearance: textfield;
  appearance: textfield;
}
.weight-input :deep(input::-webkit-outer-spin-button),
.weight-input :deep(input::-webkit-inner-spin-button) {
  -webkit-appearance: none;
  margin: 0;
}
</style>
