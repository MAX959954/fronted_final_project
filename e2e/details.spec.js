import { test, expect } from '@playwright/test'

test('each page names its own tab, and the name follows the language', async ({ page, isMobile }) => {
  await page.goto('catalog')
  await expect(page).toHaveTitle('Catalogue · Backline')

  await page.goto('catalog?cat=guitars')
  await expect(page).toHaveTitle('Guitars · Backline')

  await page.goto('product/surf-s')
  await expect(page).toHaveTitle('Surf S-Type · Backline')

  await page.goto('cart')
  await expect(page).toHaveTitle('Cart · Backline')

  // On phones the language lives in the menu sheet; i18n.spec covers switching there.
  if (!isMobile) {
    await page.getByRole('button', { name: 'Language' }).click()
    await page.getByRole('menuitemradio', { name: 'Deutsch' }).click()
    await expect(page).toHaveTitle('Warenkorb · Backline')
  }
})

test('search updates the URL once typing pauses, not on every key', async ({ page }) => {
  await page.goto('catalog')
  const box = page.getByRole('searchbox', { name: 'Search' })
  await expect(box).toBeVisible()

  // Count the router's URL writes while typing.
  await page.evaluate(() => {
    window.__urlWrites = 0
    const replace = history.replaceState.bind(history)
    history.replaceState = (...args) => {
      window.__urlWrites++
      return replace(...args)
    }
  })

  await box.pressSequentially('surf', { delay: 40 })
  await expect(page).toHaveURL(/q=surf/)
  expect(await page.evaluate(() => window.__urlWrites)).toBe(1)
  await expect(page.getByRole('link', { name: 'Surf S-Type' }).first()).toBeVisible()

  // Clearing the filters from outside empties the box as well.
  await page.getByRole('button', { name: 'Clear filters' }).first().click()
  await expect(page).not.toHaveURL(/q=/)
  await expect(box).toHaveValue('')
})

test('a cart change in one tab shows up in another without a reload', async ({ context }) => {
  const shop = await context.newPage()
  const other = await context.newPage()
  await other.goto('cart')
  await expect(other.getByText('Your cart is empty.')).toBeVisible()

  await shop.goto('product/surf-s')
  await shop.getByRole('button', { name: 'Add to cart' }).first().click()

  await expect(other.getByText('Your cart is empty.')).toHaveCount(0)
  await expect(other.getByRole('link', { name: 'Surf S-Type' }).first()).toBeVisible()
})

test('checkout rejects a phone number that is not one', async ({ page }) => {
  await page.goto('product/pick-sampler')
  await page.getByRole('button', { name: 'Add to cart' }).first().click()
  await page.goto('checkout')

  await page.getByLabel('Full name').fill('Test Buyer')
  await page.getByLabel('Email').fill('buyer@example.com')
  await page.getByLabel('Phone').fill('call me')
  await page.getByRole('radio', { name: /Collection/ }).check()
  await page.getByRole('button', { name: 'Place order' }).click()

  await expect(page.getByText('Please enter a phone number with 7 to 15 digits')).toBeVisible()
  await expect(page.getByLabel('Phone')).toBeFocused()
  await expect(page).toHaveURL(/checkout$/)
})

test('the font is served by the site itself, not by Google', async ({ page }) => {
  const external = []
  page.on('request', (request) => {
    const host = new URL(request.url()).hostname
    if (host.includes('googleapis') || host.includes('gstatic')) external.push(request.url())
  })

  await page.goto('')
  await page.evaluate(() => document.fonts.ready)
  expect(await page.evaluate(() => document.fonts.check('600 32px "Inter Tight"'))).toBe(true)
  expect(external).toEqual([])
})

test('a footer link to a home-page section scrolls there after the page change', async ({ page }) => {
  await page.goto('catalog')
  await page.locator('footer').getByRole('link', { name: 'Common questions' }).click()
  await expect(page).toHaveURL(/#faq-h$/)
  await expect(page.locator('#faq-h')).toBeInViewport()
})
