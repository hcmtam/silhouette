import type { Metadata } from 'next'
import Link from 'next/link'

export const metadata: Metadata = { title: 'No animal here' }

export default function NotFound() {
  return (
    <article className="details">
      <header>
        <h1>No animal here</h1>
      </header>
      <p className="summary">This page could not be found. Pick an animal from the list, or start with the orca.</p>
      <p className="summary">
        <Link href="/">Go to the orca</Link>
      </p>
    </article>
  )
}
