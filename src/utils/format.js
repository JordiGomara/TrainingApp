import { t, intlLocale } from 'src/i18n'

export function toNum (v) {
  if (v === '' || v === null || v === undefined) return null
  const n = Number(String(v).replace(',', '.'))
  return Number.isFinite(n) ? n : null
}

export function formatWeights (r) {
  if (!r) return ''
  const min = toNum(r.pes_min)
  const max = toNum(r.pes_max)
  if (min !== null && max !== null) return min === max ? `${min} kg` : `${min}–${max} kg`
  if (max !== null) return `${max} kg`
  if (min !== null) return `${min} kg`
  return '—'
}

const pad = n => String(n).padStart(2, '0')

// Data local en format AAAA-MM-DD
export function localIsoDate (d = new Date()) {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

// Accepta 'AAAA-MM-DD' o una data/hora completa ('2026-12-02T23:00:00.000Z', que és
// com arriba una data de Sheets si l'Apps Script no la formata) i retorna 'AAAA-MM-DD'
// en hora local.
export function normalizeDate (v) {
  if (v === null || v === undefined || v === '') return ''
  const s = String(v)
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s
  const d = new Date(s)
  return Number.isNaN(d.getTime()) ? s : localIsoDate(d)
}

export function formatDate (value, locale = intlLocale()) {
  const iso = normalizeDate(value)
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso)
  if (!m) return iso
  return new Date(+m[1], +m[2] - 1, +m[3]).toLocaleDateString(locale, { day: 'numeric', month: 'short', year: 'numeric' })
}

export function seriesText (ex) {
  if (ex.series && ex.reps) return `${ex.series}×${ex.reps}`
  if (ex.series) return t('common.sets', { n: ex.series })
  if (ex.reps) return t('common.repsN', { n: ex.reps })
  return ''
}

export function slugify (text) {
  return String(text)
    .normalize('NFD').replace(/[̀-ͯ]/g, '')
    .toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
}
