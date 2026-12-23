import { AuthLayout } from '@/layouts/Auth/AuthLayout.jsx'
import { LoginForm } from '@/components/auth/LoginForm.jsx'

export function BuyerLoginPage() {
  return (
    <AuthLayout
      eyebrow="Customer sign in"
      title="Welcome back to Green Hour Energy"
      subtitle="Sign in to manage your account, orders, and renewable energy wishlist."
      portalBadge="Customer Portal"
      asideTitle="Thoughtful energy choices, clearly connected."
      asideBody="Access your customer account, saved delivery addresses, and order tracking from one calm workspace."
    >
      <LoginForm
        portal="buyer"
        submitLabel="Sign in as customer"
        registerLink={{
          prompt: 'New to Green Hour Energy?',
          label: 'Create a customer account',
          to: '/register',
        }}
        alternatePortalLinks={[
          { label: 'Seller sign in', to: '/seller/login' },
          { label: 'Become a seller', to: '/seller/register' },
        ]}
      />
    </AuthLayout>
  )
}
