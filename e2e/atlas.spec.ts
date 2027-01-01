import { expect, test } from '@playwright/test'
import { FIRST_YEAR, LAST_YEAR } from '../lib/filters'
import { BASE, globe, openAnimal, openList, standIn } from './helpers'

test('search, open an animal, and share its filters', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  const { asked } = await standIn(page)
  await openAnimal(page, '/', asked)
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Orca')

  await openList(page)
  await page.getByRole('searchbox').fill('galapagos')
  await expect(page.locator('.species li')).toHaveCount(1)
  await page.getByRole('searchbox').fill('tiger')
  await page.getByRole('link', { name: /Tiger/ }).click()
  await expect(page).toHaveURL(/\/animals\/tiger\/$/)
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Tiger')
  await expect(page.getByText('GBIF: 1,234 records')).toBeAttached()

  await page.getByLabel('From year').selectOption('2018')
  await page.getByLabel('Month').selectOption('July')
  await expect(page).toHaveURL(new RegExp(`\\?y=2018-${LAST_YEAR}&m=7$`))
  await expect.poll(() => asked.some((u) => u.includes('/adhoc/') && u.includes('month=7') && u.includes('5219416'))).toBe(true)
  await page.reload()
  await expect(page.getByLabel('From year')).toHaveValue('2018')
  await expect(page.getByLabel('Month')).toHaveValue('7')
  expect(errors).toEqual([])
})

test('keeps the filter from one animal to the next', async ({ page }) => {
  const { asked } = await standIn(page)
  await openAnimal(page, '/animals/tiger/?y=2018-2020', asked)
  await openList(page)
  await page.getByRole('link', { name: /Snow leopard/ }).click()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Snow leopard')
  await expect(page).toHaveURL(/snow-leopard\/\?y=2018-2020$/)
})

test('click the globe to see records, listed once when both services have them', async ({ page }) => {
  const { asked } = await standIn(page)
  await page.emulateMedia({ reducedMotion: 'reduce' }) // the globe is there at once
  await openAnimal(page, '/animals/orca/', asked)
  const box = (await globe(page).boundingBox())!
  await page.mouse.click(box.x + box.width * 0.48, box.y + box.height * 0.45)
  const card = page.getByRole('dialog', { name: 'Records here' })
  await expect(card.getByText('2 January 2026')).toBeVisible()
  await expect(card.getByRole('listitem')).toHaveCount(1)
  await expect(card.getByText('In GBIF and OBIS')).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(card).toBeHidden()
})

test('GBIF down: the card stays, and trying again works', async ({ page }) => {
  const { asked, down } = await standIn(page)
  down.add('gbif')
  await openAnimal(page, '/animals/tiger/', asked)
  await expect(page.getByText("Sightings can't load right now.")).toBeVisible()
  await expect(page.getByText(/one of the largest cats/)).toBeAttached()
  down.clear()
  await page.getByRole('button', { name: 'Try again' }).click()
  await expect(page.getByLabel('From year')).toBeFocused()
  await expect(page.getByText("Sightings can't load right now.")).toBeHidden()
  await expect(page.getByText('GBIF: 1,234 records')).toBeAttached()
  await page.waitForTimeout(1500)
  await expect(page.getByText("Sightings can't load right now.")).toBeHidden()
})

test('OBIS down: GBIF still shows', async ({ page }) => {
  const { asked, down } = await standIn(page)
  down.add('obis')
  await openAnimal(page, '/animals/orca/', asked)
  await expect(page.getByText("OBIS isn't answering. Showing GBIF only.")).toBeVisible()
  await expect(page.getByText('GBIF: 1,234 records')).toBeAttached()
  await expect(page.getByText(/^OBIS: /)).toHaveCount(0)
})

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false })
  test('a page still reads', async ({ page }) => {
    await page.goto(`${BASE}/animals/tiger/`)
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Tiger')
    await expect(page.getByText(/one of the largest cats/)).toBeVisible()
    await expect(page.getByRole('link', { name: /Snow leopard/ })).toBeAttached()
    await expect(page.locator('.species .shape').first()).not.toHaveCSS('mask-image', 'none')
  })
})

test('nothing is wider than the screen', async ({ page }) => {
  const { asked } = await standIn(page)
  await openAnimal(page, '/animals/orca/', asked)
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0)
})

test('the list does not load every silhouette at once', async ({ page }) => {
  const { asked } = await standIn(page)
  const shapes = new Set<string>()
  page.on('request', (r) => void (r.url().endsWith('silhouette.svg') && shapes.add(r.url())))
  await openAnimal(page, '/', asked)
  await openList(page)
  await page.waitForTimeout(1500)
  expect(shapes.size).toBeGreaterThan(0)
  // At most two screens of rows: the top of the list, then around the home page's animal.
  expect(shapes.size).toBeLessThan(40)
  await page.locator('.species').hover()
  await page.mouse.wheel(0, 100_000)
  await expect.poll(() => [...shapes].some((u) => u.includes('/tiger/'))).toBe(true)
})

test('the list opens at the animal on the page', async ({ page }) => {
  const { asked } = await standIn(page)
  await openAnimal(page, '/animals/tiger/', asked)
  await openList(page)
  await expect(page.locator('.species [aria-current]')).toBeInViewport({ ratio: 1 })
})

