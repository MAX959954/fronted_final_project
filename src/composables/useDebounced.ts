import { onBeforeUnmount } from 'vue'

/**
 * Wraps `fn` so it runs only after `wait` ms without another call. Pending calls are dropped when the
 * component unmounts, so a late timer can never act on a page that is already gone.
 */
export function useDebounced<A extends unknown[]>(fn: (...args: A) => void, wait = 250) {
  let timer: ReturnType<typeof setTimeout> | undefined

  const cancel = () => {
    clearTimeout(timer)
    timer = undefined
  }

  const debounced = (...args: A) => {
    cancel()
    timer = setTimeout(() => {
      timer = undefined
      fn(...args)
    }, wait)
  }

  onBeforeUnmount(cancel)
  return Object.assign(debounced, { cancel, pending: () => timer !== undefined })
}
