import { nextTick } from 'vue'

// Pages swap with <Transition mode="out-in">: the old page fades out before the new one is inserted.
// scrollBehavior waits for that instead of guessing the animation length, so an anchor such as
// /#faq-h is looked up on the new page, not the one that is leaving.

let leaving = false
let waiters: (() => void)[] = []

/** Called by the router when a navigation will replace the page component. */
export function pageWillLeave(): void {
  leaving = true
}

/** Called from App.vue's @after-leave; the new page is in the DOM on the next tick. */
export function pageLeft(): void {
  leaving = false
  const done = waiters
  waiters = []
  nextTick(() => done.forEach((resolve) => resolve()))
}

/** Resolves once the old page has left, or straight away when nothing is leaving. */
export function afterPageLeave(limit = 1000): Promise<void> {
  if (!leaving) return Promise.resolve()
  return new Promise((resolve) => {
    // Safety net: never hold the scroll forever if the transition is interrupted.
    const timer = setTimeout(finish, limit)
    function finish() {
      clearTimeout(timer)
      waiters = waiters.filter((w) => w !== finish)
      resolve()
    }
    waiters.push(finish)
  })
}
