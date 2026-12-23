import { gsap, ScrollTrigger, useGSAP } from '@/lib/motion/gsap-setup.js'
import {
  MOTION_BREAKPOINTS,
  MOTION_DISTANCES,
  MOTION_DURATIONS,
  MOTION_EASINGS,
} from '@/lib/motion/motion-config.js'

/**
 * Applies restrained, one-time scroll reveals to [data-animate="reveal"] sections
 * and optional [data-animate-stagger] child groups within containerRef.
 * Elements default to visible; reveals trigger onEnter and settle to clearProps.
 * Scoped to containerRef and automatically reverted by useGSAP + gsap.matchMedia.
 */
export function useSectionReveal(containerRef) {
  useGSAP(
    () => {
      const root = containerRef?.current
      if (!root) return undefined

      const mm = gsap.matchMedia()

      const revealWithConfig = (distanceY, baseStagger) => {
        const sections = gsap.utils.toArray('[data-animate="reveal"]', root)
        sections.forEach((section) => {
          ScrollTrigger.create({
            trigger: section,
            start: 'top 88%',
            once: true,
            onEnter: () => {
              gsap.fromTo(
                section,
                { opacity: 0.15, y: distanceY },
                {
                  opacity: 1,
                  y: 0,
                  duration: MOTION_DURATIONS.signature,
                  ease: MOTION_EASINGS.entrance,
                  clearProps: 'transform,opacity',
                },
              )
            },
          })

          const staggerGroup = section.querySelector('[data-animate-stagger]')
          if (staggerGroup && staggerGroup.children.length > 0) {
            const children = Array.from(staggerGroup.children)
            const stagger = Math.min(baseStagger, 0.35 / Math.max(children.length, 1))
            ScrollTrigger.create({
              trigger: staggerGroup,
              start: 'top 90%',
              once: true,
              onEnter: () => {
                gsap.fromTo(
                  children,
                  { opacity: 0.15, y: Math.max(6, distanceY - 4) },
                  {
                    opacity: 1,
                    y: 0,
                    duration: MOTION_DURATIONS.functional,
                    stagger,
                    ease: MOTION_EASINGS.entrance,
                    clearProps: 'transform,opacity',
                  },
                )
              },
            })
          }
        })
      }

      mm.add(MOTION_BREAKPOINTS.desktop, () => {
        revealWithConfig(MOTION_DISTANCES.desktop.y, MOTION_DISTANCES.desktop.stagger)
      })

      mm.add(MOTION_BREAKPOINTS.tablet, () => {
        revealWithConfig(MOTION_DISTANCES.tablet.y, MOTION_DISTANCES.tablet.stagger)
      })

      mm.add(MOTION_BREAKPOINTS.mobile, () => {
        revealWithConfig(MOTION_DISTANCES.mobile.y, MOTION_DISTANCES.mobile.stagger)
      })

      mm.add(MOTION_BREAKPOINTS.reduced, () => {
        const targets = root.querySelectorAll('[data-animate="reveal"], [data-animate-stagger] > *')
        if (targets.length > 0) {
          gsap.set(targets, { opacity: 1, clearProps: 'transform,opacity' })
        }
      })

      const refreshTimer = window.setTimeout(() => {
        ScrollTrigger.refresh()
      }, 250)
      const fallbackTimer = window.setTimeout(() => {
        const targets = root.querySelectorAll('[data-animate="reveal"], [data-animate-stagger] > *')
        if (targets.length > 0) {
          gsap.killTweensOf(targets)
          gsap.set(targets, { opacity: 1, clearProps: 'transform,opacity' })
        }
      }, 1500)
      const onLoad = () => ScrollTrigger.refresh()
      window.addEventListener('load', onLoad, { passive: true })

      return () => {
        window.clearTimeout(refreshTimer)
        window.clearTimeout(fallbackTimer)
        window.removeEventListener('load', onLoad)
        mm.revert()
      }
    },
    { scope: containerRef }
  )
}
