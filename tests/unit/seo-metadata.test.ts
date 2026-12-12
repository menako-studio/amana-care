import { describe, it, expect } from 'vitest'
import type { Metadata } from 'next'
import { metadata as home } from '@/app/page'
import { metadata as tentangKami } from '@/app/tentang-kami/page'
import { metadata as layanan } from '@/app/layanan/page'
import { metadata as fasilitas } from '@/app/fasilitas/page'
import { metadata as galeri } from '@/app/galeri/page'
import { metadata as kontak } from '@/app/kontak/page'

// Next.js replaces (does not merge) a parent's `openGraph` object when a page
// defines its own, so every page must carry the share image itself.
const pages: Record<string, Metadata> = {
  '/': home,
  '/tentang-kami': tentangKami,
  '/layanan': layanan,
  '/fasilitas': fasilitas,
  '/galeri': galeri,
  '/kontak': kontak,
}

const titleText = (m: Metadata) => {
  const t = m.title
  if (typeof t === 'string') return t
  if (t && typeof t === 'object' && 'absolute' in t) return t.absolute
  return undefined
}

describe.each(Object.entries(pages))('metadata %s', (path, meta) => {
  it('includes an Open Graph image', () => {
    const images = meta.openGraph?.images
    const list = Array.isArray(images) ? images : images ? [images] : []
    expect(list.length).toBeGreaterThan(0)
  })

  it('keeps site name and locale in Open Graph', () => {
    expect(meta.openGraph).toMatchObject({ siteName: 'Amana Care', locale: 'id_ID' })
  })

  it('uses the page title for Twitter, with an image', () => {
    expect(meta.twitter?.title).toBe(titleText(meta))
    const images = meta.twitter?.images
    const list = Array.isArray(images) ? images : images ? [images] : []
    expect(list.length).toBeGreaterThan(0)
  })

  it('sets a canonical URL on the www domain', () => {
    const canonical = String(meta.alternates?.canonical)
    expect(canonical.startsWith('https://www.amanacare.id')).toBe(true)
    expect(meta.openGraph?.url?.toString()).toBe(canonical)
  })
})
