import { createRouter, createWebHistory, type RouteRecordRaw } from 'vue-router'
import HomePage from '@/pages/HomePage.vue'
import { afterPageLeave, pageWillLeave } from './transition'
import { syncDocumentTitle } from './title'
import { installMorph } from './morph'

declare module 'vue-router' {
  interface RouteMeta {
    /** i18n key for the tab title; pages with their own title (product, catalogue section) override it. */
    title?: string
  }
}

const routes: RouteRecordRaw[] = [
  { path: '/', name: 'Home', component: HomePage },
  {
    path: '/catalog',
    name: 'Catalog',
    component: () => import('@/pages/CatalogPage.vue'),
    meta: { title: 'catalog.title' },
  },
  { path: '/product/:id', name: 'Product', component: () => import('@/pages/ProductPage.vue') },
  { path: '/cart', name: 'Cart', component: () => import('@/pages/CartPage.vue'), meta: { title: 'cart.title' } },
  {
    path: '/checkout',
    name: 'Checkout',
    component: () => import('@/pages/CheckoutPage.vue'),
    meta: { title: 'checkout.title' },
  },
  {
    path: '/order/:id',
    name: 'Order',
    component: () => import('@/pages/OrderPage.vue'),
    meta: { title: 'order.title' },
  },
  {
    path: '/favorites',
    name: 'Favorites',
    component: () => import('@/pages/FavoritesPage.vue'),
    meta: { title: 'fav.title' },
  },
  {
    path: '/credits',
    name: 'Credits',
    component: () => import('@/pages/CreditsPage.vue'),
    meta: { title: 'footer.credits' },
  },
  {
    path: '/:pathMatch(.*)*',
    name: 'NotFound',
    component: () => import('@/pages/NotFoundPage.vue'),
    meta: { title: 'notFound.title' },
  },
]

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes,
  async scrollBehavior(to, from, saved) {
    if (saved) return saved
    // Footer links point at home-page sections: scroll once the new page is actually there.
    if (to.hash) {
      await afterPageLeave()
      return { el: to.hash, top: 88, behavior: 'smooth' }
    }
    // Filtering the catalogue only changes the query: keep the reader where they are.
    if (to.name === 'Catalog' && from.name === 'Catalog') return false
    return { top: 0 }
  },
})

// App.vue keys the page on route.path, so a new path means the old page will transition out.
// (The very first navigation has nothing to leave.)
router.beforeResolve((to, from) => {
  if (from.matched.length && to.path !== from.path) pageWillLeave()
})

syncDocumentTitle(router)
installMorph(router)

export default router
