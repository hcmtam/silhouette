import { orca, tiger } from './fixtures/species'
import { creditProblems, licenceFrom, speciesShown, type Credit } from './images'

describe('creditProblems', () => {
  const saved = { ...tiger.photo, author: 'A. Person', licence: 'CC BY 4.0' as const }
  it('finds nothing when they agree', () =>
    expect(creditProblems(saved, { author: 'A.  Person (talk)', licence: 'CC BY 4.0' })).toEqual([]))
  it.each<[string, Credit, string]>([
    ['another author', { author: 'B. Other', licence: 'CC BY 4.0' }, 'B. Other'],
    ['another licence', { author: 'A. Person', licence: 'CC BY-SA 4.0' }, 'CC BY-SA 4.0'],
    ['a closed licence', { author: 'A. Person', licence: null }, 'open licence'],
  ])('names %s', (_, live, word) => expect(creditProblems(saved, live).join()).toContain(word))
})

it.each([
  ['https://creativecommons.org/licenses/by-sa/3.0/', 'CC BY-SA 3.0'],
  ['https://creativecommons.org/publicdomain/zero/1.0/', 'CC0'],
  ['https://creativecommons.org/publicdomain/mark/1.0/', 'Public domain'],
  ['CC BY-SA 4.0', 'CC BY-SA 4.0'],
  ['Public domain', 'Public domain'],
  ['https://creativecommons.org/licenses/by-nc/3.0/', null],
  ['CC BY-ND 4.0', null],
])('reads the licence %s', (a, b) => expect(licenceFrom(a)).toBe(b))

describe('speciesShown', () => {
  it('takes the species itself, or one of its subspecies', () => {
    expect(speciesShown(tiger, ['Panthera tigris'])).toBeNull()
    expect(speciesShown(tiger, ['Panthera tigris altaica'])).toBeNull()
  })
  it('takes the same animal under the name PhyloPic uses', () => {
    const humpback = { ...orca, scientificName: 'Megaptera novaeangliae' }
    expect(speciesShown(humpback, ['Balaenoptera novaeangliae'])).toBeNull()
    expect(speciesShown(humpback, ['Balaenoptera musculus'])).toContain('Balaenoptera musculus')
    expect(speciesShown({ ...orca, scientificName: 'Bison bison' }, ['Bos bison'])).toBeNull()
  })
  it('names what else it shows', () => expect(speciesShown(tiger, ['Panthera uncia'])).toContain('Panthera uncia'))
  it('takes a relative the credit names', () =>
    expect(speciesShown({ ...orca, silhouette: { ...orca.silhouette, of: 'Pilot whale' } }, ['Globicephala'])).toBeNull())
})
