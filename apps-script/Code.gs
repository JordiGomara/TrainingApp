/**
 * TrainingApp – backend sobre Google Sheets
 *
 * Instal·lació:
 *  1. Al Google Sheet: Extensions > Apps Script. Enganxar aquest fitxer a Code.gs.
 *  2. Configuració del projecte (engranatge) > Propietats de l'script >
 *     afegir TOKEN = <cadena aleatòria llarga>.
 *  3. Desplega > Nou desplegament > Tipus: Aplicació web
 *       Executa com a: Jo     Qui hi té accés: Qualsevol persona
 *     Autoritzar els permisos i copiar la URL .../exec
 *  4. Cada canvi en aquest codi: Desplega > Gestiona els desplegaments >
 *     editar (llapis) > Versió: Nova versió. (La URL no canvia.)
 *
 * API:
 *  GET  ?token=...                 -> { exercicis: [...], registres: [...] }
 *  GET  ?token=...&action=ping     -> { ok: true }
 *  POST { token, exercici?, registres? }  (Content-Type: text/plain)
 *       exercici:  upsert per id a la pestanya Exercicis
 *       registres: upsert per (data, exercici_id) a la pestanya Registres
 */

const TZ = 'Europe/Madrid'
const DATE_COLUMNS = ['data']

function json (data) {
  return ContentService.createTextOutput(JSON.stringify(data))
    .setMimeType(ContentService.MimeType.JSON)
}

function checkToken (token) {
  const expected = PropertiesService.getScriptProperties().getProperty('TOKEN')
  return Boolean(expected) && token === expected
}

function fmtDate (d) {
  return d instanceof Date ? Utilities.formatDate(d, TZ, 'yyyy-MM-dd') : String(d)
}

function sheet (name) {
  return SpreadsheetApp.getActive().getSheetByName(name)
}

function rows (name) {
  const [header, ...data] = sheet(name).getDataRange().getValues()
  return data
    .filter(r => r.some(v => v !== ''))
    .map(r => Object.fromEntries(header.map((h, i) => {
      const v = r[i]
      return [h, DATE_COLUMNS.includes(h) && v !== '' ? fmtDate(v) : v]
    })))
}

function doGet (e) {
  if (!checkToken(e.parameter.token)) return json({ error: 'unauthorized' })
  if (e.parameter.action === 'ping') return json({ ok: true })
  return json({
    exercicis: rows('Exercicis'),
    registres: rows('Registres')
  })
}

function doPost (e) {
  let body
  try {
    body = JSON.parse(e.postData.contents)
  } catch (err) {
    return json({ error: 'invalid_json' })
  }
  if (!checkToken(body.token)) return json({ error: 'unauthorized' })

  const lock = LockService.getScriptLock()
  lock.waitLock(10000)
  try {
    if (body.exercici) upsertExercici(body.exercici)
    ;(body.registres || []).forEach(upsertRegistre)
  } finally {
    lock.releaseLock()
  }
  return json({ ok: true })
}

function upsertExercici (ex) {
  if (!ex.id) throw new Error('exercici sense id')
  const sh = sheet('Exercicis')
  const values = sh.getDataRange().getValues()
  const header = values[0]
  const row = header.map(h => (ex[h] === undefined || ex[h] === null) ? '' : ex[h])
  const idx = values.findIndex((r, i) => i > 0 && r[0] === ex.id)
  if (idx > 0) sh.getRange(idx + 1, 1, 1, row.length).setValues([row])
  else sh.appendRow(row)
}

function upsertRegistre (r) {
  if (!r.data || !r.exercici_id) throw new Error('registre sense data o exercici_id')
  const sh = sheet('Registres')
  const values = sh.getDataRange().getValues()
  const row = [
    r.data, r.exercici_id,
    r.pes_min ?? '', r.pes_max ?? '',
    r.reps ?? '', r.notes ?? '',
    new Date().toISOString()
  ]
  const idx = values.findIndex((v, i) => i > 0 && fmtDate(v[0]) === r.data && v[1] === r.exercici_id)
  if (idx > 0) sh.getRange(idx + 1, 1, 1, row.length).setValues([row])
  else sh.appendRow(row)
}
