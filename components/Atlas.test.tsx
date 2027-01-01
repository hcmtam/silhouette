import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { DEFAULT_FILTER, FIRST_YEAR, LAST_YEAR } from '@/lib/filters'
import { orca, tiger } from '@/lib/fixtures/species'
import { AnimalPage } from './AnimalPage'
import { Atlas } from './Atlas'
import type { Globe } from './Globe'

let globe: Parameters<typeof Globe>[0]
const asked = () => vi.mocked(fetch).mock.calls.map(([u]) => String(u))
vi.mock('./Globe', () => ({
  Globe: (p: Parameters<typeof Globe>[0]) => {
    globe = p
    return <canvas tabIndex={0} />
  },
}))
let path = '/animals/tiger/'
vi.mock('next/navigation', () => ({ usePathname: () => path }))

const page = (s = tiger, home = false) => (
  <Atlas list={[orca, tiger]}>
    <AnimalPage species={s} home={home} />
  </Atlas>
)

beforeEach(() => {
  path = '/animals/tiger/'
  window.history.replaceState(null, '', path)
  vi.stubGlobal(
    'fetch',
    vi.fn(
      async (u: string) =>
        new Response(
          JSON.stringify(
            u.includes('limit=5') ? { results: [{ key: 1, country: 'India' }] } : { count: 5, total: 5, results: [] },
          ),
        ),
    ),
  )
})
afterEach(() => vi.unstubAllGlobals())

