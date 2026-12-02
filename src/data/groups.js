// Agrupació dels músculs de free-exercise-db (camp primaryMuscles) en els grups
// que es mostren a l'app. El camp `grup` de la pestanya Exercicis guarda l'`id`.
export const GROUPS = [
  { id: 'pit', label: 'Pit', muscles: ['chest'] },
  { id: 'esquena', label: 'Esquena', muscles: ['lats', 'middle back', 'lower back', 'traps'] },
  { id: 'espatlles', label: 'Espatlles', muscles: ['shoulders', 'neck'] },
  { id: 'bracos', label: 'Braços', muscles: ['biceps', 'triceps', 'forearms'] },
  { id: 'glutis', label: 'Glutis', muscles: ['glutes', 'abductors'] },
  { id: 'cames', label: 'Cames', muscles: ['quadriceps', 'hamstrings', 'adductors', 'calves'] },
  { id: 'abdominals', label: 'Abdominals', muscles: ['abdominals'] }
]

// Camp `equipment` de free-exercise-db
export const EQUIPMENT = [
  { id: 'machine', label: 'Màquina' },
  { id: 'cable', label: 'Politja' },
  { id: 'barbell', label: 'Barra' },
  { id: 'e-z curl bar', label: 'Barra Z' },
  { id: 'dumbbell', label: 'Manuelles' },
  { id: 'kettlebells', label: 'Kettlebell' },
  { id: 'body only', label: 'Pes corporal' },
  { id: 'bands', label: 'Gomes' },
  { id: 'other', label: 'Altres' }
]

const muscleToGroup = Object.fromEntries(
  GROUPS.flatMap(g => g.muscles.map(m => [m, g.id]))
)

export function groupOfMuscle (muscle) {
  return muscleToGroup[muscle] || null
}

export function groupLabel (id) {
  return GROUPS.find(g => g.id === id)?.label || id || 'Sense grup'
}

const OTHER_EQUIPMENT = {
  'medicine ball': 'Pilota medicinal',
  'exercise ball': 'Fitball',
  'foam roll': 'Corró'
}

export function equipmentLabel (id) {
  if (!id) return 'Altres'
  return EQUIPMENT.find(e => e.id === id)?.label || OTHER_EQUIPMENT[id] || id
}
