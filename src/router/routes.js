const routes = [
  {
    path: '/',
    component: () => import('layouts/MainLayout.vue'),
    children: [
      // Els meus exercicis (preferits), agrupats per grup muscular
      { path: '', name: 'exercises', component: () => import('pages/ExercisesPage.vue') },
      // Detall: imatge, últim cop i pesos d'avui
      { path: 'exercici/:id', name: 'exercise', component: () => import('pages/ExercisePage.vue') },
      // Catàleg de free-exercise-db per triar preferits
      { path: 'cataleg', name: 'catalog', component: () => import('pages/CatalogPage.vue') },
      { path: 'configuracio', name: 'settings', component: () => import('pages/SettingsPage.vue') }
    ]
  },
  {
    path: '/:catchAll(.*)*',
    component: () => import('pages/ErrorNotFound.vue')
  }
]

export default routes
