import type Lenis from 'lenis'

// Lets UI that locks page scroll (mobile menu, modals) pause smooth scrolling too,
// because `body { overflow: hidden }` does not stop Lenis.
let instance: Lenis | null = null

export function setLenis(next: Lenis | null) {
  instance = next
}

export function lockSmoothScroll(locked: boolean) {
  if (!instance) return
  if (locked) instance.stop()
  else instance.start()
}
