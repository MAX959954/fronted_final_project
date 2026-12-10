import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { defineComponent, h } from 'vue'
import { mount } from '@vue/test-utils'
import { useDebounced } from '@/composables/useDebounced'

// useDebounced hooks into the component lifecycle, so it is exercised inside a tiny component.
function setup(fn, wait) {
  let api
  const wrapper = mount(
    defineComponent({
      setup() {
        api = useDebounced(fn, wait)
        return () => h('div')
      },
    }),
  )
  return { api, wrapper }
}

describe('useDebounced', () => {
  beforeEach(() => vi.useFakeTimers())
  afterEach(() => vi.useRealTimers())

  it('runs once, with the last arguments, after the calls stop', () => {
    const fn = vi.fn()
    const { api } = setup(fn, 250)

    api('s')
    vi.advanceTimersByTime(100)
    api('su')
    vi.advanceTimersByTime(100)
    api('surf')
    expect(fn).not.toHaveBeenCalled()
    expect(api.pending()).toBe(true)

    vi.advanceTimersByTime(250)
    expect(fn).toHaveBeenCalledOnce()
    expect(fn).toHaveBeenCalledWith('surf')
    expect(api.pending()).toBe(false)
  })

  it('can be cancelled', () => {
    const fn = vi.fn()
    const { api } = setup(fn, 250)
    api('x')
    api.cancel()
    vi.advanceTimersByTime(1000)
    expect(fn).not.toHaveBeenCalled()
    expect(api.pending()).toBe(false)
  })

  it('drops a pending call when the component unmounts', () => {
    const fn = vi.fn()
    const { api, wrapper } = setup(fn, 250)
    api('x')
    wrapper.unmount()
    vi.advanceTimersByTime(1000)
    expect(fn).not.toHaveBeenCalled()
  })
})
