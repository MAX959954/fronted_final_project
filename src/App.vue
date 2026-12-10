<script setup>
import SiteHeader from '@/components/SiteHeader.vue'
import SiteFooter from '@/components/SiteFooter.vue'
import ToastStack from '@/components/ToastStack.vue'
import CommandSearch from '@/components/CommandSearch.vue'
import { useCatalogStore } from '@/stores/catalog'
import { pageLeft } from '@/router/transition'
import { morphing } from '@/router/morph'

useCatalogStore().load()
</script>

<template>
  <SiteHeader />

  <main id="main">
    <RouterView v-slot="{ Component, route }">
      <!-- During a photo morph the pages swap at once and the browser animates between them. -->
      <Transition name="page" :css="!morphing" :mode="morphing ? 'default' : 'out-in'" @after-leave="pageLeft">
        <component :is="Component" :key="route.path" />
      </Transition>
    </RouterView>
  </main>

  <SiteFooter />
  <ToastStack />
  <CommandSearch />
</template>
