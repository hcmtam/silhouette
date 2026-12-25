import { fireEvent, render, screen } from '@testing-library/react'
import { DEFAULT_FILTER } from '@/lib/filters'
import { MapControls } from './MapControls'

const open = (props: Partial<Parameters<typeof MapControls>[0]> = {}) => {
  const onChange = vi.fn()
  render(<MapControls filter={DEFAULT_FILTER} hasObis={false} onChange={onChange} {...props} />)
  return onChange
}

it('keeps the first year at or before the last', () => {
  const onChange = open({ filter: { ...DEFAULT_FILTER, years: [2015, 2020] } })
  fireEvent.change(screen.getByLabelText('From year'), { target: { value: '2024' } })
  expect(onChange).toHaveBeenLastCalledWith({ ...DEFAULT_FILTER, years: [2020, 2020] })
  fireEvent.change(screen.getByLabelText('To year'), { target: { value: '2001' } })
  expect(onChange).toHaveBeenLastCalledWith({ ...DEFAULT_FILTER, years: [2015, 2015] })
})
it('picks a month, and all year', () => {
  const onChange = open()
  fireEvent.change(screen.getByLabelText('Month'), { target: { value: '7' } })
  expect(onChange).toHaveBeenLastCalledWith({ ...DEFAULT_FILTER, month: 7 })
  fireEvent.change(screen.getByLabelText('Month'), { target: { value: '' } })
  expect(onChange).toHaveBeenLastCalledWith(DEFAULT_FILTER)
})
it('offers sources only for sea animals', () => {
  open()
  expect(screen.queryByRole('radio')).toBeNull()
})
it('switches the source', () => {
  const onChange = open({ hasObis: true })
  expect(screen.getByRole('radio', { name: 'Both' })).toBeChecked()
  fireEvent.click(screen.getByRole('radio', { name: 'OBIS' }))
  expect(onChange).toHaveBeenLastCalledWith({ ...DEFAULT_FILTER, source: 'obis' })
})
it('explains why a month shows GBIF only', () => {
  const text = "OBIS can't be filtered by month, so this shows GBIF only."
  open({ hasObis: true, filter: { ...DEFAULT_FILTER, month: 7 } })
  expect(screen.getByText(text)).toBeVisible()
})
