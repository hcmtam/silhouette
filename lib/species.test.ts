import { existsSync, readdirSync } from 'node:fs'
import { allSpecies, speciesBySlug } from './species'

describe('the animals', () => {
  const all = allSpecies()
  it('loads every file, named after its slug', () => {
    const files = readdirSync('content/species').map((f) => f.replace(/\.json$/, ''))
    expect(all.map((s) => s.slug).sort()).toEqual(files.sort())
  })
  it('sorts by common name', () => {
    const names = all.map((s) => s.commonName)
    expect(names).toEqual([...names].sort((a, b) => a.localeCompare(b, 'en')))
  })
  it('uses each GBIF key once', () => expect(new Set(all.map((s) => s.gbifKey)).size).toBe(all.length))
  it.each(all.flatMap((s) => [s.photo.src, s.silhouette.src]))('has %s saved', (src) =>
    expect(existsSync(`public${src}`)).toBe(true),
  )
  it('finds one by slug', () => {
    expect(speciesBySlug('tiger')?.scientificName).toBe('Panthera tigris')
    expect(speciesBySlug('unicorn')).toBeUndefined()
  })
})
