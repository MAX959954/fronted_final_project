<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useI18n } from '@/i18n'
import { useCatalogStore } from '@/stores/catalog'
import { searchOpen } from '@/composables/useSearchPalette'

const { t, price } = useI18n()
const catalog = useCatalogStore()
const router = useRouter()
const route = useRoute()

const dialog = ref(null)
const input = ref(null)
const query = ref('')
const index = ref(0)

const results = computed(() => {
  const needle = query.value.trim().toLowerCase()
  const list = needle
    ? catalog.products.filter((p) =>
        [p.name, t(`cats.${p.sub}`), catalog.describe(p)].join(' ').toLowerCase().includes(needle),
      )
    : catalog.products
  return list.slice(0, 6)
})
watch(query, () => (index.value = 0))

watch(searchOpen, async (open) => {
  if (!open) return dialog.value?.close()
  query.value = ''
  index.value = 0
  await nextTick()
  // A native modal dialog traps focus, closes on Escape and gives focus back afterwards.
  dialog.value.showModal()
  input.value.focus()
})

watch(
  () => route.fullPath,
  () => (searchOpen.value = false),
)

function go(product) {
  if (!product) return
  searchOpen.value = false
  router.push(`/product/${product.id}`)
}

function move(step) {
  const n = results.value.length
  if (n) index.value = (index.value + step + n) % n
}

// e.code is the physical key, so the shortcut also works on a Russian or other non-Latin layout.
function onKey(e) {
  if ((e.ctrlKey || e.metaKey) && e.code === 'KeyK') {
    e.preventDefault()
    searchOpen.value = !searchOpen.value
  }
}

onMounted(() => document.addEventListener('keydown', onKey))
onBeforeUnmount(() => document.removeEventListener('keydown', onKey))
</script>

<template>
  <dialog
    ref="dialog"
    class="palette"
    :aria-label="t('search.open')"
    @close="searchOpen = false"
    @click.self="searchOpen = false"
  >
    <!-- only while open, so product names aren't in the page twice -->
    <div v-if="searchOpen" class="panel">
      <input
        ref="input"
        v-model="query"
        type="search"
        class="box"
        role="combobox"
        aria-expanded="true"
        aria-controls="palette-results"
        :aria-activedescendant="results[index] ? `hit-${results[index].id}` : undefined"
        :aria-label="t('search.placeholder')"
        :placeholder="t('search.placeholder')"
        autocomplete="off"
        @keydown.down.prevent="move(1)"
        @keydown.up.prevent="move(-1)"
        @keydown.enter.prevent="go(results[index])"
      />

      <ul v-show="results.length" id="palette-results" role="listbox">
        <li
          v-for="(p, i) in results"
          :id="`hit-${p.id}`"
          :key="p.id"
          role="option"
          :aria-selected="i === index"
          @pointermove="index = i"
          @click="go(p)"
        >
          <img :src="p.image.src" :srcset="p.image.srcset" sizes="48px" alt="" width="48" height="60" />
          <span class="hit-name">
            {{ p.name }}
            <span class="muted">{{ t(`cats.${p.sub}`) }}</span>
          </span>
          <span class="hit-price">{{ price(p.price) }}</span>
        </li>
      </ul>
      <p v-if="!results.length" class="none muted" role="status">{{ t('search.empty') }}</p>

      <p class="hint muted">{{ t('search.hint') }}</p>
    </div>
  </dialog>
</template>

<style scoped>
.palette {
  width: min(640px, calc(100vw - 24px));
  max-width: none;
  max-height: calc(100svh - 24px);
  margin: 10svh auto auto;
  padding: 0;
  border: 1px solid #3a352f;
  background: rgb(23 21 19 / 0.82);
  -webkit-backdrop-filter: blur(24px) saturate(1.4);
  backdrop-filter: blur(24px) saturate(1.4);
  color: var(--ink);
}

.palette[open] {
  animation: palette-in var(--dur) var(--ease-out);
}

.palette::backdrop {
  background: rgb(0 0 0 / 0.6);
}

@keyframes palette-in {
  from {
    opacity: 0;
    transform: translateY(-12px) scale(0.98);
  }
}

.panel {
  display: grid;
}

.box {
  width: 100%;
  min-height: 64px;
  padding: 0 20px;
  background: transparent;
  border: 0;
  border-bottom: 1px solid #3a352f;
  font-size: var(--step-lead);
  outline: none;
}

.box:focus-visible {
  border-bottom-color: var(--accent);
}

ul {
  padding: 6px;
}

li {
  display: grid;
  grid-template-columns: 48px minmax(0, 1fr) auto;
  align-items: center;
  gap: 14px;
  padding: 8px;
  cursor: pointer;
}

li[aria-selected='true'] {
  background: var(--accent);
  color: var(--accent-ink);
}

li[aria-selected='true'] .muted {
  color: var(--accent-ink);
}

li img {
  width: 48px;
  height: 60px;
  object-fit: cover;
}

.hit-name {
  display: grid;
  line-height: 1.3;
  font-weight: 500;
}

.hit-name .muted {
  font-size: var(--step-small);
  font-weight: 400;
}

.hit-price {
  font-variant-numeric: tabular-nums;
}

.none {
  padding: 24px 20px;
}

.hint {
  padding: 10px 20px 14px;
  font-size: var(--step-small);
}
</style>
