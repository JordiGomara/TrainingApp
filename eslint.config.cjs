const js = require('@eslint/js')
const globals = require('globals')
const pluginVue = require('eslint-plugin-vue')
const vueParser = require('vue-eslint-parser')
const babelParser = require('@babel/eslint-parser')
const eslintConfigPrettier = require('eslint-config-prettier')

module.exports = [
  {
    ignores: [
      'node_modules/**',
      'dist/**',
      '.quasar/**',
      'src-cordova/**',
      'babel.config.js'
    ]
  },

  {
    files: ['*.cjs'],
    languageOptions: {
      sourceType: 'commonjs',
      globals: { ...globals.node }
    }
  },

  js.configs.recommended,
  ...pluginVue.configs['flat/essential'],
  eslintConfigPrettier,

  {
    files: ['src/**/*.{js,mjs,cjs,vue}'],
    languageOptions: {
      parser: vueParser,
      parserOptions: {
        parser: babelParser,
        requireConfigFile: false,
        ecmaVersion: 2022,
        sourceType: 'module'
      },
      globals: {
        ...globals.browser,
        cordova: 'readonly',
        process: 'readonly'
      }
    },
    rules: {
      'prefer-promise-reject-errors': 'off',
      'no-debugger': process.env.NODE_ENV === 'production' ? 'error' : 'off',
      'vue/multi-word-component-names': 'off'
    }
  }
]
