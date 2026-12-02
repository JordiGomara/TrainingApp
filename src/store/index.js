// Estat de l'app: dades del Google Sheet en cache a localStorage + cua de canvis
// pendents de pujar. Offline first: tot es desa en local a l'instant i es puja
// quan hi ha connexió.
import { reactive, readonly } from 'vue'
import { api, isConfigured } from 'src/services/api'
import { localIsoDate, normalizeDate } from 'src/utils/format'
import { t } from 'src/i18n'

const STATE_KEY = 'ta:state'

const state = reactive({
  exercicis: [],
  registres: [],
  // Cada element: { kind: 'registre' | 'exercici', key, data }
  queue: [],
  lastSync: null,
  syncing: false,
  error: null
})

// ---------- persistència ----------

function persist () {
  const { exercicis, registres, queue, lastSync } = state
  try {
    localStorage.setItem(STATE_KEY, JSON.stringify({ exercicis, registres, queue, lastSync }))
  } catch (e) {
    console.error('No s\'ha pogut desar l\'estat', e)
  }
}

function load () {
  try {
    const saved = JSON.parse(localStorage.getItem(STATE_KEY))
    if (saved) {
      Object.assign(state, saved)
      state.registres = normalizeRegistres(state.registres)
    }
  } catch (e) {
    console.error('Estat local corrupte, es descarta', e)
  }
}

// ---------- helpers ----------

export function today () {
  return localIsoDate()
}

function normalizeRegistres (list) {
  return (list || []).map(r => ({ ...r, data: normalizeDate(r.data) }))
}

const registreKey = r => `${r.data}|${r.exercici_id}`

function upsert (list, item, keyFn) {
  const key = keyFn(item)
  const i = list.findIndex(x => keyFn(x) === key)
  if (i >= 0) list.splice(i, 1, { ...list[i], ...item })
  else list.push(item)
}

function enqueue (kind, key, data) {
  // Si ja hi ha un canvi pendent per la mateixa clau, el substitueix
  const i = state.queue.findIndex(q => q.kind === kind && q.key === key)
  const entry = { kind, key, data }
  if (i >= 0) state.queue.splice(i, 1, entry)
  else state.queue.push(entry)
}

// Torna a aplicar sobre les dades del servidor els canvis que encara no s'han pujat
function applyQueue () {
  for (const q of state.queue) {
    if (q.kind === 'registre') upsert(state.registres, q.data, registreKey)
    else upsert(state.exercicis, q.data, x => x.id)
  }
}

// ---------- consultes ----------

function isActive (ex) {
  return !(ex.actiu === false || String(ex.actiu).toUpperCase() === 'FALSE')
}

function activeExercises () {
  return state.exercicis.filter(isActive)
}

function getExercise (id) {
  return state.exercicis.find(e => e.id === id) || null
}

function nextOrder (grup) {
  const orders = state.exercicis.filter(e => e.grup === grup).map(e => Number(e.ordre) || 0)
  return (orders.length ? Math.max(...orders) : 0) + 1
}

function registresOf (exId) {
  return state.registres
    .filter(r => r.exercici_id === exId)
    .sort((a, b) => (a.data < b.data ? 1 : -1))
}

function lastRecord (exId) {
  const t = today()
  return registresOf(exId).find(r => r.data < t) || null
}

function todayRecord (exId) {
  const t = today()
  return state.registres.find(r => r.exercici_id === exId && r.data === t) || null
}

function isPending (kind, key) {
  return state.queue.some(q => q.kind === kind && q.key === key)
}

// ---------- accions ----------

function saveRecord (exId, { pes_min = null, pes_max = null, reps = '', notes = '' }) {
  const registre = { data: today(), exercici_id: exId, pes_min, pes_max, reps, notes }
  upsert(state.registres, registre, registreKey)
  enqueue('registre', registreKey(registre), registre)
  persist()
  flush()
}

function saveExercise (exercici) {
  upsert(state.exercicis, exercici, x => x.id)
  enqueue('exercici', exercici.id, exercici)
  persist()
  flush()
}

let flushing = null

// Puja la cua en ordre. S'atura al primer error (es reintentarà més tard).
function flush () {
  if (flushing) return flushing
  if (!isConfigured() || !state.queue.length) return Promise.resolve()

  flushing = (async () => {
    try {
      while (state.queue.length) {
        const q = state.queue[0]
        if (q.kind === 'registre') await api.push({ registres: [q.data] })
        else await api.push({ exercici: q.data })
        state.queue.shift()
        persist()
      }
      state.error = null
    } catch (e) {
      state.error = e.message
      if (e.code !== 'network') console.error('flush', e)
    } finally {
      flushing = null
    }
  })()
  return flushing
}

// Puja els pendents i descarrega les dades del full
async function sync () {
  if (!isConfigured()) {
    state.error = t('errors.config')
    return
  }
  if (state.syncing) return
  state.syncing = true
  try {
    await flush()
    const { exercicis, registres } = await api.fetchAll()
    state.exercicis = exercicis
    state.registres = normalizeRegistres(registres)
    applyQueue()
    state.lastSync = new Date().toISOString()
    state.error = null
    persist()
  } catch (e) {
    state.error = e.message
  } finally {
    state.syncing = false
  }
}

function clearLocalData () {
  Object.assign(state, { exercicis: [], registres: [], queue: [], lastSync: null, error: null })
  persist()
}

load()

export default {
  state: readonly(state),
  isActive,
  activeExercises,
  getExercise,
  nextOrder,
  registresOf,
  lastRecord,
  todayRecord,
  isPending,
  saveRecord,
  saveExercise,
  flush,
  sync,
  clearLocalData
}
