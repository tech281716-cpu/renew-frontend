import { AuthLayout } from '@/layouts/Auth/AuthLayout.jsx'
import { LoginForm } from '@/components/auth/LoginForm.jsx'

export function BlogManagerLoginPage() {
  return (
    <AuthLayout
      eyebrow="Editorial & News"
      title="Blog Manager Sign In"
      subtitle="Dedicated portal for managing Green Hour Energy articles, newsroom updates, and landing page news."
      portalBadge="Blog Manager"
      asideTitle="Renewable energy news & editorial publishing."
      asideBody="Blog Manager accounts are provisioned by Super Admin. First-time sign-ins require updating your temporary password."
    >
      <LoginForm
        portal="blog_manager"
        submitLabel="Sign in as blog manager"
      />
    </AuthLayout>
  )
}
