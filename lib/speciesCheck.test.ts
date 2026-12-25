import { tiger } from './fixtures/species'
import { compareSpecies } from './speciesCheck'

const live = { acceptedKey: tiger.gbifKey, name: tiger.scientificName, category: 'EN' }

describe('compareSpecies', () => {
  it('finds nothing when all agree', () => expect(compareSpecies(tiger, live)).toEqual([]))
  it('allows for a name GBIF files differently', () =>
    expect(compareSpecies({ ...tiger, gbifName: 'Tigris tigris' }, { ...live, name: 'Tigris tigris' })).toEqual([]))
  it('allows for a status GBIF has not caught up with, until it does', () => {
    const saved = { ...tiger, status: { ...tiger.status, gbif: 'NT' as const } }
    expect(compareSpecies(saved, { ...live, category: 'NT' })).toEqual([])
    expect(compareSpecies(saved, live)).toHaveLength(1)
  })
  it.each([
    [{ acceptedKey: 99 }, ['Tiger', '5219416', '99']],
    [{ name: 'Panthera nova' }, ['Tiger', 'Panthera tigris', 'Panthera nova']],
    [{ category: 'CR' }, ['Tiger', 'EN', 'CR']],
    [{ category: null }, ['Tiger', 'EN', 'none']],
  ])('reports %o in one line', (change, words) => {
    const lines = compareSpecies(tiger, { ...live, ...change })
    expect(lines).toHaveLength(1)
    for (const w of words) expect(lines[0]).toContain(w)
  })
})
