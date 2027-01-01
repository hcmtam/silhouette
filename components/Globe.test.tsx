import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { DEFAULT_FILTER } from '@/lib/filters'
import { orca, tiger } from '@/lib/fixtures/species'
import { Globe } from './Globe'

type Handler = (e: Record<string, unknown>) => void
const { maps, broken, FakeMap } = vi.hoisted(() => {
  const broken = { now: false }
  const maps: InstanceType<typeof FakeMap>[] = []
  class FakeMap {
    on_: Record<string, Handler[]> = {}
    sources: Record<string, unknown> = {}
    layers: string[] = []
    under: Record<string, string> = {}
    flyTo = vi.fn()
    jumpTo = vi.fn()
    remove = vi.fn()
    addControl = vi.fn()
    allLoaded = false
    canvas = document.createElement('canvas')
    constructor(public options: Record<string, unknown>) {
      if (broken.now) throw new Error('no WebGL')
      maps.push(this)
    }
    on(name: string, fn: Handler) {
      ;(this.on_[name] ??= []).push(fn)
      return this
    }
    fire(name: string, e: Record<string, unknown> = {}) {
      this.on_[name]?.forEach((fn) => fn(e))
    }
    addSource(id: string, s: unknown) {
      this.sources[id] = s
    }
    removeSource(id: string) {
      delete this.sources[id]
    }
    getSource(id: string) {
      return this.sources[id]
    }
    addLayer(l: { id: string }, before?: string) {
      if (before) this.under[l.id] = before
      this.layers.push(l.id)
    }
    removeLayer(id: string) {
      this.layers = this.layers.filter((x) => x !== id)
    }
    getLayer(id: string) {
      return this.layers.includes(id) ? {} : undefined
    }
    isSourceLoaded() {
      return this.allLoaded
    }
    getCenter() {
      return { lng: 0, lat: 0 }
    }
    project({ lng, lat }: { lng: number; lat: number }) {
      return { x: lng * 10, y: lat * 10 }
    }
    unproject([x, y]: [number, number]) {
      return { lng: x / 10, lat: y / 10 }
    }
    getCanvas() {
      return this.canvas
    }
  }
  return { maps, broken, FakeMap }
})
vi.mock('maplibre-gl', () => ({ Map: FakeMap, NavigationControl: class {}, setWorkerUrl: vi.fn() }))

const motion = (reduce: boolean) => {
  window.matchMedia = vi.fn((q: string) => ({
    matches: q.includes('min-width') || (reduce && q.includes('reduced-motion')),
  })) as unknown as typeof window.matchMedia
}
const open = async (props: Partial<Parameters<typeof Globe>[0]> = {}) => {
  const all = {
    species: tiger,
    filter: DEFAULT_FILTER,
    turning: false,
    onPick: vi.fn(),
    onState: vi.fn(),
    retry: 0,
    habitat: null,
    onHabitat: vi.fn(),
    ...props,
  }
  const view = render(<Globe {...all} />)
  await waitFor(() => expect(maps).toHaveLength(1))
  act(() => maps[0].fire('load'))
  return { ...all, ...view, map: maps[0], again: (p: Partial<typeof all>) => view.rerender(<Globe {...all} {...p} />) }
}

beforeEach(() => {
  maps.length = 0
  broken.now = false
  vi.restoreAllMocks()
  motion(false)
})

it('swaps the sightings and flies to a new animal', async () => {
  const { map, again } = await open()
  expect(Object.keys(map.sources)).toEqual(['gbif'])
  again({ species: orca })
  expect(Object.keys(map.sources).sort()).toEqual(['gbif', 'obis'])
  expect(map.flyTo).toHaveBeenLastCalledWith(expect.objectContaining({ center: orca.home.center, zoom: orca.home.zoom }))
})

it('jumps, and never turns, when motion is reduced', async () => {
  motion(true)
  const frame = vi.spyOn(window, 'requestAnimationFrame')
  const { map, again } = await open({ turning: true })
  again({ species: orca, turning: true })
  expect(map.flyTo).not.toHaveBeenCalled()
  expect(map.jumpTo).toHaveBeenCalledWith(expect.objectContaining({ center: orca.home.center }))
  expect(frame).not.toHaveBeenCalled()
})

it('calls a source down after three failures in a row', async () => {
  const { map, onState } = await open()
  const fail = () => act(() => map.fire('error', { sourceId: 'gbif' }))
  const good = () => act(() => map.fire('sourcedata', { sourceId: 'gbif', tile: { state: 'loaded' } }))
  fail()
  fail()
  good()
  fail()
  fail()
  expect(onState).toHaveBeenLastCalledWith({ gbif: 'ready', obis: 'loading' })
  fail()
  expect(onState).toHaveBeenLastCalledWith({ gbif: 'down', obis: 'loading' })
  good()
  expect(onState).toHaveBeenLastCalledWith({ gbif: 'ready', obis: 'loading' })
})

it('takes a 400 for a month tile as one with no records', async () => {
  const { map, onState } = await open({ filter: { ...DEFAULT_FILTER, month: 7 } })
  for (let i = 0; i < 4; i++) act(() => map.fire('error', { sourceId: 'gbif', error: { status: 400 } }))
  expect(onState).toHaveBeenLastCalledWith({ gbif: 'ready', obis: 'loading' })
})

