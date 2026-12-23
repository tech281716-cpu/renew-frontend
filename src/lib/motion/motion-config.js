export const MOTION_DURATIONS = {
  fast: 0.12,
  base: 0.18,
  slow: 0.26,
  signature: 0.52,
  heroCrossfade: 0.48,
  functional: 0.26,
  microMs: 180,
  maxGroupReveal: 0.7,
}

export const MOTION_EASINGS = {
  entrance: 'power2.out',
  signature: 'power3.out',
  smooth: 'power2.out',
  state: 'power2.inOut',
}

export const MOTION_BREAKPOINTS = {
  desktop: '(min-width: 1024px) and (prefers-reduced-motion: no-preference)',
  tablet: '(min-width: 640px) and (max-width: 1023px) and (prefers-reduced-motion: no-preference)',
  mobile: '(max-width: 639px) and (prefers-reduced-motion: no-preference)',
  reduced: '(prefers-reduced-motion: reduce)',
}

export const MOTION_DISTANCES = {
  desktop: { y: 14, stagger: 0.045 },
  tablet: { y: 10, stagger: 0.035 },
  mobile: { y: 8, stagger: 0.03 },
}

export function prefersReducedMotion() {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}
