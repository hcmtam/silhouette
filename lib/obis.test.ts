import { DEFAULT_FILTER } from './filters'
import { obisCount, obisNear, obisTiles } from './obis'

const params = (url: string) => Object.fromEntries(new URL(url.replace(/\{.\}/g, '0')).searchParams)
const answer = (body: unknown, status = 200) => vi.fn(async (_url: string) => new Response(JSON.stringify(body), { status }))

it('obisTiles asks for the years', () => {
  expect(obisTiles('Orcinus orca', DEFAULT_FILTER)).toContain('/occurrence/tile/{x}/{y}/{z}.mvt?')
  expect(params(obisTiles('Orcinus orca', DEFAULT_FILTER))).toMatchObject({
    scientificname: 'Orcinus orca',
    startdate: '2015-01-01',
    enddate: '2026-12-31',
  })
})

describe('obisNear', () => {
  it('sends a closed box inside the world', async () => {
    const fetcher = answer({ results: [] })
    await obisNear('Orcinus orca', DEFAULT_FILTER, { lng: 179.9, lat: 89.9, km: 100 }, { fetcher })
    const p = params(String(fetcher.mock.calls[0][0]))
    expect(p.size).toBe('5')
    const pts = p.geometry
      .replace(/POLYGON\(\(|\)\)/g, '')
      .split(',')
      .map((s) => s.trim().split(' ').map(Number))
    expect(pts).toHaveLength(5)
    expect(pts[0]).toEqual(pts[4])
    expect(Math.max(...pts.map((q) => Math.abs(q[0])))).toBeLessThanOrEqual(180)
    expect(Math.max(...pts.map((q) => Math.abs(q[1])))).toBeLessThanOrEqual(90)
  })
  it('reads a record, with null for what it lacks', async () => {
    const [s] = await obisNear(
      'Orcinus orca',
      DEFAULT_FILTER,
      { lng: 0, lat: 0, km: 9 },
      { fetcher: answer({ results: [{ id: 'r1', dataset_id: 'd1' }] }) },
    )
    expect(s).toEqual({
      id: 'obis-r1',
      source: 'obis',
      inBoth: false,
      occurrenceId: null,
      date: null,
      country: null,
      dataset: null,
      observer: null,
      licence: null,
      photo: null,
      url: 'https://obis.org/dataset/d1',
    })
  })
  it('rejects when OBIS fails', () =>
    expect(obisNear('x', DEFAULT_FILTER, { lng: 0, lat: 0, km: 9 }, { fetcher: answer({}, 500) })).rejects.toThrow('500'))
})

it('obisCount reads the total', async () => {
  const fetcher = answer({ total: 20 })
  expect(await obisCount('Orcinus orca', DEFAULT_FILTER, { fetcher })).toBe(20)
  expect(params(String(fetcher.mock.calls[0][0]))).toMatchObject({ size: '0' })
})
