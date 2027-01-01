import { DEFAULT_FILTER, LAST_YEAR } from './filters'
import { obisCount, obisNear, obisTiles } from './obis'

const params = (url: string) => Object.fromEntries(new URL(url.replace(/\{.\}/g, '0')).searchParams)
const answer = (body: unknown, status = 200) => vi.fn(async (_url: string) => new Response(JSON.stringify(body), { status }))

it('obisTiles asks for the years', () => {
  expect(obisTiles('Orcinus orca', DEFAULT_FILTER)).toContain('/occurrence/tile/{x}/{y}/{z}.mvt?')
  expect(params(obisTiles('Orcinus orca', DEFAULT_FILTER))).toMatchObject({
    scientificname: 'Orcinus orca',
    startdate: '2015-01-01',
    enddate: `${LAST_YEAR}-12-31`,
  })
})

describe('obisNear', () => {
  it('sends closed boxes inside the world', async () => {
    const fetcher = answer({ results: [] })
    await obisNear('Orcinus orca', DEFAULT_FILTER, { lng: 179.9, lat: 89.9, km: 100 }, { fetcher })
    const p = params(String(fetcher.mock.calls[0][0]))
    expect(p.size).toBe('5')
    const pts = p.geometry
      .replace(/[A-Z()]/g, '')
      .split(',')
      .map((s) => s.trim().split(' ').map(Number))
    expect(pts.length % 5).toBe(0)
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

describe('the box around a click', () => {
  const geometry = async (lng: number) => {
    const fetcher = vi.fn(async (_: string) => new Response('{"results":[]}'))
    await obisNear('Orcinus orca', DEFAULT_FILTER, { lng, lat: 0, km: 111.2 }, { fetcher })
    return new URL(fetcher.mock.calls[0][0]).searchParams.get('geometry')!
  }
  it('is one box in the open', async () => expect(await geometry(0)).toBe('POLYGON((-1 -1,1 -1,1 1,-1 1,-1 -1))'))
  it('is centred where a spun globe really is', async () => expect(await geometry(190)).toMatch(/^POLYGON\(\(-171 /))
  it('goes on past the date line', async () =>
    expect(await geometry(179.5)).toBe(
      'MULTIPOLYGON(((178.5 -1,180 -1,180 1,178.5 1,178.5 -1)),((-180 -1,-179.5 -1,-179.5 1,-180 1,-180 -1)))',
    ))
})
