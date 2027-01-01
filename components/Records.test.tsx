import { render, screen } from '@testing-library/react'
import { AtlasContext } from './atlasContext'
import { Records } from './Records'
import type { Counts } from './useCounts'

const open = (counts: Counts, shown = 'orca') =>
  render(
    <AtlasContext.Provider value={{ shown, counts, show: () => {} }}>
      <Records slug="orca" sensitive={false} />
    </AtlasContext.Provider>,
  )

it('counts GBIF and OBIS apart', () => {
  const { container } = open({ gbif: 31683, obis: 20000 })
  expect(screen.getByText('GBIF: 31,683 records')).toBeVisible()
  expect(screen.getByText('OBIS: 20,000 records')).toBeVisible()
  expect(container).not.toHaveTextContent('51,683')
  expect(screen.queryByText('Few public records.')).toBeNull()
})
it('says when records are few', () => {
  open({ gbif: 1, obis: null })
  expect(screen.getByText('GBIF: 1 record')).toBeVisible()
  expect(screen.getByText('Few public records.')).toBeVisible()
  expect(screen.queryByText(/OBIS:/)).toBeNull()
})
it('leaves out only the count that failed', () => {
  open({ gbif: 'failed', obis: 7 })
  expect(screen.getByText('OBIS: 7 records')).toBeVisible()
  expect(screen.queryByText(/GBIF:/)).toBeNull()
})
it('does not show another animal’s counts', () => {
  open({ gbif: 999, obis: 999 }, 'tiger')
  expect(screen.queryByText(/999/)).toBeNull()
})
