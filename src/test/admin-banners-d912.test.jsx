import { describe, expect, it } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'

const srcDir = path.resolve(import.meta.dirname, '..')

describe('Phase D9.1.2 Super Admin Banner Management UI (Prepared)', () => {
  it('registers /admin/banners under admin ProtectedRoute and AdminDashboardLayout sidebar', () => {
    const appJsx = fs.readFileSync(path.join(srcDir, 'App.jsx'), 'utf8')
    const adminLayout = fs.readFileSync(path.join(srcDir, 'layouts/Dashboard/AdminDashboardLayout.jsx'), 'utf8')

    expect(appJsx).toContain('AdminBannersPage')
    expect(appJsx).toContain('path="/admin/banners"')
    expect(appJsx).toContain('<ProtectedRoute allowedRole="admin"><AdminBannersPage /></ProtectedRoute>')

    expect(adminLayout).toContain("to: '/admin/banners'")
    expect(adminLayout).toContain("label: 'Banner Management'")
  })

  it('integrates all documented backend banner endpoints in api/banners.js without manual Content-Type on FormData', () => {
    const apiJs = fs.readFileSync(path.join(srcDir, 'api/banners.js'), 'utf8')

    expect(apiJs).toContain('/api/v1/admin/banners')
    expect(apiJs).toContain('/api/v1/admin/banners/reorder')
    expect(apiJs).toContain('/activate')
    expect(apiJs).toContain('/deactivate')
    expect(apiJs).toContain('/image')
    expect(apiJs).not.toContain('multipart/form-data')
  })

  it('implements upload limits, object-fit: contain previews, MAX_ACTIVE_BANNERS handling, ConfirmDialog, and URL cleanup', () => {
    const pageJsx = fs.readFileSync(path.join(srcDir, 'pages/admin/AdminBannersPage.jsx'), 'utf8')
    const dashCss = fs.readFileSync(path.join(srcDir, 'styles/dashboard.css'), 'utf8')

    expect(pageJsx).toContain('MAX_ACTIVE_BANNERS_REACHED')
    expect(pageJsx).toContain('Maximum 10 active banners allowed. Deactivate an existing banner before activating another.')
    expect(pageJsx).toContain('2880 × 900 px')
    expect(pageJsx).toContain('16:5')
    expect(pageJsx).toContain('URL.revokeObjectURL')
    expect(pageJsx).toContain('ConfirmDialog')
    expect(pageJsx).toContain('reorderAdminBanners')
    expect(pageJsx).toContain('replaceAdminBannerImage')

    expect(dashCss).toContain('aspect-ratio: 16 / 5')
    expect(dashCss).toContain('object-fit: contain')
  })
})
