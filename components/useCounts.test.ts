import { act, renderHook, waitFor } from '@testing-library/react'
import { DEFAULT_FILTER, type MapFilter } from '@/lib/filters'
import { orca, tiger } from '@/lib/fixtures/species'
import type { MapSpecies } from '@/lib/types'
import { NO_COUNTS, noRecords, useCounts, type Counts } from './useCounts'

const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status })
const both = (gbif: number, obis: number) =>
  vi.fn(async (u: string) => (u.includes('gbif') ? json({ count: gbif }) : json({ total: obis })))

it('asks nothing until there is an animal and a filter', async () => {
  const fetcher = both(5, 6)
  const { result, rerender } = renderHook(({ s, f }) => useCounts(s, f, 0, fetcher), {
    initialProps: { s: null as MapSpecies | null, f: null as MapFilter | null },
  })
  rerender({ s: orca, f: null })
  expect(fetcher).not.toHaveBeenCalled()
  expect(result.current).toBe(NO_COUNTS)
  rerender({ s: orca, f: DEFAULT_FILTER })
  await waitFor(() => expect(result.current).toEqual({ gbif: 5, obis: 6 }))
})
it('does not ask OBIS about a month', async () => {
  const fetcher = both(10, 20)
  const july = { ...DEFAULT_FILTER, month: 7 }
  const { result } = renderHook(() => useCounts(orca, july, 0, fetcher))
  await waitFor(() => expect(result.current).toEqual({ gbif: 10, obis: null }))
  expect(fetcher).toHaveBeenCalledTimes(1)
})
it('never gives one animal’s late answer to another', async () => {
  let late: (r: Response) => void = () => {}
  const fetcher = vi.fn((u: string) =>
    u.includes(String(tiger.gbifKey)) ? new Promise<Response>((r) => (late = r)) : both(5, 6)(u),
  )
  const { result, rerender } = renderHook(({ s }) => useCounts(s, DEFAULT_FILTER, 0, fetcher), { initialProps: { s: tiger } })
  rerender({ s: orca })
  await waitFor(() => expect(result.current).toEqual({ gbif: 5, obis: 6 }))
  await act(async () => late(json({ count: 999 })))
  expect(result.current).toEqual({ gbif: 5, obis: 6 })
})
it('keeps the good count while it asks again for the one that failed', async () => {
  let up = false
  const fetcher = vi.fn(async (u: string) => (u.includes('gbif') && !up ? json({}, 503) : both(5, 6)(u)))
  const { result, rerender } = renderHook(({ n }) => useCounts(orca, DEFAULT_FILTER, n, fetcher), { initialProps: { n: 0 } })
  await waitFor(() => expect(result.current).toEqual({ gbif: 'failed', obis: 6 }))
  up = true
  rerender({ n: 1 })
  expect(result.current.obis).toBe(6)
  await waitFor(() => expect(result.current).toEqual({ gbif: 5, obis: 6 }))
})

it.each<[Counts, MapSpecies, Partial<MapFilter>, boolean]>([
  [{ gbif: 0, obis: 0 }, orca, {}, true],
  [{ gbif: 0, obis: 3 }, orca, {}, false],
  [{ gbif: 0, obis: null }, orca, {}, false],
  [{ gbif: 0, obis: 'failed' }, orca, {}, false],
  [{ gbif: 0, obis: null }, tiger, {}, true],
  [{ gbif: 0, obis: null }, orca, { month: 7 }, true],
  [{ gbif: null, obis: 0 }, orca, { source: 'obis' }, true],
])('noRecords for %o', (counts, species, change, none) =>
  expect(noRecords(species, { ...DEFAULT_FILTER, ...change }, counts)).toBe(none),
)
