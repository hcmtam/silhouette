import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'
import { globe, openAnimal, openList, standIn } from './helpers'

for (const path of ['/', '/animals/axolotl/'])
  test(`no serious axe problems on ${path}`, async ({ page }) => {
    const { asked } = await standIn(page)
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await openAnimal(page, path, asked)
    const serious = async () =>
      (await new AxeBuilder({ page }).analyze()).violations
        .filter((v) => v.impact === 'serious' || v.impact === 'critical')
        .map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(' | ')}`)
    expect(await serious()).toEqual([])
    await openList(page)
    expect(await serious()).toEqual([])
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