it('takes a 400 for an all-year tile as a failure', async () => {
  const { map, onState } = await open()
  for (let i = 0; i < 3; i++) act(() => map.fire('error', { sourceId: 'gbif', error: { status: 400 } }))
  expect(onState).toHaveBeenLastCalledWith({ gbif: 'down', obis: 'loading' })
})

it('notices when the only tile of each service fails', async () => {
  const { map, onState } = await open({ species: orca })
  map.allLoaded = true
  act(() => map.fire('error', { sourceId: 'gbif' }))
  act(() => map.fire('error', { sourceId: 'obis' }))
  await waitFor(() => expect(onState).toHaveBeenLastCalledWith({ gbif: 'down', obis: 'down' }))
})

it('calls a source down when it never answers', async () => {
  const { onState, again } = await open()
  vi.useFakeTimers()
  again({ species: orca })
  act(() => void vi.advanceTimersByTime(20_000))
  vi.useRealTimers()
  expect(onState).toHaveBeenLastCalledWith({ gbif: 'down', obis: 'down' })
})

it('does not count one animal’s failures against the next', async () => {
  const { map, onState, again } = await open()
  const fail = () => act(() => map.fire('error', { sourceId: 'gbif' }))
  fail()
  fail()
  again({ species: orca })
  fail()
  expect(onState).toHaveBeenLastCalledWith({ gbif: 'loading', obis: 'loading' })
})

it('calls a source down when its only tile fails', async () => {
  const { map, onState } = await open()
  map.allLoaded = true
  act(() => map.fire('error', { sourceId: 'gbif' }))
  await waitFor(() => expect(onState).toHaveBeenLastCalledWith({ gbif: 'down', obis: 'loading' }))
})

it('loads the sightings again on retry', async () => {
  const { map, onState, again } = await open()
  const before = map.sources.gbif
  again({ retry: 1 })
  expect(map.sources.gbif).not.toBe(before)
  expect(onState).toHaveBeenLastCalledWith({ gbif: 'loading', obis: 'loading' })
})

it('picks where it is clicked, and the middle on Enter', async () => {
  const { map, onPick } = await open()
  act(() => map.fire('click', { lngLat: { lng: 190, lat: 0 } }))
  expect(onPick).toHaveBeenLastCalledWith({ lng: 190, lat: 0, km: expect.closeTo(177.9, 1) }) // 16 pixels here
  map.canvas.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }))
  expect(onPick).toHaveBeenLastCalledWith({ lng: 0, lat: 0, km: expect.closeTo(177.9, 1) })
})

it('cleans up', async () => {
  const { map, unmount } = await open()
  unmount()
  expect(map.remove).toHaveBeenCalled()
})

it('says so when the globe cannot be drawn', async () => {
  broken.now = true
  render(
    <Globe
      species={tiger}
      filter={DEFAULT_FILTER}
      turning={false}
      onPick={vi.fn()}
      onState={vi.fn()}
      retry={0}
      habitat={null}
      onHabitat={vi.fn()}
    />,
  )
  expect(await screen.findByText(/The globe can’t be drawn here/)).toBeVisible()
})

it('turns once the flight is over, until it is touched', async () => {
  vi.useFakeTimers({
    shouldAdvanceTime: true,
    toFake: ['setTimeout', 'clearTimeout', 'requestAnimationFrame', 'cancelAnimationFrame'],
  })
  try {
    const { map, container } = await open({ turning: true })
    act(() => void vi.advanceTimersByTime(2000))
    expect(map.jumpTo).not.toHaveBeenCalled()
    act(() => void vi.advanceTimersByTime(1000))
    expect(map.jumpTo).toHaveBeenCalled()
    fireEvent.pointerDown(container.querySelector('.globe-map')!)
    map.jumpTo.mockClear()
    act(() => void vi.advanceTimersByTime(1000))
    expect(map.jumpTo).not.toHaveBeenCalled()
  } finally {
    vi.useRealTimers()
  }
})

describe('the habitat map', () => {
  it('goes under the coast, and leaves the sightings alone when it changes', async () => {
    const { map, again } = await open({ habitat: { kind: 'range', id: 1 } })
    expect(map.under.habitat).toBe('coast')
    const sightings = map.sources.gbif
    const before = map.sources.habitat
    again({ habitat: { kind: 'model', id: 2 } })
    expect(map.sources.habitat).not.toBe(before)
    expect(map.sources.gbif).toBe(sightings)
    again({ habitat: null })
    expect(map.sources.habitat).toBeUndefined()
    expect(map.layers).not.toContain('habitat')
  })
  it('can fail without the sightings', async () => {
    const { map, onHabitat, onState } = await open({ habitat: { kind: 'range', id: 1 } })
    for (let i = 0; i < 3; i++) act(() => map.fire('error', { sourceId: 'habitat' }))
    expect(onHabitat).toHaveBeenLastCalledWith('down')
    expect(onState).toHaveBeenLastCalledWith({ gbif: 'loading', obis: 'loading' })
  })
})
