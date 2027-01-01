import { PATIENCE } from '@/lib/sightings'
import { SourceHealth } from './sourceHealth'

const open = (settled = false) => {
  const onChange = vi.fn()
  return { onChange, health: new SourceHealth(onChange, () => settled) }
}
beforeEach(() => void vi.useFakeTimers())
afterEach(() => void vi.useRealTimers())

it('tells of a change only once', () => {
  const { health, onChange } = open()
  health.start(['gbif'], false)
  health.loaded('gbif')
  health.loaded('gbif')
  expect(onChange.mock.calls).toEqual([[{ gbif: 'loading', obis: 'loading' }], [{ gbif: 'ready', obis: 'loading' }]])
})
it('gives up only on the services it asked', () => {
  const { health, onChange } = open()
  health.start(['gbif'], false)
  vi.advanceTimersByTime(PATIENCE)
  expect(onChange).toHaveBeenLastCalledWith({ gbif: 'down', obis: 'loading' })
})
it('watches other services on their own', () => {
  const onChange = vi.fn()
  const health = new SourceHealth(onChange, () => false, { habitat: 'loading' })
  health.start(['habitat'], false)
  for (let i = 0; i < 3; i++) health.failed('habitat')
  expect(onChange).toHaveBeenLastCalledWith({ habitat: 'down' })
})
it('starts the wait again for new tiles', () => {
  const { health, onChange } = open()
  health.start(['gbif'], false)
  vi.advanceTimersByTime(PATIENCE - 1)
  health.start(['gbif'], false)
  vi.advanceTimersByTime(PATIENCE - 1)
  expect(onChange).toHaveBeenLastCalledWith({ gbif: 'loading', obis: 'loading' })
})
it('does not hold a tile of the last animal against the next', () => {
  const { health, onChange } = open(true)
  health.start(['gbif'], false)
  health.failed('gbif')
  health.start(['gbif'], false)
  vi.advanceTimersByTime(100)
  expect(onChange).toHaveBeenLastCalledWith({ gbif: 'loading', obis: 'loading' })
})
it('keeps quiet once stopped', () => {
  const { health, onChange } = open(true)
  health.start(['gbif', 'obis'], false)
  health.failed('gbif')
  health.stop()
  onChange.mockClear()
  vi.advanceTimersByTime(PATIENCE)
  expect(onChange).not.toHaveBeenCalled()
})
it('takes only GBIF’s 400 for a month as no records', () => {
  const { health, onChange } = open()
  health.start(['gbif', 'obis'], true)
  for (let i = 0; i < 3; i++) health.failed('obis', 400)
  health.failed('gbif', 400)
  expect(onChange).toHaveBeenLastCalledWith({ gbif: 'ready', obis: 'down' })
})
