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

export function formatDate (iso) {
  if (!iso) return ''
  const [y, m, d] = iso.split('-').map(Number)
  return new Date(y, m - 1, d).toLocaleDateString('ca-ES', { day: 'numeric', month: 'short', year: 'numeric' })
}

export function seriesText (ex) {
  if (ex.series && ex.reps) return `${ex.series}×${ex.reps}`
  if (ex.series) return `${ex.series} sèries`
  if (ex.reps) return `${ex.reps} reps`
  return ''
}

export function slugify (text) {
  return String(text)
    .normalize('NFD').replace(/[̀-ͯ]/g, '')
    .toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
}
