import { describe, expect, it } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'

const stylesDir = path.resolve(import.meta.dirname, '../styles')

describe('Phase R1 Responsive CSS Standards', () => {
  it('ensures dashboard modals constrain height for short/mobile viewports and dash-main caps ultrawide width', () => {
    const css = fs.readFileSync(path.join(stylesDir, 'dashboard.css'), 'utf8')
    expect(css).toContain('max-height: calc(100dvh - 32px)')
    expect(css).toContain('max-width: 1680px')
    expect(css).toContain('overflow-wrap: anywhere')
  })

  it('ensures landing Hero.css uses responsive grid on desktop and stacked layout on mobile without hiding news', () => {
    const css = fs.readFileSync(path.join(stylesDir, 'landing/Hero.css'), 'utf8')
    expect(css).toContain('grid-template-columns: minmax(0, 3fr) minmax(300px, 1fr)')
    expect(css).toContain('grid-template-columns: minmax(0, 1fr)')
    expect(css).not.toMatch(/\.hero-news-card\s*\{\s*display:\s*none/)
  })
})
