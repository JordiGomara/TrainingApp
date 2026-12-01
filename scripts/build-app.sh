#!/bin/bash
# S'executa dins del contenidor Android (vegeu build-app-docker.sh)
echo "*** BUILD START ***"
set -e

ANDROID_APP_ID=${ANDROID_APP_ID:-com.jordigomara.trainingapp}

VERSION=$(grep '"version"' package.json | cut -d '"' -f 4 | head -n 1)
MAJOR=$(echo $VERSION | cut -d. -f1)
MINOR=$(echo $VERSION | cut -d. -f2)
PATCH=$(echo $VERSION | cut -d. -f3)
VERSION_CODE=$(expr $MAJOR '*' 100000 '+' $MINOR '*' 1000 '+' $PATCH '+' 1)
echo "Version $VERSION ($VERSION_CODE) - $ANDROID_APP_ID"

sed 's/\$_VERSION/'"$VERSION"'/g; s/\$VERSION_CODE/'"$VERSION_CODE"'/g; s/\$ANDROID_APP_ID/'"$ANDROID_APP_ID"'/g' \
  src-cordova/config.tpl.xml > src-cordova/config.xml

if [ ! -d "./node_modules/.bin" ]; then
  npm ci
fi

cd src-cordova
# Cordova només reconeix el projecte si existeix www/ (quasar build el sobreescriu)
mkdir -p www
[ -f www/index.html ] || echo '<!DOCTYPE html><html><body></body></html>' > www/index.html

if [ ! -d "./platforms/android/" ]; then
  cordova platform add android
fi
cd ..

OUTPUT_DIR=/app/dist/cordova/android/apk

if [[ -z "$DEBUG" ]]; then
  if [ -n "$KEYSTORE" ] && [ "${KEYSTORE#/}" = "$KEYSTORE" ]; then
    KEYSTORE="$(pwd)/$KEYSTORE"
  fi
  APK_UNSIGNED=$OUTPUT_DIR/release/app-release-unsigned.apk
  APK_ALIGNED=$OUTPUT_DIR/release/trainingapp-${VERSION}-aligned.apk
  APK_SIGNED=$OUTPUT_DIR/release/trainingapp-${VERSION}.apk

  echo "*** RELEASE build"
  quasar build -m cordova -T android --release -- -- --packageType=apk
  echo "*** ZIPALIGN"
  zipalign -p -f -v 4 $APK_UNSIGNED $APK_ALIGNED
  echo "*** SIGN"
  apksigner sign --ks $KEYSTORE --ks-key-alias $KEY_ID \
    --ks-pass pass:$STORE_PASSWORD --key-pass pass:$KEY_PASSWORD \
    --out $APK_SIGNED $APK_ALIGNED
  apksigner verify $APK_SIGNED
  echo "adb install $APK_SIGNED"
else
  echo "*** DEBUG build"
  quasar build -m cordova -T android --debug
  echo "adb install dist/cordova/android/apk/debug/app-debug.apk"
fi
