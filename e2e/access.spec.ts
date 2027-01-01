import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'
import { BASE, globe, openAnimal, openList, standIn } from './helpers'

const serious = async (page: Page) =>
  (await new AxeBuilder({ page }).analyze()).violations
    .filter((v) => v.impact === 'serious' || v.impact === 'critical')
    .map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(' | ')}`)

for (const path of ['/', '/animals/axolotl/'])
  test(`no serious axe problems on ${path}`, async ({ page }) => {
    const { asked } = await standIn(page)
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await openAnimal(page, path, asked)
    expect(await serious(page)).toEqual([])
    await openList(page)
    expect(await serious(page)).toEqual([])
  })

test('the page for an unknown address has no serious axe problems', async ({ page }) => {
  await standIn(page)
  await page.goto(`${BASE}/animals/unicorn/`)
  await expect(page.getByRole('heading', { name: 'No animal here' })).toBeInViewport()
  expect(await serious(page)).toEqual([])
})

test('works by keyboard', async ({ page }) => {
  const { asked } = await standIn(page)
  await openAnimal(page, '/animals/orca/', asked)
  await globe(page).focus()
  await page.keyboard.press('Enter')
  const card = page.getByRole('dialog', { name: 'Records here' })
  await expect(card).toBeVisible()
  await page.keyboard.press('Tab')
  await expect(card.getByRole('button', { name: 'Close' })).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(card).toBeHidden()
  await expect(globe(page)).toBeFocused()

  await openList(page)
  await page.getByRole('link', { name: /Tiger/ }).focus()
  await page.keyboard.press('Enter')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Tiger')
})

for (const reducedMotion of ['reduce', 'no-preference'] as const)
  test(`the home globe ${reducedMotion === 'reduce' ? 'keeps still' : 'turns'} with motion ${reducedMotion}`, async ({
    page,
  }) => {
    const { asked } = await standIn(page)
    await page.emulateMedia({ reducedMotion })
    await openAnimal(page, '/', asked)
    await page.waitForTimeout(4500)
    const before = await globe(page).screenshot()
    await page.waitForTimeout(1500)
    const same = before.equals(await globe(page).screenshot())
    expect(same).toBe(reducedMotion === 'reduce')
  })
