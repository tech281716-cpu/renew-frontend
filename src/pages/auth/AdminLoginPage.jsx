import { AuthLayout } from '@/layouts/Auth/AuthLayout.jsx'
import { LoginForm } from '@/components/auth/LoginForm.jsx'

export function AdminLoginPage() {
  return (
    <AuthLayout
      eyebrow="Administration"
      title="Super Admin Sign In"
      subtitle="Restricted operational access for seller verification, catalogue moderation, and platform oversight."
      portalBadge="Super Admin"
      asideTitle="Platform governance and operational oversight."
      asideBody="Administrator accounts are provisioned exclusively via protected CLI. Public administrator registration is disabled."
    >
      <LoginForm
        portal="admin"
        submitLabel="Sign in to admin console"
      />
    </AuthLayout>
  )
}
