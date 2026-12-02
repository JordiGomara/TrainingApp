// Idioma: aplica el pack de Quasar de l'idioma desat i exposa $t a les plantilles
import { defineBoot } from '#q-app/wrappers'
import { i18n, setLocale, t, tMap } from 'src/i18n'

export default defineBoot(({ app }) => {
  setLocale(i18n.locale)
  app.config.globalProperties.$t = t
  app.config.globalProperties.$tMap = tMap
})
