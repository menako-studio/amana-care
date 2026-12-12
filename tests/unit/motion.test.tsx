import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, screen, act } from '@testing-library/react'
import { renderToString } from 'react-dom/server'

import ScrollReveal from '@/components/ui/ScrollReveal'

class NoopObserver {
  observe() {}
  unobserve() {}
  disconnect() {}
  takeRecords() {
    return []
  }
}

function mockMatchMedia(reduce: boolean) {
  vi.stubGlobal('matchMedia', (query: string) => ({
    matches: reduce && query.includes('prefers-reduced-motion'),
    media: query,
    addEventListener: () => {},
    removeEventListener: () => {},
    addListener: () => {},
    removeListener: () => {},
    dispatchEvent: () => false,
    onchange: null,
  }))
}

describe('ScrollReveal', () => {
  beforeEach(() => {
    vi.stubGlobal('IntersectionObserver', NoopObserver)
    vi.useFakeTimers()
  })
  afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllGlobals()
  })

  it('server-renders content visible, so it shows without JavaScript', () => {
    const html = renderToString(
      <ScrollReveal>
        <h1>Judul</h1>
      </ScrollReveal>
    )
    expect(html).toContain('Judul')
    expect(html).not.toMatch(/opacity:\s*0[;"]/)
  })

  it('hides below-the-fold content until it is revealed', async () => {
    mockMatchMedia(false)
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue({
      top: 5000, bottom: 5100, left: 0, right: 100, width: 100, height: 100, x: 0, y: 5000, toJSON() {},
    })
    render(
      <ScrollReveal>
        <p>Di bawah</p>
      </ScrollReveal>
    )
    await act(async () => {
      await vi.advanceTimersByTimeAsync(50)
    })
    expect((screen.getByText('Di bawah').parentElement as HTMLElement).style.opacity).toBe('0')
  })

  it('never hides content when the visitor prefers reduced motion', async () => {
    mockMatchMedia(true)
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue({
      top: 5000, bottom: 5100, left: 0, right: 100, width: 100, height: 100, x: 0, y: 5000, toJSON() {},
    })
    render(
      <ScrollReveal>
        <p>Tetap terlihat</p>
      </ScrollReveal>
    )
    await act(async () => {
      await vi.advanceTimersByTimeAsync(50)
    })
    expect((screen.getByText('Tetap terlihat').parentElement as HTMLElement).style.opacity).toBe('1')
  })

  it('does not use a bouncy overshoot easing', () => {
    mockMatchMedia(false)
    const { container } = render(
      <ScrollReveal>
        <p>x</p>
      </ScrollReveal>
    )
    expect((container.firstChild as HTMLElement).outerHTML).not.toContain('1.56')
  })
})
