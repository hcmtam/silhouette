import { fireEvent, render, screen } from '@testing-library/react'
import { HabitatControl } from './HabitatControl'

const open = (props: Partial<Parameters<typeof HabitatControl>[0]> = {}) => {
  const all = {
    maps: { range: 1, model: 2 },
    choice: 'range' as const,
    state: 'ready' as const,
    onChange: vi.fn(),
    onRetry: vi.fn(),
  }
  render(<HabitatControl {...all} {...props} />)
  return all
}

it('switches between the maps', () => {
  const { onChange } = open()
  expect(screen.getByRole('radio', { name: 'Expert range' })).toBeChecked()
  fireEvent.click(screen.getByRole('radio', { name: 'Modelled habitat' }))
  expect(onChange).toHaveBeenLastCalledWith('model')
  fireEvent.click(screen.getByRole('radio', { name: 'Off' }))
  expect(onChange).toHaveBeenLastCalledWith('off')
})
it('says what the violet is, and links to its source', () => {
  open()
  expect(screen.getByText(/where experts say it lives/)).toBeVisible()
  expect(screen.getByRole('link', { name: 'iNaturalist' })).toHaveAttribute('href', 'https://www.inaturalist.org/taxa/1')
})
it('says that the model comes from sightings', () => {
  open({ choice: 'model' })
  expect(screen.getByText(/a computer estimate made from sightings/)).toBeVisible()
})
it('offers only the maps the animal has, and shows the one it falls back to', () => {
  open({ maps: { range: null, model: 2 } })
  expect(screen.queryByRole('radio', { name: 'Expert range' })).toBeNull()
  expect(screen.getByRole('radio', { name: 'Modelled habitat' })).toBeChecked()
})
it('says nothing about violet when off', () => {
  open({ choice: 'off' })
  expect(screen.queryByRole('link')).toBeNull()
})
it('says when the map cannot load, and offers another try', () => {
  const { onRetry } = open({ state: 'down' })
  expect(screen.getByText(/This map can't load right now/)).toBeVisible()
  fireEvent.click(screen.getByRole('button', { name: 'Try again' }))
  expect(onRetry).toHaveBeenCalled()
})
