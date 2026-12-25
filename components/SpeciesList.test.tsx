import { fireEvent, render, screen } from '@testing-library/react'
import { orca, tiger, tortoise } from '@/lib/fixtures/species'
import { SpeciesList } from './SpeciesList'

const open = () => render(<SpeciesList list={[tortoise, orca, tiger]} current="tiger" />)
const names = () => screen.queryAllByRole('link').map((a) => a.textContent)

it('links to each animal with its names and status', () => {
  open()
  const link = screen.getByRole('link', { name: /Tiger/ })
  expect(link).toHaveAttribute('href', expect.stringMatching(/^\/animals\/tiger\/?$/))
  expect(link).toHaveAttribute('aria-current', 'page')
  expect(link).toHaveTextContent('Panthera tigris')
  expect(link).toHaveTextContent('Endangered')
})
it('filters as you type', () => {
  open()
  fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'galapagos' } })
  expect(names()).toHaveLength(1)
  expect(names()[0]).toContain('Galápagos tortoise')
})
it('filters by group and region', () => {
  open()
  fireEvent.change(screen.getByLabelText('Region'), { target: { value: 'pacific' } })
  expect(names()).toHaveLength(2)
  fireEvent.change(screen.getByLabelText('Group'), { target: { value: 'reptiles' } })
  expect(names()).toHaveLength(1)
})
it('says when nothing matches, and clears', () => {
  open()
  fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'zzz' } })
  expect(screen.getByText('No animals match. Try another name or clear the filters.')).toBeVisible()
  fireEvent.click(screen.getByRole('button', { name: 'Clear filters' }))
  expect(names()).toHaveLength(3)
})
