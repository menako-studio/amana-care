'use client'

import { useEffect, useRef } from 'react'

interface InViewVideoProps {
  src: string
  poster: string
  className?: string
  label?: string
}

/**
 * Muted looping video that loads only when needed: no download until it nears
 * the viewport, plays while at least half of it is visible, and pauses when it
 * leaves. Visitors who prefer reduced motion get the poster and native controls.
 */
export default function InViewVideo({ src, poster, className, label }: InViewVideoProps) {
  const ref = useRef<HTMLVideoElement>(null)

  useEffect(() => {
    const video = ref.current
    if (!video) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          video.muted = true
          const attempt = video.play()
          if (attempt && typeof attempt.catch === 'function') attempt.catch(() => {})
        } else {
          video.pause()
        }
      },
      { threshold: 0.5 }
    )
    observer.observe(video)
    return () => observer.disconnect()
  }, [])

  return (
    <video
      ref={ref}
      src={src}
      poster={poster}
      className={className}
      aria-label={label}
      loop
      muted
      playsInline
      controls
      controlsList="nodownload"
      preload="none"
    />
  )
}
