import { describe, expect, it } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'

const srcDir = path.resolve(import.meta.dirname, '..')

describe('Phase D9.1.3 Dynamic Landing Banner Integration (Prepared)', () => {
  it('exposes fetchPublicLandingBanners targeting GET /api/v1/banners/landing', () => {
    const apiJs = fs.readFileSync(path.join(srcDir, 'api/banners.js'), 'utf8')
    expect(apiJs).toContain('fetchPublicLandingBanners')
    expect(apiJs).toContain('/api/v1/banners/landing')
  })

  it('integrates dynamic banners, static fallback, single/multi-slide handling, and safe targetUrl sanitization in HeroProductSlider.jsx', () => {
    const sliderJsx = fs.readFileSync(path.join(srcDir, 'components/landing/HeroProductSlider.jsx'), 'utf8')
    const heroCss = fs.readFileSync(path.join(srcDir, 'styles/landing/Hero.css'), 'utf8')

    expect(sliderJsx).toContain("queryKey: ['banners', 'landing']")
    expect(sliderJsx).toContain('staleTime: 15_000')
    expect(sliderJsx).toContain('30_000')
    expect(sliderJsx).toContain('refetchOnWindowFocus: true')
    expect(sliderJsx).toContain('HERO_SLIDES')
    expect(sliderJsx).toContain('failedImages')
    expect(sliderJsx).toContain('isSingleSlide')
    expect(sliderJsx).toContain('sanitizeBannerTargetUrl')
    expect(sliderJsx).toContain("rel=\"noopener noreferrer\"")
    expect(sliderJsx).toContain('Previous slide')
    expect(sliderJsx).toContain('Next slide')
    expect(sliderJsx).toContain('Pause slideshow')
    expect(sliderJsx).toContain('xPercent')
    expect(sliderJsx).toContain('gsap.killTweensOf')
    expect(sliderJsx).toContain('onTouchStart')
    expect(sliderJsx).toContain('onTouchEnd')
    expect(heroCss).toContain('touch-action: pan-y')
    expect(sliderJsx).toContain("fetchPriority={idx === 0 || isActive ? 'high' : 'auto'}")

    expect(heroCss).toContain('.hero-slide__img--dynamic')
    expect(heroCss).toContain('object-fit: contain')
    expect(heroCss).toContain('.hero-slider__nav-btn')
    expect(heroCss).toContain('.hero-slider__pause-btn')
    expect(heroCss).toContain('.hero-slider__dots')
    expect(heroCss).not.toContain('heroSlideInLeft')
  })
})
