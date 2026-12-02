# Guia d'implementació – TrainingApp

App Android (Quasar 2 + Vue 3 + Cordova) amb el llistat d'exercicis del gimnàs, una imatge per exercici i el registre del pes mínim/màxim (últim cop vs. avui). Les dades són en un full de càlcul a Google Drive.

Base de referència: `feines-proveidors-client` (Quasar 2, `@quasar/app-webpack` 4, Cordova, build amb Docker). Es copia l'estructura i es treu tot el que és multi-client, Sentry, Leaflet, càmera, etc.

---

## 0. Decisions clau (abans de picar codi)

### 0.1 Com llegir/escriure l'Excel de Drive

| Opció | Com funciona | Pros | Contres |
|---|---|---|---|
| **A. Google Sheets + Apps Script Web App (recomanada)** | Convertir l'Excel a Google Sheets. Un script lligat al full exposa `doGet`/`doPost` en JSON. L'app hi fa crides HTTPS amb un token secret. | No cal OAuth al mòbil, ni Google Cloud Console. Escriure una fila és trivial. | La URL + token són "la clau": no s'han de publicar. Latència d'1–2 s per crida. |
| B. Google Sheets API v4 + OAuth | L'app fa login amb Google i crida l'API de Sheets. | API oficial, multiusuari. | OAuth a Cordova és complicat (Google bloqueja login dins WebView; `cordova-plugin-googleplus` està obsolet). Cal projecte a Cloud Console + SHA-1 del keystore. |
| C. Mantenir `.xlsx` + Drive API + SheetJS | Descarregar el fitxer, parsejar-lo amb SheetJS, modificar-lo i tornar-lo a pujar. | Segueix sent un `.xlsx` real. | Té tots els contres de B, i a més cal reescriure el fitxer sencer a cada canvi (amb risc de conflictes). |

**Recomanació: A.** És una app personal i és el camí amb menys peces mòbils. Si més endavant cal multiusuari, es pot migrar a B sense tocar les pantalles: només canvia `src/services/api.js`.

### 0.2 D'on surten les imatges

