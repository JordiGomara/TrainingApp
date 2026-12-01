# TrainingApp
Aplicació d'entrenament que guarda dades al núvol per controlar l'entrenament.

Quasar 2 + Vue 3 + Cordova (Android). Les dades són en un Google Sheet, i l'app hi accedeix a través d'un Apps Script. Vegeu [doc/GUIA.md](doc/GUIA.md).

## Desenvolupament

Cal Docker (no cal tenir Node instal·lat):

```bash
bash scripts/run.sh          # http://localhost:9000
bash scripts/setup.sh        # reconstrueix l'entorn des de zero
```

## APK Android

```bash
DEBUG=1 bash scripts/build-app-docker.sh   # APK de debug
bash scripts/build-app-docker.sh           # release signada (cal .env, vegeu .env.example)
adb install dist/cordova/android/apk/debug/app-debug.apk
```

La primera vegada es construeix la imatge amb JDK + Android SDK (`Docker/Dockerfile.android`), que tarda una estona.
