import { render, screen } from '@testing-library/react'
import { orca, tiger, tortoise } from '@/lib/fixtures/species'
import { DetailsCard } from './DetailsCard'

it('links every fact to its source, and leaves out a missing size', () => {
  render(<DetailsCard species={tiger} />)
  expect(screen.getAllByRole('link', { name: 'Source 1: Example' }).length).toBeGreaterThanOrEqual(4)
  expect(screen.getByRole('link', { name: 'Example: A page' })).toHaveAttribute('href', 'https://example.org/one')
  expect(screen.queryByText('Size')).toBeNull()
  expect(screen.getByText('Stays local').parentElement).toContainElement(
    screen.getAllByRole('link', { name: 'Source 1: Example' }).at(-1)!,
  )
  expect(screen.getByRole('link', { name: 'IUCN Red List' })).toHaveAttribute('href', 'https://www.gbif.org/species/5219416')
  expect(screen.getByText('Endangered')).toBeVisible()
  expect(screen.getByText(/as of July 2026/i)).toBeVisible()
  expect(screen.getByText('Locations may be blurred to protect this animal.')).toBeVisible()
  expect(screen.queryByText(/Fin/)).toBeNull()
})
it('links the licences, and says the photo is cropped', () => {
  const photo = { ...tiger.photo, licence: 'CC BY-SA 4.0' as const }
  render(<DetailsCard species={{ ...tiger, photo }} />)
  expect(screen.getByRole('link', { name: 'CC BY-SA 4.0' })).toHaveAttribute(
    'href',
    'https://creativecommons.org/licenses/by-sa/4.0/',
  )
  expect(screen.getByRole('link', { name: 'CC0' })).toHaveAttribute('href', 'https://creativecommons.org/publicdomain/zero/1.0/')
  expect(screen.getByText(/^Photo:/)).toHaveTextContent(/cropped/)
})
it('links a status to its own source when it has one', () => {
  const status = { ...tiger.status, source: 'one' }
  render(<DetailsCard species={{ ...tiger, status }} />)
  expect(screen.getByRole('link', { name: 'IUCN Red List' })).toHaveAttribute('href', 'https://example.org/one')
})
it('names the relative its silhouette shows', () => {
  render(<DetailsCard species={{ ...tortoise, silhouette: { ...tortoise.silhouette, of: 'Pinta tortoise' } }} />)
  expect(screen.getByText(/shows a close relative: Pinta tortoise/)).toBeInTheDocument()
})
it('links to an animal’s story', () => {
  render(<DetailsCard species={orca} />)
  expect(screen.getByText('Moves with the seasons')).toBeVisible()
  expect(screen.getByRole('link', { name: 'Follow orcas in Fin' })).toHaveAttribute('href', 'https://hcmtam.github.io/fin/')
})
