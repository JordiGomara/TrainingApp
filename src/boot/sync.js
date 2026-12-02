// Sincronització automàtica: en arrencar, en recuperar la connexió i en tornar a l'app
import { defineBoot } from '#q-app/wrappers'
import store from 'src/store'

export default defineBoot(() => {
  store.sync()

  window.addEventListener('online', () => store.sync())

  // Cordova: l'app torna del segon pla
  document.addEventListener('resume', () => store.sync(), false)
})
