import { DEFAULT_FILTER, LAST_YEAR } from './filters'
import { gbifCount, gbifNear, gbifTiles } from './gbif'

const july = { ...DEFAULT_FILTER, month: 7 }
const paramsOf = (url: string) => new URL(url.replace(/\{.\}/g, '0')).searchParams
const params = (url: string) => Object.fromEntries(paramsOf(url))
const answer = (body: unknown, status = 200) => vi.fn(async (_url: string) => new Response(JSON.stringify(body), { status }))

describe('gbifTiles', () => {
  it('uses the standard tiles for all year', () =>
    expect(gbifTiles(5219416, DEFAULT_FILTER)).toContain('/occurrence/density/{z}/{x}/{y}.mvt?'))
  it('uses ad hoc squares for a month', () => {
    expect(gbifTiles(5219416, july)).toContain('/occurrence/adhoc/{z}/{x}/{y}.mvt?')
    expect(params(gbifTiles(5219416, july))).toMatchObject({
      month: '7',
      srs: 'EPSG:3857',
      bin: 'square',
      squareSize: '128',
      year: `2015,${LAST_YEAR}`,
    })
  })
  it('leaves out surveys that found none', () => expect(params(gbifTiles(1, july)).occurrenceStatus).toBe('PRESENT'))
  it('leaves out fossils and zoo animals', () => {
    const kinds = paramsOf(gbifTiles(5219416, DEFAULT_FILTER)).getAll('basisOfRecord')
    expect(kinds).toHaveLength(6)
    expect(kinds.join()).not.toMatch(/FOSSIL_SPECIMEN|LIVING_SPECIMEN/)
  })
})

describe('gbifNear', () => {
  const near = { lng: 190, lat: 10, km: 20 }
  it('asks for five records around the click, past the date line too', async () => {
    const fetcher = answer({ results: [] })
    await gbifNear(5219416, july, near, { fetcher })
    expect(params(String(fetcher.mock.calls[0][0]))).toMatchObject({
      geoDistance: '10,-170,20km',
      limit: '5',
      month: '7',
      taxonKey: '5219416',
      occurrenceStatus: 'PRESENT',
    })
  })
  it('reads a record and picks its first picture, not a sound', async () => {
    const [s] = await gbifNear(1, july, near, {
      fetcher: answer({
        results: [
          {
            key: 9,
            occurrenceID: 'abc',
            eventDate: '2026-01-02T19:12:01',
            country: 'India',
            datasetName: 'iNaturalist',
            recordedBy: 'Sam',
            license: 'http://creativecommons.org/licenses/by-nc/4.0/legalcode',
            media: [
              { type: 'Sound', identifier: 'https://x.org/a.m4a' },
              {
                type: 'StillImage',
                identifier: 'https://x.org/a.jpg',
                rightsHolder: 'Sam',
                license: 'http://creativecommons.org/licenses/by/4.0/',
              },
            ],
          },
        ],
      }),
    })
    expect(s).toEqual({
      id: 'gbif-9',
      source: 'gbif',
      inBoth: false,
      occurrenceId: 'abc',
      date: '2026-01-02T19:12:01',
      country: 'India',
      dataset: 'iNaturalist',
      observer: 'Sam',
      licence: 'CC BY-NC 4.0',
      photo: { url: 'https://x.org/a.jpg', author: 'Sam', licence: 'CC BY 4.0' },
      url: 'https://www.gbif.org/occurrence/9',
    })
  })
  it('gives null for whatever a record lacks', async () => {
    const [s] = await gbifNear(1, july, near, {
      fetcher: answer({ results: [{ key: 9, media: [{ type: 'Sound', identifier: 'x' }] }] }),
    })
    expect(s).toMatchObject({
      occurrenceId: null,
      date: null,
      country: null,
      dataset: null,
      observer: null,
      licence: null,
      photo: null,
    })
  })
  const one = async (row: object) => (await gbifNear(1, july, near, { fetcher: answer({ results: [{ key: 9, ...row }] }) }))[0]
  it('takes the smaller copy of an iNaturalist photo, and leaves others alone', async () => {
    const photo = async (identifier: string) => (await one({ media: [{ type: 'StillImage', identifier }] })).photo?.url
    const inat = 'https://inaturalist-open-data.s3.amazonaws.com/photos/1/'
    expect(await photo(`${inat}original.jpg`)).toBe(`${inat}medium.jpg`)
    expect(await photo('https://x.org/photos/1/original.jpg')).toBe('https://x.org/photos/1/original.jpg')
  })
  it('hides an observer whose name is only a code', async () => {
    expect((await one({ recordedBy: 'b9cb0bcf0f96'.repeat(4) })).observer).toBeNull()
    expect((await one({ recordedBy: 'Sam' })).observer).toBe('Sam')
  })
  it('looks up a missing dataset name once, and does without it when that fails', async () => {
    const rows = {
      results: [
        { key: 1, datasetKey: 'k' },
        { key: 2, datasetKey: 'k' },
      ],
    }
    const serve = (status: number) =>
      vi.fn(async (u: string) =>
        u.endsWith('/v1/dataset/k') ? new Response('{"title":"A survey"}', { status }) : new Response(JSON.stringify(rows)),
      )
    const works = serve(200)
    expect((await gbifNear(1, july, near, { fetcher: works })).map((s) => s.dataset)).toEqual(['A survey', 'A survey'])
    expect(works).toHaveBeenCalledTimes(2)
    expect((await gbifNear(1, july, near, { fetcher: serve(500) })).map((s) => s.dataset)).toEqual([null, null])
  })
  it('shows the records without a dataset name that takes too long', async () => {
    vi.useFakeTimers()
    const fetcher = vi.fn((u: string, init?: { signal?: AbortSignal }) =>
      u.includes('/v1/dataset/')
        ? new Promise<Response>((_, no) => init?.signal?.addEventListener('abort', () => no(new Error('stopped'))))
        : Promise.resolve(new Response('{"results":[{"key":1,"datasetKey":"k"}]}')),
    )
    const got = vi.fn()
    void gbifNear(1, july, near, { fetcher }).then(got)
    await vi.advanceTimersByTimeAsync(2500)
    vi.useRealTimers()
    expect(got).toHaveBeenCalledWith([expect.objectContaining({ id: 'gbif-1', dataset: null })])
  })
  it('rejects when GBIF fails', () => expect(gbifNear(1, july, near, { fetcher: answer({}, 500) })).rejects.toThrow('500'))
})

it('gbifCount reads the total', async () => {
  const fetcher = answer({ count: 74 })
  expect(await gbifCount(5219416, july, { fetcher })).toBe(74)
  expect(params(String(fetcher.mock.calls[0][0]))).toMatchObject({
    limit: '0',
    hasCoordinate: 'true',
    occurrenceStatus: 'PRESENT',
  })
})
