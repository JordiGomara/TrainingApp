// Traduccions de l'app (català / castellà / anglès). Mòdul propi i petit: t('clau.subclau', { param })
import { reactive } from 'vue'
import { Lang } from 'quasar'
import quasarCa from 'quasar/lang/ca'
import quasarEs from 'quasar/lang/es'
import quasarEn from 'quasar/lang/en-US'
import ca from './ca'
import es from './es'
import en from './en'
import names from 'src/data/exercise-names.json'

const KEY = 'ta:lang'

export const LOCALES = {
  ca: { short: 'CA', label: 'Català', intl: 'ca-ES', messages: ca, quasar: quasarCa, nameIndex: 0 },
  es: { short: 'ES', label: 'Castellano', intl: 'es-ES', messages: es, quasar: quasarEs, nameIndex: 1 },
  en: { short: 'EN', label: 'English', intl: 'en-GB', messages: en, quasar: quasarEn, nameIndex: 2 }
}

function initialLocale () {
  const saved = localStorage.getItem(KEY)
  if (LOCALES[saved]) return saved
  const nav = (navigator.language || '').toLowerCase()
  if (nav.startsWith('es')) return 'es'
  if (nav.startsWith('en')) return 'en'
  return 'ca'
}

export const i18n = reactive({ locale: initialLocale() })

export function setLocale (locale) {
  if (!LOCALES[locale]) return
  i18n.locale = locale
  localStorage.setItem(KEY, locale)
  Lang.set(LOCALES[locale].quasar)
  document.documentElement.lang = locale
}

export function intlLocale () {
  return LOCALES[i18n.locale].intl
}

function lookup (messages, key) {
  return key.split('.').reduce((o, k) => (o == null ? undefined : o[k]), messages)
}

export function t (key, params) {
  let msg = lookup(LOCALES[i18n.locale].messages, key)
  if (msg === undefined) msg = lookup(ca, key)
  if (typeof msg !== 'string') return key
  return params ? msg.replace(/\{(\w+)\}/g, (_, p) => (params[p] ?? `{${p}}`)) : msg
}

// Diccionaris amb claus que contenen espais (equipment, muscles)
export function tMap (section, id) {
  return LOCALES[i18n.locale].messages[section]?.[id] ?? ca[section]?.[id] ?? id
}

// ---------- noms d'exercicis ----------
// src/data/exercise-names.json: { id: [català, castellà, anglès] } (l'índex és nameIndex)

export function catalogName (id, fallback = '') {
  const tr = names[id]
  return tr ? tr[LOCALES[i18n.locale].nameIndex] : fallback
}

// Nom que es mostra d'un exercici preferit. Si el nom guardat és una de les traduccions
// (o l'original en anglès), es mostra en l'idioma actual; si l'has canviat, es respecta.
export function exerciseName (ex) {
  if (!ex) return ''
  const tr = names[ex.imatge_id] || names[ex.id]
  if (!tr) return ex.nom || ''
  if (!ex.nom || tr.includes(String(ex.nom).trim())) return tr[LOCALES[i18n.locale].nameIndex]
  return ex.nom
}

// Text de cerca: tots els idiomes a la vegada, sense accents
export function searchText (id, englishName) {
  const tr = names[id] || []
  return normalizeSearch([...tr, englishName].join(' '))
}

export function normalizeSearch (s) {
  return String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
}
