import type { Metadata } from 'next'

export const SITE_URL = 'https://www.amanacare.id'
export const SITE_NAME = 'Amana Care'

export const DEFAULT_OG_IMAGE = {
  url: '/images/og-amanacare.jpg',
  width: 1200,
  height: 630,
  alt: 'Amana Care, daycare dan parents working space di Bintaro Sektor 7',
}

interface PageMetadataInput {
  title: string
  description: string
  /** Path from the site root, e.g. '/layanan'. Use '' or '/' for the home page. */
  path: string
}

/**
 * Builds a page's metadata with complete Open Graph and Twitter fields.
 *
 * Next.js replaces a parent's `openGraph` and `twitter` objects when a page
 * defines its own, so every page has to carry the share image, site name and
 * locale itself. Use this helper instead of writing those objects by hand.
 */
export function buildPageMetadata({ title, description, path }: PageMetadataInput): Metadata {
  const url = path === '/' || path === '' ? SITE_URL : `${SITE_URL}${path}`

  return {
    title: { absolute: title },
    description,
    alternates: { canonical: url },
    openGraph: {
      type: 'website',
      locale: 'id_ID',
      siteName: SITE_NAME,
      url,
      title,
      description,
      images: [DEFAULT_OG_IMAGE],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: [DEFAULT_OG_IMAGE.url],
    },
  }
}
