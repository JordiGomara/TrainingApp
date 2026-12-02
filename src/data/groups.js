// Agrupació dels músculs de free-exercise-db (camp primaryMuscles) en els grups
// que es mostren a l'app. El camp `grup` de la pestanya Exercicis guarda l'`id`.
// Els noms visibles són a src/i18n (groups.* i equipment.*).
import { t, tMap } from 'src/i18n'

export const GROUPS = [
  { id: 'pit', muscles: ['chest'] },
  { id: 'esquena', muscles: ['lats', 'middle back', 'lower back', 'traps'] },
  { id: 'espatlles', muscles: ['shoulders', 'neck'] },
  { id: 'bracos', muscles: ['biceps', 'triceps', 'forearms'] },
  { id: 'glutis', muscles: ['glutes', 'abductors'] },
  { id: 'cames', muscles: ['quadriceps', 'hamstrings', 'adductors', 'calves'] },
  { id: 'abdominals', muscles: ['abdominals'] }
]

// Camp `equipment` de free-exercise-db que es mostra com a filtre
export const EQUIPMENT = [
  'machine', 'cable', 'barbell', 'e-z curl bar', 'dumbbell', 'kettlebells', 'body only', 'bands', 'other'
]

const muscleToGroup = Object.fromEntries(
  GROUPS.flatMap(g => g.muscles.map(m => [m, g.id]))
)

export function groupOfMuscle (muscle) {
  return muscleToGroup[muscle] || null
}

export function groupLabel (id) {
  if (!id) return t('groups.none')
  return GROUPS.some(g => g.id === id) ? t(`groups.${id}`) : id
}

export function equipmentLabel (id) {
  return tMap('equipment', id || 'other')
}

export function muscleLabel (id) {
  return tMap('muscles', id)
}
