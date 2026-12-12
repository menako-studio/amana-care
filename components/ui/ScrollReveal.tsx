'use client'

import { useRef, useEffect, useState, ReactNode } from 'react'

interface ScrollRevealProps {
  children: ReactNode
  direction?: 'up' | 'down' | 'left' | 'right' | 'none'
  /** Extra delay in ms, capped so a reveal never makes someone wait. */
  delay?: number
  duration?: number
  className?: string
  threshold?: number
  once?: boolean
}

const DISTANCE = 20
const MAX_DELAY = 160
const STAGGER_STEP = 70
const BATCH_WINDOW_MS = 60

// Elements that cross the viewport edge in the same moment form one batch and
// are staggered in order; an element that appears on its own never waits.
let batchStart = 0
let batchIndex = 0

function nextBatchDelay() {
  const now = performance.now()
  if (now - batchStart > BATCH_WINDOW_MS) {
    batchStart = now
    batchIndex = 0
  }
  return Math.min(batchIndex++ * STAGGER_STEP, MAX_DELAY)
}

type Phase = 'shown' | 'hidden' | 'revealed'

export default function ScrollReveal({
  children,
  direction = 'up',
  delay = 0,
  duration = 500,
  className = '',
  threshold = 0.1,
  once = true,
}: ScrollRevealProps) {
  const ref = useRef<HTMLDivElement>(null)
  // 'shown' is what the server renders, so content is visible without JS and
  // before hydration. It only becomes 'hidden' once we know the element is
  // below the fold and the visitor accepts motion.
  const [phase, setPhase] = useState<Phase>('shown')
  const [stagger, setStagger] = useState(0)

  useEffect(() => {
    const el = ref.current
    if (!el) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

    const rect = el.getBoundingClientRect()
    const belowFold = rect.top > window.innerHeight - 50
    if (!belowFold) return

    // Deferred a frame so the hide is a normal render, not a sync setState in effect.
    const raf = requestAnimationFrame(() => setPhase('hidden'))

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setStagger(nextBatchDelay())
          setPhase('revealed')
          if (once) observer.unobserve(el)
        } else if (!once) {
          setPhase('hidden')
        }
      },
      { threshold, rootMargin: '0px 0px -50px 0px' }
    )
    observer.observe(el)

    return () => {
      cancelAnimationFrame(raf)
      observer.disconnect()
    }
  }, [threshold, once])

  const offset: Record<string, string> = {
    up: `translateY(${DISTANCE}px)`,
    down: `translateY(-${DISTANCE}px)`,
    left: `translateX(${DISTANCE}px)`,
    right: `translateX(-${DISTANCE}px)`,
    none: 'none',
  }

  const hidden = phase === 'hidden'
  const style: React.CSSProperties = {
    opacity: hidden ? 0 : 1,
    transform: hidden ? offset[direction] : 'none',
    // Transition only while revealing, and never keep a GPU layer afterwards.
    transition:
      phase === 'revealed'
        ? `opacity ${duration}ms var(--ease-out) ${Math.min(delay, MAX_DELAY) + stagger}ms, transform ${duration}ms var(--ease-out) ${Math.min(delay, MAX_DELAY) + stagger}ms`
        : 'none',
    willChange: hidden ? 'opacity, transform' : undefined,
  }

  return (
    <div ref={ref} style={style} className={className}>
      {children}
    </div>
  )
}
