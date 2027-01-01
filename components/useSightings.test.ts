import { act, renderHook, waitFor } from '@testing-library/react'
import { DEFAULT_FILTER } from '@/lib/filters'
import { orca, tiger } from '@/lib/fixtures/species'
import { useSightings } from './useSightings'

const near = { lng: 0, lat: 0, km: 9 }
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status })
const gbif = () => json({ results: [{ key: 1, occurrenceID: 'g' }] })
const obis = () => json({ results: [{ id: 'o', dataset_id: 'd', occurrenceID: 'o' }] })
const serve = (g: () => Response, o: () => Response) => vi.fn(async (u: string) => (u.includes('gbif') ? g() : o()))
const down = () => json({}, 500)

it('is idle until a place is picked', () => {
  const { result } = renderHook(() => useSightings(orca, DEFAULT_FILTER, null, 0, serve(gbif, obis)))
  expect(result.current).toEqual({ state: 'idle', items: [] })
})
it.each([
  ['both', gbif, obis, 'done', ['gbif-1', 'obis-o']],
  ['only GBIF when OBIS fails', gbif, down, 'done', ['gbif-1']],
  ['only OBIS when GBIF fails', down, obis, 'done', ['obis-o']],
  ['a failure when both fail', down, down, 'failed', []],
] as const)('gives %s', async (_, g, o, state, ids) => {
  const fetcher = serve(g, o)
  const { result } = renderHook(() => useSightings(orca, DEFAULT_FILTER, near, 0, fetcher))
  expect(result.current.state).toBe('loading')
  await waitFor(() => expect(result.current.state).toBe(state))
  expect(result.current.items.map((s) => s.id)).toEqual(ids)
})
it('keeps this animal’s records when a late answer comes for the one before', async () => {
  let late: (r: Response) => void = () => {}
  const fetcher = vi.fn((u: string) =>
    u.includes(String(tiger.gbifKey)) ? new Promise<Response>((r) => (late = r)) : serve(gbif, obis)(u),
  )
  const { result, rerender } = renderHook(({ s }) => useSightings(s, DEFAULT_FILTER, near, 0, fetcher), {
    initialProps: { s: tiger },
  })
  rerender({ s: orca })
  await waitFor(() => expect(result.current.state).toBe('done'))
  await act(async () => late(json({ results: [{ key: 77 }] })))
  expect(result.current.items.map((s) => s.id)).toEqual(['gbif-1', 'obis-o'])
})
it('asks again on another attempt', async () => {
  let up = false
  const fetcher = vi.fn(async (u: string) => (up ? serve(gbif, obis)(u) : down()))
  const { result, rerender } = renderHook(({ n }) => useSightings(tiger, DEFAULT_FILTER, near, n, fetcher), {
    initialProps: { n: 0 },
  })
  await waitFor(() => expect(result.current.state).toBe('failed'))
  up = true
  rerender({ n: 1 })
  expect(result.current.state).toBe('loading')
  await waitFor(() => expect(result.current.state).toBe('done'))
})
