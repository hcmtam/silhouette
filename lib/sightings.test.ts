import { askJson, mergeSightings, radiusKm, wrapLng, type Sighting } from './sightings'

const make =
  (source: 'gbif' | 'obis') =>
  (occurrenceId: string | null): Sighting => ({
    id: `${source}-${occurrenceId}`,
    source,
    inBoth: false,
    occurrenceId,
    date: null,
    country: null,
    dataset: null,
    observer: null,
    licence: null,
    photo: null,
    url: 'https://example.org',
  })
const g = make('gbif')
const o = make('obis')

describe('wrapLng', () => {
  it.each([
    [190, -170],
    [-190, 170],
    [10, 10],
    [550, -170],
  ])('%d is %d', (a, b) => expect(wrapLng(a)).toBe(b))
})

describe('radiusKm', () => {
  const at = (lng: number, lat: number) => ({ lng, lat })
  it('is the distance between two places', () => {
    expect(radiusKm(at(0, 0), at(1, 0))).toBeCloseTo(111.2, 1)
    expect(radiusKm(at(0, 60), at(2, 60))).toBeCloseTo(111.2, 0)
  })
  it('is short across the date line', () => expect(radiusKm(at(179.5, 0), at(-179.5, 0))).toBeCloseTo(111.2, 1))
  it('stays between 1 and 300', () => {
    expect(radiusKm(at(0, 0), at(50, 0))).toBe(300)
    expect(radiusKm(at(0, 0), at(0, 0))).toBe(1)
  })
})

it('gives up on a service that never answers', async () => {
  vi.useFakeTimers()
  const fetcher = (_: string, init?: { signal?: AbortSignal }) =>
    new Promise<Response>((_, no) => init?.signal?.addEventListener('abort', () => no(new Error('stopped'))))
  const asked = expect(askJson('GBIF', 'https://x.org', { fetcher })).rejects.toThrow()
  await vi.advanceTimersByTimeAsync(20_000)
  await asked
  vi.useRealTimers()
}, 2000)

describe('mergeSightings', () => {
  it('lists a shared record once', () => expect(mergeSightings([g('a')], [o('a')])).toEqual([{ ...g('a'), inBoth: true }]))
  it('never matches records without an ID', () => expect(mergeSightings([g(null)], [o(null)])).toHaveLength(2))
  it('takes turns, five at most', () => {
    const ids = ['1', '2', '3', '4', '5']
    const merged = mergeSightings(
      ids.map((i) => g(`g${i}`)),
      ids.map((i) => o(`o${i}`)),
    )
    expect(merged.map((s) => s.source)).toEqual(['gbif', 'obis', 'gbif', 'obis', 'gbif'])
  })
  it('fills from the longer list', () =>
    expect(mergeSightings([g('1')], [o('2'), o('3')]).map((s) => s.source)).toEqual(['gbif', 'obis', 'obis']))
})
