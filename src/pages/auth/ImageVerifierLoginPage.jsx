import { AuthLayout } from '@/layouts/Auth/AuthLayout.jsx'
import { LoginForm } from '@/components/auth/LoginForm.jsx'

export function ImageVerifierLoginPage() {
  return (
    <AuthLayout
      eyebrow="Staff Moderation"
      title="Image Verifier Sign In"
      subtitle="Dedicated portal for reviewing product image quality, technical compliance, and visual guidelines."
      portalBadge="Image Verifier"
      asideTitle="Product image quality & compliance."
      asideBody="Image Verifier accounts are provisioned by Super Admin. First-time sign-ins require updating your temporary password."
    >
      <LoginForm
        portal="image_verifier"
        submitLabel="Sign in as image verifier"
      />
    </AuthLayout>
  )
}
