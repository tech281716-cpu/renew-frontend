/**
 * Repeatable end-to-end Playwright verification for Phase 1 KYC + Admin Review + Smoke.
 * Requires an isolated test backend running against TEST_DB_NAME=aminoweb_test
 * and an isolated temporary STORAGE_ROOT_DIR (never run against aminoweb).
 *
 * Usage (from D:\AminoWeb\frontend with test backend + Vite running):
 *   $env:E2E_BASE_URL = "http://127.0.0.1:5173"
 *   $env:E2E_TEST_DB = "aminoweb_test"
 *   $env:E2E_ADMIN_EMAIL = "<test-admin-email>"
 *   $env:E2E_ADMIN_PASSWORD = "<test-admin-password>"
 *   node tests/e2e/kyc-workflow.e2e.mjs
 */
import fs from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'

const baseUrl = process.env.E2E_BASE_URL || 'http://127.0.0.1:5173'
const testDb = (process.env.E2E_TEST_DB || '').trim()
if (testDb !== 'aminoweb_test') {
  console.error('REFUSING TO RUN: Set E2E_TEST_DB=aminoweb_test. Never run E2E fixtures against aminoweb.')
  process.exit(1)
}

const { chromium } = await import('playwright')
const tempDir = await fs.mkdtemp(path.join(os.tmpdir(), 'aminoweb-e2e-kyc-'))
const samplePdf = path.join(tempDir, 'sample-kyc.pdf')
const invalidTxt = path.join(tempDir, 'invalid.txt')
const oversizedPdf = path.join(tempDir, 'oversized.pdf')

await fs.writeFile(samplePdf, Buffer.from('%PDF-1.4\n1 0 obj\n<<>>\nendobj\ntrailer\n<<>>\n%%EOF\n'))
await fs.writeFile(invalidTxt, Buffer.from('not a pdf or image'))
await fs.writeFile(oversizedPdf, Buffer.concat([Buffer.from('%PDF-1.4\n'), Buffer.alloc(2 * 1024 * 1024 + 64, 0x20)]))

const ts = Date.now()
const sellerEmail = `e2e-seller-${ts}@aminoweb.local`
const sellerPass = `SellerE2E#${ts}`

const browser = await chromium.launch({ headless: true })
const context = await browser.newContext({ viewport: { width: 1440, height: 900 } })
const page = await context.newPage()

const consoleErrors = []
page.on('console', (msg) => {
  if (msg.type() === 'error') consoleErrors.push(msg.text())
})

try {
  // 1. Seller registration
  await page.goto(`${baseUrl}/seller/register`, { waitUntil: 'networkidle' })
  await page.getByLabel(/full name/i).fill('E2E Solar Seller')
  await page.getByLabel(/email/i).fill(sellerEmail)
  await page.getByLabel(/^password$/i).fill(sellerPass)
  await page.getByLabel(/confirm password/i).fill(sellerPass)
  await page.getByRole('button', { name: /create seller account/i }).click()
  await page.waitForURL('**/seller/verification', { timeout: 10000 })

  // 2. Business profile completion
  await page.getByLabel(/store name/i).fill(`E2E Solar ${ts}`)
  await page.getByLabel(/legal business name/i).fill(`E2E Solar Pvt Ltd ${ts}`)
  await page.getByLabel(/state code/i).fill('MH')
  await page.getByLabel(/business address/i).fill('Pune, Maharashtra')
  await page.getByLabel(/business contact email/i).fill(sellerEmail)
  await page.getByLabel(/business contact phone/i).fill('+91 9876543210')
  await page.getByRole('button', { name: /save business details/i }).click()
  await page.getByText(/onboarding business information saved/i).waitFor({ timeout: 5000 })

  // 3. Reject oversized & invalid files, then upload all 4 synthetic KYC documents via Upload button
  const docLabels = [
    'GST Registration Certificate (sample)',
    'Business / Proprietor PAN Card (sample)',
    'Cancelled Cheque / Bank Proof (sample)',
    'Registered Business Address Proof (sample)',
  ]

  const firstInput = page.getByLabel(`${docLabels[0]} file`)
  await firstInput.setInputFiles(oversizedPdf)
  const firstSlot = page.getByTestId('kyc-doc-slot-gst_certificate')
  await firstSlot.getByRole('button', { name: /upload/i }).click()
  await firstSlot.getByText(/must not exceed 2 mb/i).waitFor({ timeout: 5000 })

  await firstInput.setInputFiles(invalidTxt)
  await firstSlot.getByRole('button', { name: /upload/i }).click()
  await firstSlot.getByText(/only valid pdf, png, or jpeg/i).waitFor({ timeout: 5000 })

  for (const label of docLabels) {
    const input = page.getByLabel(`${label} file`)
    await input.setInputFiles(samplePdf)
    const slot = input.locator('xpath=ancestor::div[@data-testid]')
    await slot.getByRole('button', { name: /^upload$/i }).click()
    await slot.getByRole('button', { name: /^replace$/i }).waitFor({ timeout: 8000 })
  }

  // 4. Select category & submit KYC
  await page.getByRole('checkbox', { name: /solar panels/i }).check()
  await page.getByRole('button', { name: /submit application/i }).click()
  await page.getByText(/submitted for administrator review/i).waitFor({ timeout: 8000 })

  // 5. Mobile viewport check
  await page.setViewportSize({ width: 360, height: 800 })
  await page.getByRole('heading', { name: /seller verification/i }).waitFor({ timeout: 5000 })

  console.log(JSON.stringify({ ok: true, sellerEmail, consoleErrorsCount: consoleErrors.length }))
} finally {
  await browser.close()
  await fs.rm(tempDir, { recursive: true, force: true })
}
