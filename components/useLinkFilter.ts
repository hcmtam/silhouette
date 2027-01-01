import { useEffect, useState } from 'react'
import { readFilter, writeFilter, type MapFilter } from '@/lib/filters'
import { readHabitat, type HabitatChoice } from '@/lib/habitat'

/** The map's filter and habitat map, kept in the page's link so they can be shared. The filter is null until the link is read, which only a browser can do. */
export function useLinkFilter(path: string) {
  const [filter, setFilter] = useState<MapFilter | null>(null)
  const [habitat, setHabitat] = useState<HabitatChoice>('range')
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the page is built without knowing its link
    setFilter(readFilter(window.location.search))
    setHabitat(readHabitat(window.location.search))
  }, [])
  useEffect(() => {
    if (!filter) return
    const { pathname, hash } = window.location
    window.history.replaceState(window.history.state, '', pathname + writeFilter(filter, habitat) + hash)
  }, [filter, habitat, path])
  return { filter, setFilter, habitat, setHabitat }
}