test('a filtered list starts at its first animal, and clearing it goes back to the open one', async ({ page }) => {
  const { asked } = await standIn(page)
  await openAnimal(page, '/animals/tiger/', asked)
  await openList(page)
  await page.getByLabel('Group').selectOption('birds')
  await expect(page.locator('.species li').first()).toBeInViewport({ ratio: 0.95 })
  await page.getByLabel('Search animals').fill('zzz')
  await page.getByRole('button', { name: 'Clear filters' }).click()
  await expect(page.locator('.species [aria-current]')).toBeInViewport({ ratio: 1 })
})

test('an animal with no recent sightings says so, and can show all years', async ({ page }) => {
  await standIn(page)
  await page.route(/occurrence\/search/, (route) =>
    route.fulfill({
      json: { count: route.request().url().includes('2015') ? 0 : 111, results: [] },
      headers: { 'access-control-allow-origin': '*' },
    }),
  )
  await page.goto(`${BASE}/animals/panamanian-golden-frog/`)
  await expect(page.getByText('No sightings for these dates.')).toBeVisible()
  await page.getByRole('button', { name: 'Show all years' }).click()
  await expect(page.getByLabel('From year')).toBeFocused()
  await expect(page).toHaveURL(new RegExp(`y=${FIRST_YEAR}-${LAST_YEAR}`))
  await expect(page.getByText('No sightings for these dates.')).toBeHidden()
})

test('the back button returns to the animal before', async ({ page }) => {
  const { asked } = await standIn(page)
  await openAnimal(page, '/animals/tiger/', asked)
  await openList(page)
  await page.getByRole('link', { name: /Snow leopard/ }).click()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Snow leopard')
  await page.goBack()
  await expect(page).toHaveURL(/\/animals\/tiger\/$/)
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Tiger')
  await expect(page.getByText('GBIF: 1,234 records')).toBeAttached()
})

test('a shared link opens with its source, and asks only that one', async ({ page }) => {
  const { asked } = await standIn(page)
  await openAnimal(page, '/animals/orca/?y=2018-2020&src=obis', asked)
  await expect(page.getByRole('radio', { name: 'OBIS' })).toBeChecked()
  await expect(page.getByText('OBIS: 567 records')).toBeAttached()
  expect(asked.filter((u) => u.includes('api.gbif.org'))).toEqual([])
  expect(asked.filter((u) => !u.includes('startdate=2018-01-01'))).toEqual([])
})

test('records that fail to load can be asked for again', async ({ page }) => {
  const { asked, down } = await standIn(page)
  await openAnimal(page, '/animals/tiger/', asked)
  await expect(page.getByText('GBIF: 1,234 records')).toBeAttached()
  down.add('gbif')
  await globe(page).press('Enter')
  const card = page.getByRole('dialog', { name: 'Records here' })
  await expect(card.getByText("These records can't load right now.")).toBeVisible()
  down.clear()
  await card.getByRole('button', { name: 'Try again' }).click()
  await expect(card.getByText('2 January 2026')).toBeVisible()
})

test('without WebGL the card and list still work', async ({ page }) => {
  await standIn(page)
  await page.addInitScript(() => {
    HTMLCanvasElement.prototype.getContext = () => null
  })
  await page.goto(`${BASE}/animals/tiger/`)
  await expect(page.getByText(/The globe can’t be drawn here/)).toBeVisible()
  await expect(page.getByText('GBIF: 1,234 records')).toBeAttached()
  await openList(page)
  await page.getByRole('link', { name: /Snow leopard/ }).click()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Snow leopard')
})

test('an unknown address says so, and the list leads on', async ({ page }) => {
  const { asked } = await standIn(page)
  const answer = await page.goto(`${BASE}/animals/unicorn/`)
  expect(answer?.status()).toBe(404)
  await expect(page.getByRole('heading', { name: 'No animal here' })).toBeInViewport()
  await openList(page)
  await page.getByRole('link', { name: /Tiger/ }).click()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Tiger')
  await expect.poll(() => asked.some((u) => u.includes('.mvt'))).toBe(true)
})

test('the habitat map can be switched, shared and turned off', async ({ page }) => {
  const { asked, maps } = await standIn(page)
  await openAnimal(page, '/animals/tiger/', asked)
  await expect(page.getByRole('radio', { name: 'Expert range' })).toBeChecked()
  await expect.poll(() => maps.some((u) => u.includes('/taxon_ranges/41967/'))).toBe(true)
  await page.getByRole('radio', { name: 'Modelled habitat' }).click()
  await expect(page).toHaveURL(/\?h=model$/)
  await expect.poll(() => maps.some((u) => u.includes('/geomodel/41967/'))).toBe(true)
  await page.getByRole('radio', { name: 'Off' }).click()
  await expect(page).toHaveURL(/\?h=off$/)
  await page.reload()
  await expect(page.getByRole('radio', { name: 'Off' })).toBeChecked()
})

test('habitat map down: the sightings still show, and trying again works', async ({ page }) => {
  const { asked, down } = await standIn(page)
  down.add('habitat')
  await page.emulateMedia({ reducedMotion: 'reduce' }) // a flight would ask for more tiles by itself
  await openAnimal(page, '/animals/tiger/', asked)
  await expect(page.getByText("This map can't load right now.")).toBeVisible()
  await expect(page.getByText('GBIF: 1,234 records')).toBeAttached()
  await expect(page.getByText("Sightings can't load right now.")).toBeHidden()
  down.clear()
  await page.getByRole('button', { name: 'Try again' }).click()
  await expect(page.getByText(/Violet is where experts say it lives/)).toBeVisible()
})
