import { createContext, useContext } from 'react'
import { DEFAULT_FILTER, type MapFilter } from '@/lib/filters'
import type { Species } from '@/lib/types'

export type Shown = { species: Species; home: boolean }
/** What a page shares with the globe around it. */
export const AtlasContext = createContext<{
  filter: MapFilter
  retry: number
  show: (s: Shown) => void
  setEmpty: (empty: boolean) => void
}>({
  filter: DEFAULT_FILTER,
  retry: 0,
  show: () => {},
  setEmpty: () => {},
})
export const useAtlas = () => useContext(AtlasContext)
