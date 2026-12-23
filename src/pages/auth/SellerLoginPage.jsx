import { AuthLayout } from '@/layouts/Auth/AuthLayout.jsx'
import { LoginForm } from '@/components/auth/LoginForm.jsx'

export function SellerLoginPage() {
  return (
    <AuthLayout
      eyebrow="Seller portal"
      title="Sign in to your Seller Workspace"
      subtitle="Manage your store verification status, catalogue drafts, and fulfilment pipeline."
      portalBadge="Seller Portal"
      asideTitle="Built for verified renewable energy businesses."
      asideBody="Connect your solar panels, inverters, and storage equipment with customers across India."
    >
      <LoginForm
        portal="seller"
        submitLabel="Sign in to seller portal"
        registerLink={{
          prompt: 'Want to sell on Green Hour Energy?',
          label: 'Register your seller business',
          to: '/seller/register',
        }}
        alternatePortalLinks={[
          { label: 'Customer sign in', to: '/login' },
        ]}
      />
    </AuthLayout>
  )
}
