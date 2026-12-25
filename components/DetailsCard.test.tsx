import { act, render, screen } from '@testing-library/react'
import { DEFAULT_FILTER } from '@/lib/filters'
import { orca, tiger, tortoise } from '@/lib/fixtures/species'
import { DetailsCard } from './DetailsCard'

const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status })
const both = (gbif: number, obis: number) =>
  vi.fn(async (url: string) => (url.includes('gbif') ? json({ count: gbif }) : json({ total: obis })))

it('links every fact to its source, and leaves out a missing size', async () => {
  render(<DetailsCard species={tiger} filter={DEFAULT_FILTER} fetcher={both(4407, 0)} />)
  await screen.findByText('GBIF: 4,407 records')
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
  render(<DetailsCard species={{ ...tiger, photo }} filter={DEFAULT_FILTER} fetcher={both(1, 1)} />)
  expect(screen.getByRole('link', { name: 'CC BY-SA 4.0' })).toHaveAttribute(
    'href',
    'https://creativecommons.org/licenses/by-sa/4.0/',
  )
  expect(screen.getByRole('link', { name: 'CC0' })).toHaveAttribute('href', 'https://creativecommons.org/publicdomain/zero/1.0/')
  expect(screen.getByText(/^Photo:/)).toHaveTextContent(/cropped/)
})
it('links a status to its own source when it has one', () => {
  const status = { ...tiger.status, source: 'one' }
  render(<DetailsCard species={{ ...tiger, status }} filter={DEFAULT_FILTER} fetcher={both(1, 1)} />)
  expect(screen.getByRole('link', { name: 'IUCN Red List' })).toHaveAttribute('href', 'https://example.org/one')
})
it('counts GBIF and OBIS apart', async () => {
  const { container } = render(<DetailsCard species={orca} filter={DEFAULT_FILTER} fetcher={both(31683, 20000)} />)
  await screen.findByText('GBIF: 31,683 records')
  await screen.findByText('OBIS: 20,000 records')
  expect(container).not.toHaveTextContent('51,683')
  expect(screen.getByText('Moves with the seasons')).toBeVisible()
  expect(screen.getByRole('link', { name: 'Follow orcas in Fin' })).toHaveAttribute('href', 'https://hcmtam.github.io/fin/')
})
it('does not ask OBIS about a month', async () => {
  const fetcher = both(10, 20)
  render(<DetailsCard species={orca} filter={{ ...DEFAULT_FILTER, month: 7 }} fetcher={fetcher} />)
  await screen.findByText('GBIF: 10 records')
  expect(screen.queryByText(/OBIS:/)).toBeNull()
  expect(fetcher).toHaveBeenCalledTimes(1)
})
it('says when records are few', async () => {
  render(<DetailsCard species={tiger} filter={DEFAULT_FILTER} fetcher={both(1, 0)} />)
  await screen.findByText('GBIF: 1 record')
  expect(screen.getByText('Few public records.')).toBeVisible()
})
it('leaves out only the count that failed', async () => {
  const fetcher = vi.fn(async (url: string) => (url.includes('gbif') ? json({}, 500) : json({ total: 7 })))
  render(<DetailsCard species={orca} filter={DEFAULT_FILTER} fetcher={fetcher} />)
  await screen.findByText('OBIS: 7 records')
  expect(screen.queryByText(/GBIF:/)).toBeNull()
})
it('names the relative its silhouette shows', () => {
  render(
    <DetailsCard
      species={{ ...tortoise, silhouette: { ...tortoise.silhouette, of: 'Pinta tortoise' } }}
      filter={DEFAULT_FILTER}
      fetcher={both(1, 1)}
    />,
  )
  expect(screen.getByText(/shows a close relative: Pinta tortoise/)).toBeInTheDocument()
})
it('never shows one animal’s late answer under another', async () => {
  let answerTiger: (r: Response) => void = () => {}
  const fetcher = vi.fn((url: string) =>
    url.includes(String(tiger.gbifKey)) ? new Promise<Response>((r) => (answerTiger = r)) : both(5, 6)(url),
  )
  const view = render(<DetailsCard species={tiger} filter={DEFAULT_FILTER} fetcher={fetcher} />)
  view.rerender(<DetailsCard species={orca} filter={DEFAULT_FILTER} fetcher={fetcher} />)
  await screen.findByText('GBIF: 5 records')
  await act(async () => answerTiger(json({ count: 999 })))
  expect(screen.queryByText(/999/)).toBeNull()
  expect(screen.getByText('GBIF: 5 records')).toBeVisible()
})
it.each([
  [0, 0, true],
  [0, 3, false],
])('with %i GBIF and %i OBIS records, tells the map whether it is empty', async (gbif, obis, empty) => {
  const onEmpty = vi.fn()
  render(<DetailsCard species={orca} filter={DEFAULT_FILTER} fetcher={both(gbif, obis)} onEmpty={onEmpty} />)
  await screen.findByText(/^OBIS:/)
  await screen.findByText(/^GBIF:/)
  expect(onEmpty).toHaveBeenLastCalledWith(empty)
})
