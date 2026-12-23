import { describe, expect, it } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'

const srcDir = path.resolve(import.meta.dirname, '..')

describe('Phase D7 GSAP Motion Engineering & E-Commerce Polish', () => {
  it('defines centralized GSAP setup, motion config, and reduced-motion section reveal hook', () => {
    const motionConfig = fs.readFileSync(path.join(srcDir, 'lib/motion/motion-config.js'), 'utf8')
    const gsapSetup = fs.readFileSync(path.join(srcDir, 'lib/motion/gsap-setup.js'), 'utf8')
    const sectionReveal = fs.readFileSync(path.join(srcDir, 'hooks/useSectionReveal.js'), 'utf8')

    expect(motionConfig).toContain('MOTION_DURATIONS')
    expect(motionConfig).toContain('MOTION_EASINGS')
    expect(motionConfig).toContain('prefers-reduced-motion: reduce')

    expect(gsapSetup).toContain('gsap.registerPlugin(ScrollTrigger)')
    expect(gsapSetup).toContain("from '@gsap/react'")

    expect(sectionReveal).toContain('gsap.matchMedia()')
    expect(sectionReveal).toContain('once: true')
    expect(sectionReveal).toContain('mm.revert()')
  })

  it('wires GSAP hero crossfade and page-visibility pause without delaying initial LCP slide', () => {
    const heroSlider = fs.readFileSync(path.join(srcDir, 'components/landing/HeroProductSlider.jsx'), 'utf8')
    const landingPage = fs.readFileSync(path.join(srcDir, 'pages/public/LandingPage.jsx'), 'utf8')

    expect(heroSlider).toContain('visibilitychange')
    expect(heroSlider).toContain('useGSAP')
    expect(heroSlider).toContain('fromKey: null')
    expect(heroSlider).toContain('!transitionState.fromKey')
    expect(heroSlider).toContain("fetchPriority={idx === 0 || isActive ? 'high' : 'auto'}")
    expect(landingPage).toContain('useSectionReveal(appRef)')
  })

  it('keeps ProductCard compact spec line, stable product ID target, and reduced-motion CSS guards', () => {
    const productCard = fs.readFileSync(path.join(srcDir, 'components/shop/ProductCard.jsx'), 'utf8')
    const solarCss = fs.readFileSync(path.join(srcDir, 'styles/solar-horizon.css'), 'utf8')

    expect(productCard).toContain('product-card-spec-line')
    expect(productCard).toContain('data-product-id')
    expect(productCard).toContain('is-confirmed')

    expect(solarCss).toContain('object-fit: contain')
    expect(solarCss).toContain('@media (hover: hover) and (pointer: fine)')
    expect(solarCss).toContain('@media (prefers-reduced-motion: reduce)')
  })

  it('triggers order confirmation motion only on active backend-confirmed paid states (not refunded)', () => {
    const confirmPage = fs.readFileSync(path.join(srcDir, 'pages/buyer/BuyerOrderConfirmationPage.jsx'), 'utf8')
    const detailPage = fs.readFileSync(path.join(srcDir, 'pages/public/ProductDetailPage.jsx'), 'utf8')

    expect(confirmPage).toContain('const isRefunded = paymentState === \'refunded\'')
    expect(confirmPage).toContain("const isPaid = paymentState === 'paid' || paymentState === 'partially_refunded'")
    expect(confirmPage).toContain('if (!isPaid || prefersReducedMotion()')
    expect(detailPage).toContain('galleryImgRef')
    expect(detailPage).not.toContain('Tax-inclusive demo price')
  })
})
