import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { DEFAULT_FILTER } from '@/lib/filters'
import { orca, tiger } from '@/lib/fixtures/species'
import { AnimalPage } from './AnimalPage'
import { Atlas } from './Atlas'
import type { Globe } from './Globe'

let globe: Parameters<typeof Globe>[0]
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
  await waitFor(() => expect(globe.species).toBe(orca))
  expect(globe.turning).toBe(true)
  view.rerender(page(tiger))
  await waitFor(() => expect(globe.species).toBe(tiger))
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
  await waitFor(() => expect(globe.species).toBe(tiger))
  expect(globe.filter).toEqual(DEFAULT_FILTER)
  act(() => globe.onPick({ lng: 80, lat: 20, km: 9 }))
  await screen.findByText('India')
  view.rerender(page(orca))
  await waitFor(() => expect(screen.queryByText('India')).toBeNull())
})
it('returns focus to the map when the records close', async () => {
  const { container } = render(page())
  await waitFor(() => expect(globe.species).toBe(tiger))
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
  await waitFor(() => expect(globe.species).toBe(tiger))
  act(() => globe.onPick({ lng: 80, lat: 20, km: 9 }))
  await screen.findByText('India')
  view.rerender(page(orca))
  await waitFor(() => expect(globe.species).toBe(orca))
  view.rerender(page(tiger))
  await waitFor(() => expect(globe.species).toBe(tiger))
  expect(screen.queryByRole('dialog')).toBeNull()
})
it('closes the records when the list opens', async () => {
  render(page())
  await waitFor(() => expect(globe.species).toBe(tiger))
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
  await waitFor(() => expect(globe.species).toBe(tiger))
  act(() => globe.onState({ gbif: 'down', obis: 'loading' }))
  vi.stubGlobal('fetch', works)
  fireEvent.click(screen.getByRole('button', { name: 'Try again' }))
  await screen.findByText('GBIF: 5 records')
})
it('retries the globe', async () => {
  render(page())
  await waitFor(() => expect(globe.species).toBe(tiger))
  act(() => globe.onState({ gbif: 'down', obis: 'loading' }))
  fireEvent.click(screen.getByRole('button', { name: 'Try again' }))
  expect(globe.retry).toBe(1)
})
