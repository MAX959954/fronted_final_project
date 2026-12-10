import { nextTick, ref } from 'vue'
import type { RouteLocationNormalized, Router } from 'vue-router'

// The photo on a product card grows into the product page (and shrinks back), using the browser's
// View Transitions API. Where the API is missing, or the visitor prefers less motion, the usual
// page fade runs instead.

/** True while a morph is running; App.vue switches its own page fade off so the two don't fight. */
export const morphing = ref(false)

const NAME = 'product-photo'

const card = (id: string) => document.querySelector<HTMLElement>(`[data-morph="${CSS.escape(id)}"]`)
const stage = (id: string) => document.querySelector<HTMLElement>(`[data-morph-stage="${CSS.escape(id)}"]`)

const productId = (route: RouteLocationNormalized) => (route.name === 'Product' ? String(route.params.id) : '')

function onScreen(el: HTMLElement | null): HTMLElement | null {
  if (!el) return null
  const box = el.getBoundingClientRect()
  return box.bottom > 0 && box.top < window.innerHeight ? el : null
}

export function installMorph(router: Router): void {
  let arrived: (() => void) | null = null
  router.afterEach(() => arrived?.())

  router.beforeResolve((to, from) => {
    if (!from.matched.length || to.path === from.path) return
    if (typeof document.startViewTransition !== 'function') return
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return

    const opening = productId(to)
    const closing = productId(from)
    // Opening a product starts from its card; leaving one starts from the big photo.
    const source = opening ? onScreen(card(opening)) : closing ? onScreen(stage(closing)) : null
    if (!source) return

    return new Promise<void>((proceed) => {
      morphing.value = true
      source.style.viewTransitionName = NAME
      let target: HTMLElement | null = null

      const transition = document.startViewTransition(async () => {
        const done = new Promise<void>((resolve) => (arrived = resolve))
        proceed()
        await done
        arrived = null
        // Let Vue render the new page and the router restore the scroll position.
        await nextTick()
        await new Promise((resolve) => setTimeout(resolve, 0))
        source.style.viewTransitionName = ''
        target = opening ? stage(opening) : card(closing)
        if (target) {
          target.style.animation = 'none'
          target.style.viewTransitionName = NAME
        }
      })

      const cleanUp = () => {
        source.style.viewTransitionName = ''
        if (target) target.style.viewTransitionName = ''
        morphing.value = false
      }
      transition.finished.then(cleanUp, cleanUp)
    })
  })
}