- **Recomanada: [free-exercise-db](https://github.com/yuhonas/free-exercise-db)** (domini públic, més de 800 exercicis amb 2 imatges cadascun).
  - JSON: `https://raw.githubusercontent.com/yuhonas/free-exercise-db/main/dist/exercises.json`
  - Imatge: `https://raw.githubusercontent.com/yuhonas/free-exercise-db/main/exercises/<id>/0.jpg` (i `1.jpg`)
  - Al full només cal guardar l'`id` (p. ex. `Barbell_Bench_Press_-_Medium_Grip`).
- Alternativa: l'API de [wger](https://wger.de/api/v2/) (imatges CC-BY-SA, cal citar-ne l'autoria).
- Sempre es pot posar una URL pròpia a la columna `imatge_url`, que té prioritat.
- Evitar enllaçar directament imatges de webs comercials de gimnàs (drets d'autor, i els enllaços es trenquen).

> Abans de començar, cal comprovar que les URL de free-exercise-db segueixen vigents.

### 0.3 Preferits per grup muscular i tipus de màquina

La pestanya `Exercicis` és la llista dels **teus preferits**: els exercicis i les màquines que té el teu gimnàs i que vols fer. Comença buida, i s'omple des de la pantalla **Catàleg**:
- filtres per **grup** (Pit, Esquena, Espatlles, Braços, Glutis, Cames, Abdominals) i per **tipus** (Màquina, Politja, Barra, Manuelles, Pes corporal...);
- ⭐ afegeix l'exercici a `Exercicis` (o el desactiva amb `actiu = FALSE`, perquè no se'n perdi l'historial);
- si una màquina no surt al catàleg, es pot crear manualment amb una foto pròpia (`imatge_url`).

L'equivalència entre els músculs de free-exercise-db i aquests grups és a [`src/data/groups.js`](../src/data/groups.js). Al camp `grup` es guarda l'`id` del grup (`pit`, `esquena`, `glutis`...). La columna `rutina` és opcional: serveix per si més endavant vols agrupar per dies.

### 0.4 Model de dades: un historial, no columnes que se sobreescriuen

En lloc de tenir les columnes `min_anterior | max_anterior | min_actual | max_actual` (que obliguen a moure valors a mà), es guarda **una fila per sessió**. Així:
- l'**actual** és el registre d'avui;
- l'**últim cop** és el registre més recent anterior a avui;
- i de regal tenim l'historial per fer-ne gràfics.

---

## 1. Full de càlcul (Google Sheets)

1. Importar la plantilla [`plantilla-TrainingApp.xlsx`](plantilla-TrainingApp.xlsx) al Google Sheet: *Fitxer > Importa > Penja > Substitueix el full de càlcul*. Comença en blanc (només les capçaleres, amb comentaris i validacions). Els exercicis s'aniran afegint des del full o des de l'app (vegeu 4.3).
2. Estructura de les dues pestanyes (les files són exemples, no són a la plantilla):

**`Exercicis`**

| id | nom | grup | rutina | series | reps | imatge_id | imatge_url | ordre | actiu |
|---|---|---|---|---|---|---|---|---|---|
| press-banca | Press banca | Pit | A | 4 | 8-10 | Barbell_Bench_Press_-_Medium_Grip | | 1 | TRUE |

**`Registres`**

| data | exercici_id | pes_min | pes_max | reps | notes | creat |
|---|---|---|---|---|---|---|
| 2026-12-02 | press-banca | 40 | 60 | 10 | | 2026-12-02T18:30:00Z |

3. Quan estigui tot configurat, tornar a posar l'accés al full en **Restringit**. L'Apps Script s'executa amb el teu compte, així que no cal que el full sigui públic.

## 2. Apps Script (backend)

El codi definitiu és a [`apps-script/Code.gs`](../apps-script/Code.gs), amb les instruccions d'instal·lació a la capçalera. Afegeix respecte d'aquest esbós: `action=ping` per provar la connexió i el format de les dates a `yyyy-MM-dd`, perquè Sheets converteix les dates en objectes Date i, si no, arribarien desplaçades per la zona horària. Esbós original, com a referència:

```js
const TOKEN = PropertiesService.getScriptProperties().getProperty('TOKEN')

function json (data) {
  return ContentService.createTextOutput(JSON.stringify(data))
    .setMimeType(ContentService.MimeType.JSON)
}

function rows (sheetName) {
  const values = SpreadsheetApp.getActive().getSheetByName(sheetName).getDataRange().getValues()
  const [header, ...data] = values
  return data.map(r => Object.fromEntries(header.map((h, i) => [h, r[i]])))
}

function doGet (e) {
  if (e.parameter.token !== TOKEN) return json({ error: 'unauthorized' })
  return json({
    exercicis: rows('Exercicis').filter(x => x.actiu !== false),
    registres: rows('Registres')
  })
}

function doPost (e) {
  const body = JSON.parse(e.postData.contents)
  if (body.token !== TOKEN) return json({ error: 'unauthorized' })
  const sheet = SpreadsheetApp.getActive().getSheetByName('Registres')
  const lock = LockService.getScriptLock(); lock.waitLock(10000)
  try {
    if (body.exercici) {
      // alta/edició d'un exercici des de l'app (upsert per id)
      const ex = SpreadsheetApp.getActive().getSheetByName('Exercicis')
      const header = ex.getRange(1, 1, 1, ex.getLastColumn()).getValues()[0]
      const ids = ex.getDataRange().getValues().map(r => r[0])
      const row = header.map(h => body.exercici[h] ?? '')
      const idx = ids.indexOf(body.exercici.id)
      if (idx > 0) ex.getRange(idx + 1, 1, 1, row.length).setValues([row])
      else ex.appendRow(row)
    }
    for (const r of body.registres || []) {
      // upsert per (data, exercici_id): si avui ja existeix, s'actualitza
      const data = sheet.getDataRange().getValues()
      const idx = data.findIndex(row => fmt(row[0]) === r.data && row[1] === r.exercici_id)
      const row = [r.data, r.exercici_id, r.pes_min, r.pes_max, r.reps || '', r.notes || '', new Date().toISOString()]
      if (idx > 0) sheet.getRange(idx + 1, 1, 1, row.length).setValues([row])
      else sheet.appendRow(row)
    }
  } finally { lock.releaseLock() }
  return json({ ok: true })
}

function fmt (d) {
  return d instanceof Date ? Utilities.formatDate(d, 'Europe/Madrid', 'yyyy-MM-dd') : String(d)
}
```

- *Configuració del projecte > Propietats de l'script*: `TOKEN = <cadena aleatòria llarga>`.
- *Desplega > Nou desplegament > Aplicació web*: **Executa com a: jo**, **Accés: qualsevol persona**.
- Guardar la URL `https://script.google.com/macros/s/.../exec`.
- Cada canvi a l'script requereix *Gestiona desplegaments > Edita > Nova versió* (si no, la URL continua servint la versió antiga).

## 3. Esquelet del projecte Quasar

Seguint l'estructura de `feines-proveidors-client`:

```
npm init quasar@latest   # Quasar CLI with Webpack, JS, ESLint, sense Pinia/Vuex
quasar mode add cordova  # id: com.<domini>.trainingapp
```

Fitxers a copiar/adaptar de l'app anterior:

| De `feines-proveidors-client` | Què fer-ne |
|---|---|
| `Docker/Dockerfile`, `Docker/docker-compose-*.yml` | Copiar; canviar el nom del projecte. |
| `scripts/build-app.sh`, `build-app-docker.sh` | Copiar; treure `CLIENT`/`clients/*/vars.sh` i deixar les variables `KEYSTORE`, `KEY_ID`, `STORE_PASSWORD` i `KEY_PASSWORD` en un `.env` (no versionat). |
| `src-cordova/config.tpl.xml` | Copiar; deixar només el plugin `cordova-plugin-advanced-http`. Treure `camera`, `file` i Sentry. Mantenir `minSdk 34` i `targetSdk 36`. |
| `quasar.config.cjs` | Mateixa base: `vueRouterMode: 'hash'`, `androidStatusBarPadding: false`, plugins `Dialog`, `Notify`, `LocalStorage`, `Loading`. Treure `moment`/`scrollto` i el `DefinePlugin` de multi-client. |
| `src/boot/config.js` + `src/config/` | Simplificar a un sol `src/config/index.js`. La URL i el token es configuren des de la pantalla *Configuració* i es guarden a `LocalStorage`, **no** dins del codi (així no queden dins de l'APK ni de git). |
| `src/store/index.js` (patró `reactive` + `localStore` + cua) | Reutilitzar el patró: `reactive` + persistència a `localStorage` + cua de pujada. |
| `doc/cordova.md` | Copiar com a referència del build Android. |

Dependències: `quasar`, `vue`, `vue-router`, `@quasar/extras`, `lodash-es`. Per a les dates, es pot fer servir `date` de Quasar en lloc de `moment`.

`.gitignore`: afegir `.env`, `*.keystore`, `*.p12` i `src-cordova/platforms`, `plugins` i `www`.

## 4. Codi de l'app

```
src/
  services/api.js        # fetch / cordova.plugin.http cap a l'Apps Script
  services/images.js     # resol imatge_url > free-exercise-db > placeholder
  store/index.js         # estat reactiu + cache + cua offline
  pages/
    ExercisesPage.vue    # llistat, filtre per rutina/grup
    ExercisePage.vue     # detall + entrada de pesos
    HistoryPage.vue      # (opcional) historial / gràfic
    SettingsPage.vue     # URL Apps Script, token, sincronitzar
  components/
    ExerciseCard.vue     # imatge + nom + "últim: 40–60 kg"
    WeightInput.vue      # q-input numèric amb botons ±2.5
  router/routes.js
```

### 4.1 `services/api.js`
- `fetchAll()` → `GET {url}?token=...` i retorna `{ exercicis, registres }`.
- `pushRegistres(list)` → `POST {url}` amb el cos `{ token, registres }`.
- Al navegador (`quasar dev`) cal enviar el POST amb `Content-Type: text/plain;charset=utf-8` per evitar el preflight CORS (Apps Script no el respon). A Cordova es fa servir `cordova.plugin.http`, com a l'app anterior, i no hi ha problemes de CORS.
- Apps Script respon amb una redirecció 302: cal que el client la segueixi (fetch ho fa per defecte; amb advanced-http, `setFollowRedirect(true)`).

### 4.2 `store/index.js`
```js
state = {
  exercicis: [],                 // de la pestanya Exercicis
  registres: [],                 // de la pestanya Registres + locals pendents
  queue: [],                     // registres pendents de pujar
  lastSync: null
}
lastRecord(exId)   // registre més recent amb data < avui
todayRecord(exId)  // registre amb data === avui (o null)
saveToday(exId, { pes_min, pes_max, reps, notes })  // upsert local + push a la cua + flush()
flush()            // si hi ha connexió, POST de la cua; si va bé, es buida
sync()             // flush() i després fetchAll(); es desa tot a localStorage
```
- **Offline first**: al gimnàs sovint no hi ha cobertura. L'app arrenca amb el que hi ha a `localStorage`, desa en local a l'instant i puja quan hi ha xarxa (escoltant l'esdeveniment `online` i en obrir l'app).
- Com que la clau és `(data, exercici_id)`, l'upsert del backend fa que reintentar un enviament no dupliqui files.

### 4.3 Pantalles
- **Llistat**: `q-tabs` per rutina (A/B/C…) i `q-list` de `ExerciseCard` amb miniatura (`q-img` amb `loading="lazy"` i `fallback`). Un check ✓ indica que avui ja s'ha registrat. Pull-to-refresh (`q-pull-to-refresh`) crida `sync()`.
- **Detall**: imatge gran (carrusel `0.jpg`/`1.jpg`), sèries×reps, un bloc **Últim cop** (data, min–max) i un bloc **Avui** amb dos `WeightInput` (min/max), reps i notes, més el botó *Desar*. Es mostra la diferència respecte a l'últim cop (▲ +2.5 kg).
- **Nou exercici / editar** (botó `+` al llistat): un cercador sobre `exercises.json` de free-exercise-db (filtrable per nom i múscul, amb miniatures). En triar-ne un, s'omplen `nom`, `grup` i `imatge_id`. Tu hi afegeixes rutina, sèries, reps i ordre, i es desa amb `POST { token, exercici }`. Convé tenir el JSON (~1 MB) a la cache de `localStorage` o empaquetat dins de l'app.
- **Configuració**: URL i token, botó *Provar connexió*, estat de la cua (pendents) i data de l'última sincronització.

### 4.4 Imatges offline (opcional, fase 2)
Les imatges es carreguen de GitHub; sense xarxa no es veuran. Opcions:
- deixar que la cache HTTP del WebView ho resolgui (suficient per començar);
- o, més endavant, precarregar-les amb `cordova-plugin-file` (ja s'ha fet servir a `photoUtil.js`).

## 5. Build Android

Igual que a l'app anterior:
```
docker compose -f Docker/docker-compose-build.yml up        # build web
DEBUG=1 bash scripts/build-app.sh                           # APK debug
adb install dist/cordova/android/apk/debug/app-debug.apk
```
Per a la release cal un keystore propi (`keytool -genkey ...`), i després `jarsigner`/`zipalign`/`apksigner` com a `build-app.sh`. Si és només per a ús personal, l'APK de debug ja és suficient.

## 6. Ordre de feina proposat

1. [x] Importar la plantilla al Google Sheet (pestanyes `Exercicis` i `Registres`).
2. [x] Apps Script + desplegament (`apps-script/Code.gs`), provat amb `curl`.
3. [x] Esquelet de Quasar + mode Cordova + Docker/scripts copiats (lint i `quasar build` OK; l'APK encara no s'ha provat).
4. [x] `api.js` + `store` amb cache local i cua offline; pantalla de Configuració.
5. [x] Pantalla de Llistat amb imatges, agrupada per grup muscular.
6. [x] Pantalla de Detall amb últim cop, avui, historial i edició de l'exercici.
   - [x] Catàleg amb ⭐ (filtres per grup i tipus) i exercicis personalitzats. El catàleg va dins de l'app (`src/data/exercises.json`, regenerable amb `scripts/update-catalog.py`).
7. [x] Cua offline + sincronització automàtica (en arrencar, en recuperar la connexió i en tornar a l'app).
8. [ ] Build de l'APK de debug i prova al mòbil.
9. [ ] (Opcional) Historial amb gràfic, imatges offline i APK de release signat.

## 7. Seguretat
- La URL i el token **no** s'han de pujar a git ni posar al codi: només a la Configuració de l'app.
- Si el token es filtra, n'hi ha prou amb canviar-lo a les *Propietats de l'script*.
- El keystore i les contrasenyes van a `.env` i `*.keystore`, tots dos inclosos a `.gitignore`.
