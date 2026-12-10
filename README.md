# Backline — a music instrument shop

A single-page shop for guitars, drums, cymbals and the accessories that go with them, built with Vue 3.
Dark "stage at night" design, scroll-driven animation, six languages and a working cart-to-order flow.

**Live demo:** https://max959954.github.io/fronted_final_project/

![Home page: the shop name stays pinned while instruments change underneath](.github/screenshots/home.png)

| Catalogue with filters                        | Product page                                     | Phone                                           |
| --------------------------------------------- | ------------------------------------------------ | ----------------------------------------------- |
| ![Catalogue](.github/screenshots/catalog.png) | ![Product page](.github/screenshots/product.png) | ![Phone layout](.github/screenshots/mobile.jpg) |

## Features

- **Catalogue** of 23 products across guitars, drums and accessories: department and sub-category filters, search, sorting and a price slider. Every filter lives in the URL, so a filtered view can be shared or bookmarked.
- **Product page** with specifications, quantity, favourites, related items and a **Soundcheck** button that synthesises the instrument in the browser with the Web Audio API (Karplus–Strong strings for guitars, a drum pattern for kits, filtered noise for cymbals). No audio files are downloaded.
- **Cart and checkout**: quantity controls, free-delivery progress bar (free from €300, otherwise €15), form validation with accessible error messages, and an order confirmation page.
- **Data over HTTP**: the catalogue and descriptions are fetched from an API layer, with skeletons while loading and an error screen with retry when the request fails.
- **Persistence**: cart, favourites, past orders and the chosen language survive a reload (localStorage, with a safe fallback when storage is blocked). Cart and favourites stay in step across open tabs.
- **Six languages**: Russian, English, German, French, Chinese and Japanese, including product descriptions. Prices and dates are formatted per locale with `Intl`.
- **Motion**: pinned hero, staggered section reveals, page transitions, animated cart badge and toasts. Everything respects `prefers-reduced-motion`.
- **Responsive and accessible**: phone layout of its own, keyboard-operable controls, visible focus, `aria-*` on icon buttons, menus and live regions.

## Tech stack

|           |                                                                           |
| --------- | ------------------------------------------------------------------------- |
| Framework | Vue 3 (Composition API, `<script setup>`)                                 |
| Language  | TypeScript for types, API, stores, i18n and router; checked by vue-tsc    |
| State     | Pinia                                                                     |
| Routing   | Vue Router 4, lazy-loaded pages                                           |
| Build     | Vite 7                                                                    |
| Styling   | Plain CSS with design tokens (custom properties), scoped component styles |
| Images    | vite-imagetools: WebP in 480 / 960 / 1400 px, served through `srcset`     |
| Quality   | ESLint (eslint-plugin-vue), Prettier, Vitest, Playwright                  |
| Deploy    | GitHub Actions → GitHub Pages                                             |

## Project structure

```
public/api/          the catalogue "API": products.json + descriptions/<locale>.json
src/
├── types.ts        domain types: Product, CartLine, Order, Customer…
├── api/            HTTP client for the catalogue, typed responses, ApiError
├── pages/          route components (Home, Catalog, Product, Cart, Checkout, Order, Favorites, Credits, 404)
├── components/     shared UI; CatalogGate (loading / error / ready), skeletons
│   └── home/       one component per home-page section (Hero, Sound, Setup, Service, Gallery, Faq, Cta)
├── stores/         Pinia: catalog (fetching + status), cart (incl. orders), favorites, app (toasts), persist
├── data/           categories, photo credits, responsive photo helper
├── i18n/           translation runtime; English built in, other dictionaries loaded on demand
├── composables/    useScroll (one shared rAF scroll loop), useSoundcheck (Web Audio synthesis)
├── directives/     v-reveal (IntersectionObserver scroll reveal)
└── styles/         global tokens, type scale, controls, motion, skeletons
e2e/                Playwright: checkout flow, loading/error states, language switching, responsive images
```

Unit tests live next to the code they cover, in `__tests__/` folders.

## Decisions worth explaining

- **The cart stores only `{ id, qty }`.** Prices and names are always read from the catalogue, so a stale price in someone's localStorage can never reach checkout.
- **The catalogue is fetched, not imported.** `src/api/products.ts` loads the static JSON in `public/api` exactly as it would call a backend; setting `VITE_API_URL` points it at a real service (for example Spring Boot) with no other change. A Pinia `catalog` store owns the request and its `idle → loading → ready | error` status, deduplicates concurrent loads and retries on demand. Pages wrap their content in `CatalogGate`, which shows a skeleton shaped like the page, then the content or an error with a retry button.
- **A small hand-written i18n module instead of vue-i18n.** The app needs key lookup, `{param}` interpolation, structured entries (`tm()`) and `Intl` formatting, in about 100 lines. English is in the main bundle as the fallback; the other five dictionaries are separate chunks downloaded when chosen, and the switch happens only after the chunk has arrived, so the page never shows a half-translated frame. Every dictionary is typed as `Messages` (the shape of `en`), so a missing key is a compile error. For pluralisation rules I would switch to vue-i18n.
- **Filters in the URL, not in a store.** The route query is the single source of truth for the catalogue, which gives back/forward navigation and shareable links for free.
- **No payment form.** There is no backend, so checkout offers pay-on-delivery or bank transfer and stores the order locally instead of pretending to take card details.
- **Photos are resized at build time.** The source JPGs stay in the repo; `src/data/images.ts` asks vite-imagetools for WebP variants and every `<img>` gets a `srcset` plus `sizes` matched to its slot. A catalogue card on a phone downloads about 20 KB instead of a 300 KB original.
- **No guessed timings.** The router scrolls to an anchor when the leaving page's `<Transition>` reports `after-leave`, not after a hard-coded delay. Search writes the URL after a 250 ms pause in typing, not on every key.
- **Nothing loaded from third parties.** Inter Tight is self-hosted through `@fontsource`, split by `unicode-range`, so no visitor data goes to Google Fonts.
- **Deep links on GitHub Pages.** Pages only serves real files, so `/catalog` opened directly would be a 404. A tiny Vite plugin copies `index.html` to `404.html` at build time; Pages serves it for unknown paths and Vue Router renders the right page.

## Getting started

Requires Node.js 20.19+ or 22.12+.

```sh
npm install
npm run dev       # dev server with hot reload
npm run build     # production build into dist/
npm run preview   # serve the production build locally

npm run lint          # ESLint
npm run typecheck     # vue-tsc
npm run format        # Prettier (format:check only reports)
npm test              # unit tests with Vitest (test:watch to keep it running)
npm run test:e2e      # Playwright, against the production build
```

Before the first e2e run, download the browser once: `npx playwright install chromium`.

## CI and deployment

[`.github/workflows/deploy.yml`](.github/workflows/deploy.yml) runs on every push and pull request: lint, type check, format check and unit tests in one job, Playwright on desktop and mobile Chrome in another. Only a push to `main` where both pass is built and published to GitHub Pages; a failed e2e run uploads the Playwright report as an artifact.
One-time setup in the repository: **Settings → Pages → Build and deployment → Source: GitHub Actions**.

## Roadmap

- A Spring Boot service for the catalogue and orders, plugged in through `VITE_API_URL`
- `<script setup lang="ts">` in the remaining components, so templates are type-checked too
- `useSoundcheck` in TypeScript

## Credits

Product names, prices and service terms are sample content. Photographs come from Unsplash and from Wikimedia Commons / Flickr under Creative Commons licences; the full attribution list is on the [photo credits page](https://max959954.github.io/fronted_final_project/credits) and in [`src/data/credits.js`](src/data/credits.js).
