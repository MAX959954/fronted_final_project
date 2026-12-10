import { createApp } from 'vue'
import { createPinia } from 'pinia'
import App from './App.vue'
import router from './router'
import reveal from './directives/reveal'
import { i18nReady } from './i18n'

// Inter Tight is served from this site (no request to Google); unicode-range keeps
// each visitor to the alphabets they actually need.
import '@fontsource/inter-tight/400.css'
import '@fontsource/inter-tight/500.css'
import '@fontsource/inter-tight/600.css'
import '@/styles/global.css'

const app = createApp(App)

app.use(createPinia())
app.use(router)
app.directive('reveal', reveal)

// Mount once the visitor's language is in, so the first paint is already translated.
i18nReady.then(() => app.mount('#app'))
