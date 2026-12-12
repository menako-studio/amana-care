import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'

class NoopObserver {
  observe() {}
  unobserve() {}
  disconnect() {}
  takeRecords() {
    return []
  }
}
vi.stubGlobal('IntersectionObserver', NoopObserver)
vi.stubGlobal('ResizeObserver', NoopObserver)
vi.stubGlobal('matchMedia', (query: string) => ({
  matches: false,
  media: query,
  onchange: null,
  addListener: () => {},
  removeListener: () => {},
  addEventListener: () => {},
  removeEventListener: () => {},
  dispatchEvent: () => false,
}))

vi.mock('next/navigation', () => ({ usePathname: () => '/' }))
vi.mock('@/lib/analytics', () => ({
  trackCTAClick: vi.fn(),
  trackWhatsAppOpen: vi.fn(),
  trackOutboundClick: vi.fn(),
  trackContact: vi.fn(),
}))

import Navbar from '@/components/layout/Navbar'
import WhatsAppFloat from '@/components/WhatsAppFloat'
import Footer from '@/components/layout/Footer'
import TestimonialsCarousel from '@/components/home/TestimonialsCarousel'

describe('Navbar mobile menu', () => {
  it('keeps closed-menu links out of the tab order', () => {
    const { container } = render(<Navbar />)
    const menu = container.querySelector('[data-mobile-menu]') as HTMLElement
    expect(menu).not.toBeNull()
    expect(menu.hasAttribute('inert')).toBe(true)
    expect(menu.getAttribute('aria-hidden')).toBeNull()
  })

  it('makes the menu reachable once opened', () => {
    const { container } = render(<Navbar />)
    fireEvent.click(screen.getByRole('button', { name: 'Buka menu' }))
    const menu = container.querySelector('[data-mobile-menu]') as HTMLElement
    expect(menu.hasAttribute('inert')).toBe(false)
  })
})

describe('WhatsApp floating button', () => {
  it('sits inside a labelled landmark', () => {
    render(<WhatsAppFloat />)
    const link = screen.getByRole('link', { name: /WhatsApp/ })
    expect(link.closest('aside[aria-label]')).not.toBeNull()
  })
})

describe('Footer', () => {
  it('uses h2 for column titles so it never skips a level after the page h1', () => {
    render(<Footer />)
    expect(screen.getByRole('heading', { name: 'Navigasi' }).tagName).toBe('H2')
    expect(screen.queryAllByRole('heading', { level: 3 })).toHaveLength(0)
  })
})

describe('Testimonial rating', () => {
  it('exposes the star rating as a labelled image', () => {
    render(<TestimonialsCarousel />)
    const ratings = screen.getAllByRole('img', { name: /bintang dari 5/ })
    expect(ratings.length).toBeGreaterThan(0)
  })
})
