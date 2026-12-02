// Configuració de Quasar (app-webpack v4)
// https://quasar.dev/quasar-cli-webpack/quasar-config-file
const ESLintPlugin = require('eslint-webpack-plugin')
const { configure } = require('quasar/wrappers')
const pkg = require('./package.json')

module.exports = configure(function (/* ctx */) {
  return {
    boot: ['i18n', 'sync'],

    css: ['app.scss'],

    extras: ['roboto-font', 'material-icons'],

    build: {
      vueRouterMode: 'hash', // Cordova necessita 'hash'

      env: {
        APP_VERSION: pkg.version,
        APP_BUILD: new Date().toISOString()
      },

      chainWebpack (chain) {
        chain.plugin('eslint-webpack-plugin')
          .use(ESLintPlugin, [{ extensions: ['js', 'vue'] }])
      }
    },

    devServer: {
      port: 9000,
      open: false
    },

    framework: {
      iconSet: 'material-icons',
      lang: 'en-US',
      config: {
        cordova: {
          // Quasar 2 afegeix el padding de la status bar a Android si no es desactiva
          androidStatusBarPadding: false
        }
      },
      importStrategy: 'auto',
      plugins: ['Dialog', 'Notify', 'LocalStorage', 'Loading']
    },

    animations: [],

    cordova: {}
  }
})
