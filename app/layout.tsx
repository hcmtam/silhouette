import type { Metadata, Viewport } from 'next'
import { Atlas } from '@/components/Atlas'
import type { ListItem } from '@/lib/filters'
import { allSpecies } from '@/lib/species'
import './globals.css'

export const metadata: Metadata = {
  metadataBase: new URL(process.env.SITE_URL ?? 'http://localhost:3300'),
  title: { default: 'Silhouette: find the animal behind the shape', template: '%s · Silhouette' },
  description: 'A globe of wild animals: where people have recorded them, what they are, and how they are doing.',
}
export const viewport: Viewport = { themeColor: '#07090c' }

export default function Layout({ children }: { children: React.ReactNode }) {
  const list: ListItem[] = allSpecies().map(({ slug, commonName, scientificName, group, regions, status, silhouette }) => ({
    slug,
    commonName,
    scientificName,
    group,
    regions,
    status,
    silhouette,
  }))
  return (
    <html lang="en">
      <body>
        <Atlas list={list}>{children}</Atlas>
      </body>
    </html>
  )
}
