import { AnimalPage } from '@/components/AnimalPage'
import { speciesBySlug } from '@/lib/species'

/** The orca opens the site. */
export default function Home() {
  return <AnimalPage species={speciesBySlug('orca')!} home />
}
