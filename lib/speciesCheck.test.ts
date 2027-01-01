import { tiger } from './fixtures/species'
import { compareHabitat, compareSpecies, newerRedList } from './speciesCheck'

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

describe('newerRedList', () => {
  it('says when GBIF has a newer copy of the Red List than any saved status', () => {
    expect(newerRedList([tiger], '2026-07-28T00:00:00.000+00:00')).toEqual([])
    expect(newerRedList([tiger], '2026-12-03T00:00:00.000+00:00')[0]).toContain('2026-12-03')
  })
  it('does not count an animal whose status has its own source', () => {
    const own = { ...tiger, status: { ...tiger.status, asOf: '2026-12-03', source: 'one' } }
    expect(newerRedList([tiger, own], '2026-12-01T00:00:00.000+00:00')).toHaveLength(1)
  })
})

it('notices a habitat map of another animal', () => {
  const names = new Map([
    [101, 'Panthera tigris'],
    [102, 'Panthera leo'],
  ])
  expect(compareHabitat(tiger, names)).toEqual(['Tiger: habitat map 102 should be Panthera tigris, iNaturalist has Panthera leo'])
})
