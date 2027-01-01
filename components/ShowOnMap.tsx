'use client'
import { useEffect } from 'react'
import type { MapSpecies } from '@/lib/types'
import { useAtlas } from './atlasContext'

/** A page's word to the globe around it: show this animal. */
export function ShowOnMap({ species, home }: { species: MapSpecies; home: boolean }) {
  const { show } = useAtlas()
  useEffect(() => show({ species, home }), [show, species, home])
  return null
}
