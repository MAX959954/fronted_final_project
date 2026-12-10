<script setup>
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { useI18n } from '@/i18n'
import { playPad, playString } from '@/composables/useSoundcheck'
import { searchOpen } from '@/composables/useSearchPalette'

const { t } = useI18n()

const PADS = [
  { id: 'kick', key: 'A' },
  { id: 'snare', key: 'S' },
  { id: 'hat', key: 'D' },
  { id: 'cymbal', key: 'F' },
]
// Standard tuning, low to high.
const STRINGS = [
  { note: 'E2', freq: 82.41 },
  { note: 'A2', freq: 110 },
  { note: 'D3', freq: 146.83 },
  { note: 'G3', freq: 196 },
  { note: 'B3', freq: 246.94 },
  { note: 'E4', freq: 329.63 },
]

const root = ref(null)
const padEls = ref([])
const stringEls = ref([])
const calm = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

function hitPad(i) {
  playPad(PADS[i].id)
  if (calm) return
  padEls.value[i]?.animate?.(
    [{ transform: 'scale(0.94)', background: 'var(--accent)', color: 'var(--accent-ink)' }, { transform: 'scale(1)' }],
    { duration: 320, easing: 'ease-out' },
  )
}

function pluckString(i) {
  playString(STRINGS[i].freq)
  if (calm) return
  const wire = stringEls.value[i]?.querySelector('.wire')
  wire?.animate?.(
    [0, -7, 6, -5, 4, -3, 2, -1, 0].map((x) => ({
      transform: `translateX(${x}px)`,
      background: 'var(--accent)',
    })),
    { duration: 700 },
  )
}

// Dragging across the strings strums them. elementFromPoint also works for touch,
// where pointerenter never fires on the neighbouring strings.
let strumming = -1
function strumStart(i, e) {
  if (e.button !== 0) return
  strumming = i
  pluckString(i)
}
function strumMove(e) {
  if (strumming < 0) return
  const el = document.elementFromPoint(e.clientX, e.clientY)?.closest('[data-string]')
  if (!el) return
  const i = Number(el.dataset.string)
  if (i !== strumming) {
    strumming = i
    pluckString(i)
  }
}
const strumEnd = () => (strumming = -1)

// The keyboard plays only while this section is on screen, and never while someone is typing.
let visible = false
let observer = null
function onKey(e) {
  if (!visible || searchOpen.value || e.repeat || e.ctrlKey || e.metaKey || e.altKey) return
  if (e.target instanceof Element && e.target.closest('input, textarea, select')) return
  const pad = PADS.findIndex((p) => e.code === `Key${p.key}`)
  if (pad >= 0) return hitPad(pad)
  const n = /^Digit([1-6])$/.exec(e.code)
  if (n) pluckString(Number(n[1]) - 1)
}

onMounted(() => {
  if (window.IntersectionObserver) {
    observer = new IntersectionObserver(([entry]) => (visible = entry.isIntersecting), { threshold: 0.35 })
    observer.observe(root.value)
  }
  document.addEventListener('keydown', onKey)
  window.addEventListener('pointerup', strumEnd)
  window.addEventListener('pointercancel', strumEnd)
})
onBeforeUnmount(() => {
  observer?.disconnect()
  document.removeEventListener('keydown', onKey)
  window.removeEventListener('pointerup', strumEnd)
  window.removeEventListener('pointercancel', strumEnd)
})
</script>

<template>
  <section ref="root" v-reveal class="jam wrap" aria-labelledby="jam-h">
    <h2 id="jam-h" data-r>{{ t('jam.heading') }}</h2>
    <p class="muted hint" data-r>{{ t('jam.hint') }}</p>

    <div class="rig" data-r>
      <div class="pads" role="group" :aria-label="t('jam.drums')">
        <!-- pointerdown for an instant hit; click with detail 0 is Enter or Space -->
        <button
          v-for="(p, i) in PADS"
          :key="p.id"
          ref="padEls"
          type="button"
          class="pad"
          @pointerdown="$event.button === 0 && hitPad(i)"
          @click="$event.detail === 0 && hitPad(i)"
        >
          <span>{{ t(`jam.${p.id}`) }}</span>
          <kbd aria-hidden="true">{{ p.key }}</kbd>
        </button>
      </div>

      <div class="strings" role="group" :aria-label="t('jam.strings')" @pointermove="strumMove">
        <button
          v-for="(s, i) in STRINGS"
          :key="s.note"
          ref="stringEls"
          type="button"
          class="string"
          :data-string="i"
          :aria-label="t('jam.string', { n: 6 - i, note: s.note })"
          @pointerdown="strumStart(i, $event)"
          @click="$event.detail === 0 && pluckString(i)"
        >
          <span class="wire" :style="{ width: `${6 - i}px` }" aria-hidden="true" />
          <span class="note" aria-hidden="true">{{ s.note }}</span>
        </button>
      </div>
    </div>
  </section>
</template>

<style scoped>
.jam {
  margin-top: var(--section-gap);
}

h2 {
  font-size: var(--step-head);
}

.hint {
  max-width: 48ch;
  margin: 16px 0 32px;
}

.rig {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: var(--gutter);
}

.pads {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 8px;
}

.pad {
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  align-items: flex-start;
  min-height: 140px;
  padding: 16px;
  background: var(--surface-2);
  font-weight: 500;
  font-size: var(--step-lead);
  text-align: left;
  touch-action: manipulation;
  user-select: none;
  transition: background-color var(--dur-fast) ease;
}

.pad:hover {
  background: #2d2923;
}

kbd {
  font: inherit;
  font-size: var(--step-small);
  color: var(--muted);
}

.strings {
  display: grid;
  grid-template-columns: repeat(6, minmax(0, 1fr));
  min-height: 288px;
  background: var(--surface);
  /* vertical swipes still scroll the page; horizontal ones strum */
  touch-action: pan-y;
  user-select: none;
}

.string {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10px;
  padding: 16px 0;
}

.wire {
  flex: 1;
  background: #8d8478;
}

.note {
  font-size: var(--step-small);
  color: var(--muted);
}

.string:hover .wire {
  background: var(--ink);
}

@media (max-width: 760px) {
  .rig {
    grid-template-columns: 1fr;
  }

  .pad {
    min-height: 104px;
  }
}
</style>
