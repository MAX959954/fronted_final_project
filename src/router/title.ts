import { getCurrentInstance, onBeforeUnmount, ref, watchEffect } from 'vue'
import { useRoute, type Router } from 'vue-router'
import { t } from '@/i18n'

// A page can name the tab itself (a product, a catalogue section); otherwise the route's meta.title is used.
// The override is tied to the path it was set for, so a page that is still fading out cannot leave its
// title on the next one.
const override = ref<{ path: string; title: string } | null>(null)

/** Sets the tab title from inside a page, e.g. usePageTitle(() => product.value?.name). */
export function usePageTitle(title: () => string | undefined): void {
  const route = useRoute()
  const stop = watchEffect(() => {
    const value = title()
    override.value = value ? { path: route.path, title: value } : null
  })
  if (getCurrentInstance()) onBeforeUnmount(stop)
}

/** Keeps document.title in step with the route, the page override and the language. */
export function syncDocumentTitle(router: Router): void {
  watchEffect(() => {
    const route = router.currentRoute.value
    const own = override.value?.path === route.path ? override.value.title : undefined
    const page = own ?? (route.meta.title ? t(route.meta.title) : undefined)
    document.title = page ? `${page} · Backline` : t('meta.title')
  })
}
