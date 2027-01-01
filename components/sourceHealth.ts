import { PATIENCE } from '@/lib/sightings'

export type SourceState = 'loading' | 'ready' | 'down'
export type SourceStates = { gbif: SourceState; obis: SourceState }
export type SourceId = keyof SourceStates
export const LOADING: SourceStates = { gbif: 'loading', obis: 'loading' }
export const isSource = (id: unknown): id is SourceId => id === 'gbif' || id === 'obis'

const FAILURES = 3

/** Works out from single map tiles whether each service answers. */
export class SourceHealth<Id extends string = SourceId> {
  private states: Record<Id, SourceState>
  private bad: Partial<Record<Id, number>> = {}
  private month = false
  private timers: Partial<Record<Id | 'all', ReturnType<typeof setTimeout>>> = {}

  /** `settled` says whether every tile now on screen has been answered. `fresh` names the services and how each begins. */
  constructor(
    private onChange: (states: Record<Id, SourceState>) => void,
    private settled: (id: Id) => boolean,
    private fresh = LOADING as Record<Id, SourceState>,
  ) {
    this.states = fresh
  }

  /** New tiles are asked for: forget what came before, and call a service down when it never answers. */
  start(ids: Id[], month: boolean) {
    this.stop()
    this.states = this.fresh
    this.bad = {}
    this.month = month
    this.onChange(this.states)
    this.timers.all = setTimeout(() => {
      for (const id of ids) if (this.states[id] === 'loading') this.set(id, 'down')
    }, PATIENCE)
  }

  loaded(id: Id) {
    this.bad[id] = 0
    this.set(id, 'ready')
  }

  failed(id: Id, status?: number) {
    if (id === 'gbif' && this.month && status === 400) return this.loaded(id) // how GBIF says a month tile has no records
    const bad = (this.bad[id] = (this.bad[id] ?? 0) + 1)
    if (bad >= FAILURES) return this.set(id, 'down')
    // far out there may be only one tile to fail
    clearTimeout(this.timers[id])
    this.timers[id] = setTimeout(() => {
      if (this.states[id] === 'loading' && this.settled(id)) this.set(id, 'down')
    }, 50)
  }

  stop() {
    for (const t of Object.values<ReturnType<typeof setTimeout> | undefined>(this.timers)) clearTimeout(t)
  }

  private set(id: Id, state: SourceState) {
    if (this.states[id] === state) return
    this.states = { ...this.states, [id]: state }
    this.onChange(this.states)
  }
}
