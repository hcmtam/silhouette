import { readFileSync } from 'node:fs'
import { expect, type Page } from '@playwright/test'

/** The folder the site is served from, as in the build. */
export const BASE = process.env.NEXT_BASE_PATH ?? ''

type Service = 'gbif' | 'obis'
const tile = { gbif: readFileSync('e2e/gbif.mvt'), obis: readFileSync('e2e/obis.mvt') }
const records = {
  gbif: {
    count: 1234,
    results: [{ key: 7, occurrenceID: 'shared', eventDate: '2026-01-02', country: 'India', datasetName: 'A survey' }],
  },
  obis: { total: 567, results: [{ id: 'o7', dataset_id: 'd7', occurrenceID: 'shared' }] },
}
const headers = { 'access-control-allow-origin': '*' }

/** Answers for GBIF and OBIS from saved files, so no test needs them up. Add a service to `down` to fail it. */
export async function standIn(page: Page) {
  const down = new Set<Service>()
  const asked: string[] = []
  await page.route(/api\.(gbif|obis)\.org/, (route) => {
    const url = route.request().url()
    const service: Service = url.includes('api.gbif.org') ? 'gbif' : 'obis'
    asked.push(url)
    if (down.has(service)) return route.fulfill({ status: 503, headers })
    if (url.includes('.mvt')) return route.fulfill({ body: tile[service], headers, contentType: 'application/x-protobuf' })
    return route.fulfill({ json: records[service], headers })
  })
  return { down, asked }
}

export const globe = (page: Page) => page.locator('.maplibregl-canvas')

/** The map is ready once its first sightings have been asked for. */
export async function openAnimal(page: Page, path: string, asked: string[]) {
  await page.goto(BASE + path)
  await expect.poll(() => asked.some((u) => u.includes('.mvt'))).toBe(true)
}

/** On a phone the list is behind a button. */
export async function openList(page: Page) {
  const toggle = page.getByRole('button', { name: 'All animals' })
  if (await toggle.isVisible()) await toggle.click()
}
