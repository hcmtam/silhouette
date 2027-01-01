import { createContext, useContext } from 'react'
import type { MapSpecies } from '@/lib/types'
import { NO_COUNTS, type Counts } from './useCounts'

export type Shown = { species: MapSpecies; home: boolean }

/** What a page shares with the globe around it. */
export const AtlasContext = createContext<{
  /** The slug of the animal on the globe. */
  shown: string | null
  counts: Counts
  show: (s: Shown) => void
}>({ shown: null, counts: NO_COUNTS, show: () => {} })
export const useAtlas = () => useContext(AtlasContext)
