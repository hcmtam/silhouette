import { fireEvent, render, screen } from '@testing-library/react'
import type { Sighting } from '@/lib/sightings'
import { SightingCard, sightingDate } from './SightingCard'

const bare: Sighting = {
  id: 'gbif-1',
  source: 'gbif',
  inBoth: false,
  occurrenceId: null,
  date: null,
  country: null,
  dataset: null,
  observer: null,
  licence: null,
  photo: null,
  url: 'https://www.gbif.org/occurrence/1',
}

it('leaves out what a record lacks', () => {
  const { container } = render(<SightingCard state="done" items={[bare]} onClose={vi.fn()} onRetry={vi.fn()} />)
  expect(container).not.toHaveTextContent(/null|undefined|Invalid/)
  expect(container.querySelector('img')).toBeNull()
  expect([...container.querySelectorAll('li p')].every((p) => p.textContent)).toBe(true)
  expect(screen.getByRole('link', { name: /GBIF/ })).toHaveAttribute('href', bare.url)
})
it('shows a full record, and that it is in both', () => {
  const full: Sighting = {
    ...bare,
    inBoth: true,
    date: '2026-01-02T19:12:01',
    country: 'Canada',
    dataset: 'iNaturalist',
    observer: 'Sam',
    photo: { url: 'https://x.org/a.jpg', author: 'Sam', licence: 'CC BY 4.0' },
  }
  render(<SightingCard state="done" items={[full]} onClose={vi.fn()} onRetry={vi.fn()} />)
  for (const t of ['2 January 2026', 'Canada', 'iNaturalist', 'In GBIF and OBIS']) expect(screen.getByText(t)).toBeVisible()
  expect(screen.getByText(/Photo: Sam, CC BY 4.0/)).toBeVisible()
})
it.each([
  ['2026-01-02', '2 January 2026'],
  ['2019-07', 'July 2019'],
  ['2019', '2019'],
  ['2019-07-01/2019-07-03', '1 July 2019'],
  ['sometime', null],
  [null, null],
])('reads the date %s', (a, b) => expect(sightingDate(a)).toBe(b))
it('says when there is nothing here', () => {
  render(<SightingCard state="done" items={[]} onClose={vi.fn()} onRetry={vi.fn()} />)
  expect(screen.getByText('No records here. Try closer to a dot.')).toBeVisible()
})
it('says when it cannot load, and offers another try', () => {
  const onRetry = vi.fn()
  render(<SightingCard state="failed" items={[]} onClose={vi.fn()} onRetry={onRetry} />)
  fireEvent.click(screen.getByRole('button', { name: 'Try again' }))
  expect(onRetry).toHaveBeenCalled()
  expect(screen.getByRole('heading', { name: 'Records here' })).toHaveFocus()
  expect(screen.getByText("These records can't load right now.")).toBeVisible()
})
it('takes the focus when it opens, and says how many records it lists', () => {
  const view = render(<SightingCard state="loading" items={[]} onClose={vi.fn()} onRetry={vi.fn()} />)
  expect(screen.getByRole('heading', { name: 'Records here' })).toHaveFocus()
  view.rerender(<SightingCard state="done" items={[bare]} onClose={vi.fn()} onRetry={vi.fn()} />)
  expect(screen.getByRole('status')).toHaveTextContent('1 record listed')
})
it('closes on Escape and shows nothing when idle', () => {
  const onClose = vi.fn()
  const view = render(<SightingCard state="loading" items={[]} onClose={onClose} onRetry={vi.fn()} />)
  fireEvent.keyDown(window, { key: 'Escape' })
  expect(onClose).toHaveBeenCalledTimes(1)
  view.rerender(<SightingCard state="idle" items={[]} onClose={onClose} onRetry={vi.fn()} />)
  expect(view.container).toBeEmptyDOMElement()
})
