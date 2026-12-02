// Catàleg d'exercicis de free-exercise-db (https://github.com/yuhonas/free-exercise-db, domini públic).
// src/data/exercises.json es genera amb scripts/update-catalog.py i va dins de l'app,
// així el catàleg funciona sense connexió. Les imatges es carreguen de GitHub Pages.
import { GROUPS, groupOfMuscle } from 'src/data/groups'
import { searchText } from 'src/i18n'

const IMG_BASE = 'https://yuhonas.github.io/free-exercise-db/exercises/'

let catalog = null
let byId = null

export async function loadCatalog () {
  if (!catalog) {
    const { default: data } = await import(/* webpackChunkName: "catalog" */ 'src/data/exercises.json')
    catalog = data.map(e => {
      const primary = new Set(e.primaryMuscles.map(groupOfMuscle).filter(Boolean))
      const secondary = new Set((e.secondaryMuscles || []).map(groupOfMuscle).filter(g => g && !primary.has(g)))
      return {
        ...e,
        grup: groupOfMuscle(e.primaryMuscles[0]) || GROUPS[0].id,
        primaryGroups: primary,
        secondaryGroups: secondary,
        search: searchText(e.id, e.name)
      }
    })
    byId = new Map(catalog.map(e => [e.id, e]))
  }
  return catalog
}

// Només funciona després de loadCatalog()
export function catalogEntry (id) {
  return byId?.get(id) || null
}

export function catalogImages (entry) {
  return (entry?.images || []).map(p => IMG_BASE + p)
}

// Imatges d'un exercici de la pestanya Exercicis: imatge_url té prioritat
export function exerciseImages (ex) {
  if (!ex) return []
  if (ex.imatge_url) return [ex.imatge_url]
  if (ex.imatge_id) return [0, 1].map(i => `${IMG_BASE}${ex.imatge_id}/${i}.jpg`)
  return []
}
