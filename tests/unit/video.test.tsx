import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, act } from '@testing-library/react'
import { posterFor } from '@/lib/video'
import InViewVideo from '@/components/ui/InViewVideo'

let observerCallback: IntersectionObserverCallback | null = null

class FakeObserver {
  constructor(cb: IntersectionObserverCallback) {
    observerCallback = cb
  }
  observe() {}
  unobserve() {}
  disconnect() {}
  takeRecords() {
    return []
  }
}

function setReducedMotion(reduce: boolean) {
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

describe('posterFor', () => {
  it('maps a video path to its poster frame', () => {
    expect(posterFor('/videos/amanacare-baby-first-senses.webm')).toBe(
      '/videos/posters/amanacare-baby-first-senses.jpg'
    )
  })
})

describe('InViewVideo', () => {
  let play: ReturnType<typeof vi.fn>
  let pause: ReturnType<typeof vi.fn>

  beforeEach(() => {
    observerCallback = null
    vi.stubGlobal('IntersectionObserver', FakeObserver)
    play = vi.fn(() => Promise.resolve())
    pause = vi.fn()
    HTMLMediaElement.prototype.play = play as unknown as () => Promise<void>
    HTMLMediaElement.prototype.pause = pause as unknown as () => void
  })
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('does not download or autoplay before it is visible, and shows the poster', () => {
    setReducedMotion(false)
    const { container } = render(<InViewVideo src="/videos/a.webm" poster="/videos/posters/a.jpg" />)
    const video = container.querySelector('video') as HTMLVideoElement
    expect(video.getAttribute('preload')).toBe('none')
    expect(video.getAttribute('poster')).toBe('/videos/posters/a.jpg')
    expect(video.hasAttribute('autoplay')).toBe(false)
    expect(play).not.toHaveBeenCalled()
  })

  it('plays muted when it scrolls into view and pauses when it leaves', async () => {
    setReducedMotion(false)
    const { container } = render(<InViewVideo src="/videos/a.webm" poster="/videos/posters/a.jpg" />)
    const video = container.querySelector('video') as HTMLVideoElement
    await act(async () => {
      observerCallback?.([{ isIntersecting: true, target: video } as unknown as IntersectionObserverEntry], {} as IntersectionObserver)
    })
    expect(play).toHaveBeenCalledTimes(1)
    expect(video.muted).toBe(true)
    await act(async () => {
      observerCallback?.([{ isIntersecting: false, target: video } as unknown as IntersectionObserverEntry], {} as IntersectionObserver)
    })
    expect(pause).toHaveBeenCalled()
  })

  it('never autoplays for visitors who prefer reduced motion', async () => {
    setReducedMotion(true)
    const { container } = render(<InViewVideo src="/videos/a.webm" poster="/videos/posters/a.jpg" />)
    const video = container.querySelector('video') as HTMLVideoElement
    await act(async () => {
      observerCallback?.([{ isIntersecting: true, target: video } as unknown as IntersectionObserverEntry], {} as IntersectionObserver)
    })
    expect(play).not.toHaveBeenCalled()
  })
})
