import { fireEvent, render, screen } from '@testing-library/react'
import { DEFAULT_FILTER, FIRST_YEAR, LAST_YEAR } from '@/lib/filters'
import { orca, tiger } from '@/lib/fixtures/species'
import { MapMessage } from './MapMessage'

const base = { species: orca, filter: DEFAULT_FILTER, onRetry: vi.fn() }

it.each([
  [{ gbif: 'ready', obis: 'down' }, "OBIS isn't answering. Showing GBIF only."],
  [{ gbif: 'down', obis: 'ready' }, "GBIF isn't answering. Showing OBIS only."],
  [{ gbif: 'down', obis: 'down' }, "Sightings can't load right now."],
] as const)('explains %o', (states, text) => {
  render(<MapMessage {...base} states={states} />)
  expect(screen.getByText(text)).toBeVisible()
})
it('offers another try', () => {
  const onRetry = vi.fn()
  render(<MapMessage {...base} species={tiger} states={{ gbif: 'down', obis: 'loading' }} onRetry={onRetry} />)
  expect(screen.getByText("Sightings can't load right now.")).toBeVisible()
  fireEvent.click(screen.getByRole('button', { name: 'Try again' }))
  expect(onRetry).toHaveBeenCalled()
})
it('says when a shown service is still loading', () => {
  const { rerender } = render(<MapMessage {...base} states={{ gbif: 'ready', obis: 'loading' }} />)
  expect(screen.getByText('Loading sightings…')).toBeVisible()
  rerender(<MapMessage {...base} species={tiger} states={{ gbif: 'ready', obis: 'loading' }} />)
  expect(screen.getByRole('status')).toBeEmptyDOMElement()
})
it('says nothing when all is well', () => {
  render(<MapMessage {...base} states={{ gbif: 'ready', obis: 'ready' }} />)
  expect(screen.getByRole('status')).toBeEmptyDOMElement()
})
it('says when no one recorded the animal in these years, and offers all years', () => {
  const onAllYears = vi.fn()
  const states = { gbif: 'ready', obis: 'ready' } as const
  const { rerender } = render(<MapMessage {...base} states={states} empty onAllYears={onAllYears} />)
  expect(screen.getByText('No sightings for these dates.')).toBeVisible()
  fireEvent.click(screen.getByRole('button', { name: 'Show all years' }))
  expect(onAllYears).toHaveBeenCalled()
  const all = { ...DEFAULT_FILTER, years: [FIRST_YEAR, LAST_YEAR] as [number, number] }
  rerender(<MapMessage {...base} filter={all} states={states} empty onAllYears={onAllYears} />)
  expect(screen.getByText('No sightings for these dates.')).toBeVisible()
  expect(screen.queryByRole('button')).toBeNull()
})
it('waits for the map before it says there is nothing', () => {
  render(<MapMessage {...base} states={{ gbif: 'loading', obis: 'ready' }} empty onAllYears={vi.fn()} />)
  expect(screen.getByText('Loading sightings…')).toBeVisible()
  expect(screen.queryByRole('button')).toBeNull()
})