it('gives the globe the page’s animal, turning only at home', async () => {
  const view = render(page(orca, true))
  await waitFor(() => expect(globe?.species.slug).toBe('orca'))
  expect(globe.turning).toBe(true)
  view.rerender(page(tiger))
  await waitFor(() => expect(globe?.species.slug).toBe('tiger'))
  expect(globe.turning).toBe(false)
})
it('opens with the filter in the link, and keeps the link up to date', async () => {
  window.history.replaceState(null, '', '/animals/tiger/?y=2018-2020')
  const entries = window.history.length
  render(page())
  await waitFor(() => expect(globe.filter.years).toEqual([2018, 2020]))
  fireEvent.change(screen.getByLabelText('Month'), { target: { value: '7' } })
  await waitFor(() => expect(window.location.search).toBe('?y=2018-2020&m=7'))
  expect(window.history.length).toBe(entries)
})
it('looks up a click, and lets go when the animal changes', async () => {
  const view = render(page())
  await waitFor(() => expect(globe?.species.slug).toBe('tiger'))
  expect(globe.filter).toEqual(DEFAULT_FILTER)
  act(() => globe.onPick({ lng: 80, lat: 20, km: 9 }))
  await screen.findByText('India')
  view.rerender(page(orca))
  await waitFor(() => expect(screen.queryByText('India')).toBeNull())
})
it('returns focus to the map when the records close', async () => {
  const { container } = render(page())
  await waitFor(() => expect(globe?.species.slug).toBe('tiger'))
  act(() => globe.onPick({ lng: 80, lat: 20, km: 9 }))
  fireEvent.click(await screen.findByRole('button', { name: 'Close' }))
  expect(container.querySelector('canvas')).toHaveFocus()
})
it('pulls the card up and down, and back down for the next animal', async () => {
  const view = render(page())
  fireEvent.click(await screen.findByRole('button', { name: 'Read more' }))
  expect(screen.getByRole('main')).toHaveClass('tall')
  fireEvent.click(screen.getByRole('button', { name: 'Show the map' }))
  expect(screen.getByRole('main')).not.toHaveClass('tall')
  fireEvent.click(screen.getByRole('button', { name: 'Read more' }))
  path = '/animals/orca/'
  view.rerender(page(orca))
  await waitFor(() => expect(screen.getByRole('main')).not.toHaveClass('tall'))
})
it('does not reopen old records on coming back to an animal', async () => {
  const view = render(page())
  await waitFor(() => expect(globe?.species.slug).toBe('tiger'))
  act(() => globe.onPick({ lng: 80, lat: 20, km: 9 }))
  await screen.findByText('India')
  view.rerender(page(orca))
  await waitFor(() => expect(globe?.species.slug).toBe('orca'))
  view.rerender(page(tiger))
  await waitFor(() => expect(globe?.species.slug).toBe('tiger'))
  expect(screen.queryByRole('dialog')).toBeNull()
})
it('closes the records when the list opens', async () => {
  render(page())
  await waitFor(() => expect(globe?.species.slug).toBe('tiger'))
  act(() => globe.onPick({ lng: 80, lat: 20, km: 9 }))
  await screen.findByRole('dialog')
  fireEvent.click(screen.getByRole('button', { name: 'All animals' }))
  expect(screen.queryByRole('dialog')).toBeNull()
})
it('brings back a missing count on retry', async () => {
  const works = fetch
  vi.stubGlobal(
    'fetch',
    vi.fn(async () => new Response('{}', { status: 503 })),
  )
  render(page())
  await waitFor(() => expect(globe?.species.slug).toBe('tiger'))
  act(() => globe.onState({ gbif: 'down', obis: 'loading' }))
  vi.stubGlobal('fetch', works)
  fireEvent.click(screen.getByRole('button', { name: 'Try again' }))
  await screen.findByText('GBIF: 5 records')
})
it('retries the globe', async () => {
  render(page())
  await waitFor(() => expect(globe?.species.slug).toBe('tiger'))
  act(() => globe.onState({ gbif: 'down', obis: 'loading' }))
  fireEvent.click(screen.getByRole('button', { name: 'Try again' }))
  expect(globe.retry).toBe(1)
})
it('asks only about the link’s years, never the default ones first', async () => {
  window.history.replaceState(null, '', '/animals/tiger/?y=2018-2020')
  render(page())
  await screen.findByText('GBIF: 5 records')
  expect(asked()).toHaveLength(1)
  expect(asked()[0]).toContain('year=2018%2C2020')
})
it('says when there are no records, once the map has looked too', async () => {
  vi.stubGlobal(
    'fetch',
    vi.fn(async () => new Response(JSON.stringify({ count: 0, total: 0 }))),
  )
  render(page())
  await screen.findByText('GBIF: 0 records')
  expect(screen.queryByText('No sightings for these dates.')).toBeNull()
  act(() => globe.onState({ gbif: 'ready', obis: 'loading' }))
  fireEvent.click(screen.getByRole('button', { name: 'Show all years' }))
  await waitFor(() => expect(globe.filter.years).toEqual([FIRST_YEAR, LAST_YEAR]))
})
it('drops the last animal’s counts while the next one’s load', async () => {
  const view = render(page())
  await screen.findByText('GBIF: 5 records')
  vi.stubGlobal(
    'fetch',
    vi.fn(() => new Promise(() => {})),
  )
  view.rerender(page(orca))
  expect(screen.queryByText('GBIF: 5 records')).toBeNull()
})
it('switches the habitat map, keeps it in the link, and does not count the records again', async () => {
  render(page())
  await screen.findByText('GBIF: 5 records')
  expect(globe.habitat).toEqual({ kind: 'range', id: 101 })
  const times = asked().length
  fireEvent.click(screen.getByRole('radio', { name: 'Modelled habitat' }))
  await waitFor(() => expect(globe.habitat).toEqual({ kind: 'model', id: 102 }))
  expect(window.location.search).toBe('?h=model')
  expect(asked()).toHaveLength(times)
})
it('opens with the habitat map in the link', async () => {
  window.history.replaceState(null, '', '/animals/tiger/?h=off')
  render(page())
  await waitFor(() => expect(globe?.species.slug).toBe('tiger'))
  await waitFor(() => expect(globe.habitat).toBeNull())
})
