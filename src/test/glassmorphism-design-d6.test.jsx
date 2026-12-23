import { describe, expect, it } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'

const srcDir = path.resolve(import.meta.dirname, '..')
const stylesDir = path.join(srcDir, 'styles')

describe('Phase D6 Premium Glassmorphism Design & Commercial Polish', () => {
  it('defines unified glassmorphism design tokens in tokens.css', () => {
    const css = fs.readFileSync(path.join(stylesDir, 'tokens.css'), 'utf8')
    expect(css).toContain('--glass-surface:')
    expect(css).toContain('--glass-surface-strong:')
    expect(css).toContain('--glass-border:')
    expect(css).toContain('--glass-specular:')
    expect(css).toContain('--glass-blur:')
    expect(css).toContain('--glass-blur-mobile:')
  })

  it('provides dark-theme parity, reduced-transparency fallbacks, and marketplace glass cards in GlassTheme.css', () => {
    const css = fs.readFileSync(path.join(stylesDir, 'landing/GlassTheme.css'), 'utf8')
    expect(css).toContain('.gh-glass-card')
    expect(css).toContain('.gh-trust-card')
    expect(css).toContain('.gh-category-chip--active')
    expect(css).toContain('.green-hour-app[data-theme="dark"] .gh-skeleton-bar')
    expect(css).toContain('@supports not ((backdrop-filter: blur(1px)) or (-webkit-backdrop-filter: blur(1px)))')
    expect(css).toContain('prefers-reduced-transparency: reduce')
  })

  it('uses glassmorphism classes and Phase D7 animation boundaries in LandingMarketplaceSections.jsx', () => {
    const jsx = fs.readFileSync(path.join(srcDir, 'components/landing/LandingMarketplaceSections.jsx'), 'utf8')
    expect(jsx).toContain('gh-glass-card')
    expect(jsx).toContain('gh-trust-card')
    expect(jsx).toContain('gh-category-chip')
    expect(jsx).toContain('data-animate="reveal"')
    expect(jsx).toContain('data-animate-stagger')
    expect(jsx).not.toContain('bg-white/80')
  })

  it('applies cohesive glassmorphism surfaces across shopping, editorial, and auth stylesheets', () => {
    const solarCss = fs.readFileSync(path.join(stylesDir, 'solar-horizon.css'), 'utf8')
    const editorialCss = fs.readFileSync(path.join(stylesDir, 'public-editorial.css'), 'utf8')
    const authCss = fs.readFileSync(path.join(stylesDir, 'auth.css'), 'utf8')

    expect(solarCss).toContain('var(--glass-surface-strong)')
    expect(solarCss).toContain('var(--glass-blur-mobile)')
    expect(editorialCss).toContain('.editorial-sidebar-card')
    expect(editorialCss).toContain('backdrop-filter')
    expect(authCss).toContain('.auth-main-inner')
    expect(authCss).toContain('backdrop-filter')
  })

  it('removes demo marketplace release wording from SiteFooter.jsx', () => {
    const footerJsx = fs.readFileSync(path.join(srcDir, 'components/shared/SiteFooter.jsx'), 'utf8')
    expect(footerJsx).not.toContain('Demo marketplace release')
    expect(footerJsx).not.toContain('Renewable Energy Marketplace Demo')
    expect(footerJsx).toContain('Verified Multi-Vendor Marketplace')
  })

  it('enforces Phase D6.1 landing page alignment, compact cards, deduplication, and clean labels', () => {
    const landingSections = fs.readFileSync(path.join(srcDir, 'components/landing/LandingMarketplaceSections.jsx'), 'utf8')
    const productCard = fs.readFileSync(path.join(srcDir, 'components/shop/ProductCard.jsx'), 'utf8')
    const landingFooter = fs.readFileSync(path.join(srcDir, 'components/landing/Footer.jsx'), 'utf8')
    const glassTheme = fs.readFileSync(path.join(stylesDir, 'landing/GlassTheme.css'), 'utf8')

    expect(landingSections).not.toContain('Latest Approved Hardware')
    expect(landingSections).not.toContain('Marketplace Categories')
    expect(landingSections).not.toContain('Verified Marketplace')
    expect(landingSections).not.toContain('Platform Safeguards')
    expect(landingSections).toContain('gh-landing-container')
    expect(landingSections).toContain('HorizontalProductRow')
    expect(landingSections).toContain('variant="compact"')
    expect(landingSections).toContain('excludeIds: activeExcludeIds')
    expect(landingSections).not.toContain('nonDuplicate.length > 0 ? nonDuplicate.slice(0, 8) : raw.slice(0, 8)')

    expect(productCard).toContain("variant = 'default'")
    expect(productCard).toContain('product-card--compact')
    expect(productCard).toContain('product-card-footer')

    expect(landingFooter).not.toContain('#projects')
    expect(landingFooter).not.toContain('Our Projects')

    expect(glassTheme).toContain('.gh-product-row')
    expect(glassTheme).toContain('.gh-carousel-btn')
    expect(glassTheme).toContain('.product-card-footer')
  })
})
