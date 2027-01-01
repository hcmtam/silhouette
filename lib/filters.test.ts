import { DEFAULT_FILTER, LAST_YEAR, findSpecies, readFilter, sourcesToShow, writeFilter, type MapFilter } from './filters'
import { orca, tiger, tortoise } from './fixtures/species'

const names = (q: Partial<Parameters<typeof findSpecies>[1]>) =>
  findSpecies([tortoise, orca, tiger], { text: '', group: null, region: null, ...q }).map((s) => s.commonName)

describe('findSpecies', () => {
  it('ignores accents', () => expect(names({ text: 'galapagos' })).toEqual(['Galápagos tortoise']))
  it('ignores case and reads scientific names', () => expect(names({ text: ' PANTHERA ' })).toEqual(['Tiger']))
  it('finds nothing', () => expect(names({ text: 'zzz' })).toEqual([]))
  it('filters by group and by any of its regions', () => {
    expect(names({ group: 'reptiles' })).toEqual(['Galápagos tortoise'])
    expect(names({ region: 'pacific' })).toEqual(['Galápagos tortoise', 'Orca'])
    expect(names({ region: 'pacific', group: 'marine-mammals' })).toEqual(['Orca'])
  })
})

describe('the address bar', () => {
  it('reads a full link', () =>
    expect(readFilter('?y=2018-2020&m=7&src=obis')).toEqual({ years: [2018, 2020], month: 7, source: 'obis' }))
  it('falls back on a broken link', () => expect(readFilter('?y=2030-abc&m=13&src=x')).toEqual(DEFAULT_FILTER))
  it.each(['?y=2020-2018', '?y=1999-2020', `?y=2020-${LAST_YEAR + 1}`, '?y=2020'])('refuses the years in %s', (q) =>
    expect(readFilter(q).years).toEqual([2015, LAST_YEAR]),
  )
  it('keeps the good values beside a bad one', () => expect(readFilter('?y=bad&m=7')).toEqual({ ...DEFAULT_FILTER, month: 7 }))
  it('writes nothing for the defaults', () => expect(writeFilter(DEFAULT_FILTER)).toBe(''))
  it('writes the habitat map only when it is not the usual one', () => {
    expect(writeFilter(DEFAULT_FILTER, 'range')).toBe('')
    expect(writeFilter({ ...DEFAULT_FILTER, month: 7 }, 'off')).toBe('?m=7&h=off')
  })
  it('goes there and back', () => {
    const f: MapFilter = { years: [2018, 2020], month: 7, source: 'gbif' }
    expect(readFilter(writeFilter(f))).toEqual(f)
  })
})

describe('sourcesToShow', () => {
  it('always shows GBIF on land', () =>
    expect(sourcesToShow(tiger, { ...DEFAULT_FILTER, source: 'obis' })).toEqual({ gbif: true, obis: false }))
  it('shows both at sea', () => expect(sourcesToShow(orca, DEFAULT_FILTER)).toEqual({ gbif: true, obis: true }))
  it('shows one when asked', () =>
    expect(sourcesToShow(orca, { ...DEFAULT_FILTER, source: 'obis' })).toEqual({ gbif: false, obis: true }))
  it('shows GBIF only for a month', () => {
    expect(sourcesToShow(orca, { ...DEFAULT_FILTER, month: 7 })).toEqual({ gbif: true, obis: false })
    expect(sourcesToShow(orca, { ...DEFAULT_FILTER, month: 7, source: 'obis' })).toEqual({ gbif: true, obis: false })
  })
})

it('writes a link on browsers without URLSearchParams.size', () => {
  const size = Object.getOwnPropertyDescriptor(URLSearchParams.prototype, 'size')!
  Reflect.deleteProperty(URLSearchParams.prototype, 'size')
  try {
    expect(writeFilter({ ...DEFAULT_FILTER, month: 7 })).toBe('?m=7')
  } finally {
    Object.defineProperty(URLSearchParams.prototype, 'size', size)
  }
})

it('takes in a new year when it begins', async () => {
  vi.useFakeTimers({ now: new Date(2027, 0, 1, 12) })
  vi.resetModules()
  try {
    const next = await import('./filters')
    expect(next.LAST_YEAR).toBe(2027)
    expect(next.DEFAULT_FILTER.years).toEqual([2015, 2027])
    expect(next.readFilter('?y=2018-2027').years).toEqual([2018, 2027])
  } finally {
    vi.useRealTimers()
  }
})
