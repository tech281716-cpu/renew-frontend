import { Suspense, lazy } from 'react'
import { ArrowLeft } from 'lucide-react'
import { Link, Route, Routes } from 'react-router-dom'
import { ComparisonTray } from '@/components/comparison/ComparisonTray.jsx'
import { LandingPage } from '@/pages/public/LandingPage.jsx'
import { ProtectedRoute } from '@/routes/ProtectedRoute.jsx'

const CatalogPage = lazy(() => import('@/pages/public/CatalogPage.jsx').then((m) => ({ default: m.CatalogPage })))
const ComparePage = lazy(() => import('@/pages/public/ComparePage.jsx').then((m) => ({ default: m.ComparePage })))
const ProductDetailPage = lazy(() => import('@/pages/public/ProductDetailPage.jsx').then((m) => ({ default: m.ProductDetailPage })))
const SubsidiesPage = lazy(() => import('@/pages/public/SubsidiesPage.jsx').then((m) => ({ default: m.SubsidiesPage })))
const PublicNewsListPage = lazy(() => import('@/pages/public/PublicNewsListPage.jsx').then((m) => ({ default: m.PublicNewsListPage })))
const PublicArticleDetailPage = lazy(() => import('@/pages/public/PublicArticleDetailPage.jsx').then((m) => ({ default: m.PublicArticleDetailPage })))
const CartPage = lazy(() => import('@/pages/public/CartPage.jsx').then((m) => ({ default: m.CartPage })))
const CheckoutPage = lazy(() => import('@/pages/public/CheckoutPage.jsx').then((m) => ({ default: m.CheckoutPage })))

const BuyerLoginPage = lazy(() => import('@/pages/auth/BuyerLoginPage.jsx').then((m) => ({ default: m.BuyerLoginPage })))
const BuyerRegisterPage = lazy(() => import('@/pages/auth/BuyerRegisterPage.jsx').then((m) => ({ default: m.BuyerRegisterPage })))
const SellerLoginPage = lazy(() => import('@/pages/auth/SellerLoginPage.jsx').then((m) => ({ default: m.SellerLoginPage })))
const SellerRegisterPage = lazy(() => import('@/pages/auth/SellerRegisterPage.jsx').then((m) => ({ default: m.SellerRegisterPage })))
const VerifyEmailPage = lazy(() => import('@/pages/auth/VerifyEmailPage.jsx').then((m) => ({ default: m.VerifyEmailPage })))
const ForgotPasswordPage = lazy(() => import('@/pages/auth/ForgotPasswordPage.jsx').then((m) => ({ default: m.ForgotPasswordPage })))
const AdminLoginPage = lazy(() => import('@/pages/auth/AdminLoginPage.jsx').then((m) => ({ default: m.AdminLoginPage })))
const BuyerAccountPage = lazy(() => import('@/pages/buyer/BuyerAccountPage.jsx').then((m) => ({ default: m.BuyerAccountPage })))
const BuyerProfilePage = lazy(() => import('@/pages/buyer/BuyerProfilePage.jsx').then((m) => ({ default: m.BuyerProfilePage })))
const BuyerOrdersPage = lazy(() => import('@/pages/buyer/BuyerOrdersPage.jsx').then((m) => ({ default: m.BuyerOrdersPage })))
const BuyerOrderConfirmationPage = lazy(() => import('@/pages/buyer/BuyerOrderConfirmationPage.jsx').then((m) => ({ default: m.BuyerOrderConfirmationPage })))
const BuyerWishlistPage = lazy(() => import('@/pages/buyer/BuyerWishlistPage.jsx').then((m) => ({ default: m.BuyerWishlistPage })))
const BuyerAddressesPage = lazy(() => import('@/pages/buyer/BuyerAddressesPage.jsx').then((m) => ({ default: m.BuyerAddressesPage })))
const BuyerNotificationsPage = lazy(() => import('@/pages/buyer/BuyerNotificationsPage.jsx').then((m) => ({ default: m.BuyerNotificationsPage })))
const BuyerSecurityPage = lazy(() => import('@/pages/buyer/BuyerSecurityPage.jsx').then((m) => ({ default: m.BuyerSecurityPage })))
const SellerDashboardPage = lazy(() => import('@/pages/seller/SellerDashboardPage.jsx').then((m) => ({ default: m.SellerDashboardPage })))
const SellerProfilePage = lazy(() => import('@/pages/seller/SellerProfilePage.jsx').then((m) => ({ default: m.SellerProfilePage })))
const SellerVerificationPage = lazy(() => import('@/pages/seller/SellerVerificationPage.jsx').then((m) => ({ default: m.SellerVerificationPage })))
const SellerCategoriesPage = lazy(() => import('@/pages/seller/SellerCategoriesPage.jsx').then((m) => ({ default: m.SellerCategoriesPage })))
const SellerProductsPage = lazy(() => import('@/pages/seller/SellerProductsPage.jsx').then((m) => ({ default: m.SellerProductsPage })))
const SellerProductEditorPage = lazy(() => import('@/pages/seller/SellerProductEditorPage.jsx').then((m) => ({ default: m.SellerProductEditorPage })))
const SellerInventoryPage = lazy(() => import('@/pages/seller/SellerInventoryPage.jsx').then((m) => ({ default: m.SellerInventoryPage })))
const SellerOrdersPage = lazy(() => import('@/pages/seller/SellerOrdersPage.jsx').then((m) => ({ default: m.SellerOrdersPage })))
const SellerEarningsPage = lazy(() => import('@/pages/seller/SellerEarningsPage.jsx').then((m) => ({ default: m.SellerEarningsPage })))
const SellerNotificationsPage = lazy(() => import('@/pages/seller/SellerNotificationsPage.jsx').then((m) => ({ default: m.SellerNotificationsPage })))
const SellerSecurityPage = lazy(() => import('@/pages/seller/SellerSecurityPage.jsx').then((m) => ({ default: m.SellerSecurityPage })))
const AdminDashboardPage = lazy(() => import('@/pages/admin/AdminDashboardPage.jsx').then((m) => ({ default: m.AdminDashboardPage })))
const AdminUsersPage = lazy(() => import('@/pages/admin/AdminUsersPage.jsx').then((m) => ({ default: m.AdminUsersPage })))
const AdminSellersPage = lazy(() => import('@/pages/admin/AdminSellersPage.jsx').then((m) => ({ default: m.AdminSellersPage })))
const AdminProductsPage = lazy(() => import('@/pages/admin/AdminProductsPage.jsx').then((m) => ({ default: m.AdminProductsPage })))
const AdminProductDetailPage = lazy(() => import('@/pages/admin/AdminProductDetailPage.jsx').then((m) => ({ default: m.AdminProductDetailPage })))
const AdminCategoriesPage = lazy(() => import('@/pages/admin/AdminCategoriesPage.jsx').then((m) => ({ default: m.AdminCategoriesPage })))
const AdminCategoryRequestsPage = lazy(() => import('@/pages/admin/AdminCategoryRequestsPage.jsx').then((m) => ({ default: m.AdminCategoryRequestsPage })))
const AdminOrdersPage = lazy(() => import('@/pages/admin/AdminOrdersPage.jsx').then((m) => ({ default: m.AdminOrdersPage })))
const AdminReviewsPage = lazy(() => import('@/pages/admin/AdminReviewsPage.jsx').then((m) => ({ default: m.AdminReviewsPage })))
const AdminSubsidiesPage = lazy(() => import('@/pages/admin/AdminSubsidiesPage.jsx').then((m) => ({ default: m.AdminSubsidiesPage })))
const AdminPaymentsPage = lazy(() => import('@/pages/admin/AdminPaymentsPage.jsx').then((m) => ({ default: m.AdminPaymentsPage })))
const AdminRefundsPage = lazy(() => import('@/pages/admin/AdminRefundsPage.jsx').then((m) => ({ default: m.AdminRefundsPage })))
const AdminAuditPage = lazy(() => import('@/pages/admin/AdminAuditPage.jsx').then((m) => ({ default: m.AdminAuditPage })))
const AdminSettingsPage = lazy(() => import('@/pages/admin/AdminSettingsPage.jsx').then((m) => ({ default: m.AdminSettingsPage })))
const AdminSecurityPage = lazy(() => import('@/pages/admin/AdminSecurityPage.jsx').then((m) => ({ default: m.AdminSecurityPage })))
const AdminStaffPage = lazy(() => import('@/pages/admin/AdminStaffPage.jsx').then((m) => ({ default: m.AdminStaffPage })))
const AdminBannersPage = lazy(() => import('@/pages/admin/AdminBannersPage.jsx').then((m) => ({ default: m.AdminBannersPage })))
const AdminImageHistoryPage = lazy(() => import('@/pages/admin/AdminImageHistoryPage.jsx').then((m) => ({ default: m.AdminImageHistoryPage })))
const ImageVerifierLoginPage = lazy(() => import('@/pages/auth/ImageVerifierLoginPage.jsx').then((m) => ({ default: m.ImageVerifierLoginPage })))
const ImageVerifierDashboardPage = lazy(() => import('@/pages/imageVerifier/ImageVerifierDashboardPage.jsx').then((m) => ({ default: m.ImageVerifierDashboardPage })))
const ImageVerifierQueuePage = lazy(() => import('@/pages/imageVerifier/ImageVerifierQueuePage.jsx').then((m) => ({ default: m.ImageVerifierQueuePage })))
const ImageVerifierHistoryPage = lazy(() => import('@/pages/imageVerifier/ImageVerifierHistoryPage.jsx').then((m) => ({ default: m.ImageVerifierHistoryPage })))
const ImageVerifierSecurityPage = lazy(() => import('@/pages/imageVerifier/ImageVerifierSecurityPage.jsx').then((m) => ({ default: m.ImageVerifierSecurityPage })))
const BlogManagerLoginPage = lazy(() => import('@/pages/auth/BlogManagerLoginPage.jsx').then((m) => ({ default: m.BlogManagerLoginPage })))
const BlogManagerDashboardPage = lazy(() => import('@/pages/blogManager/BlogManagerDashboardPage.jsx').then((m) => ({ default: m.BlogManagerDashboardPage })))
const BlogManagerSecurityPage = lazy(() => import('@/pages/blogManager/BlogManagerSecurityPage.jsx').then((m) => ({ default: m.BlogManagerSecurityPage })))
const BlogPostsListPage = lazy(() => import('@/pages/blogManager/BlogPostsListPage.jsx').then((m) => ({ default: m.BlogPostsListPage })))
const BlogPostEditorPage = lazy(() => import('@/pages/blogManager/BlogPostEditorPage.jsx').then((m) => ({ default: m.BlogPostEditorPage })))
const BlogPostPreviewPage = lazy(() => import('@/pages/blogManager/BlogPostPreviewPage.jsx').then((m) => ({ default: m.BlogPostPreviewPage })))
const BlogPostHistoryPage = lazy(() => import('@/pages/blogManager/BlogPostHistoryPage.jsx').then((m) => ({ default: m.BlogPostHistoryPage })))
const BlogCategoriesPage = lazy(() => import('@/pages/blogManager/BlogCategoriesPage.jsx').then((m) => ({ default: m.BlogCategoriesPage })))
const BlogMediaLibraryPage = lazy(() => import('@/pages/blogManager/BlogMediaLibraryPage.jsx').then((m) => ({ default: m.BlogMediaLibraryPage })))
const BlogLandingNewsPage = lazy(() => import('@/pages/blogManager/BlogLandingNewsPage.jsx').then((m) => ({ default: m.BlogLandingNewsPage })))
const BlogActivityPage = lazy(() => import('@/pages/blogManager/BlogActivityPage.jsx').then((m) => ({ default: m.BlogActivityPage })))

function RouteFallback() {
  return (
    <main className="auth-guard-screen" aria-busy="true">
      <div className="auth-guard-card">
        <p className="auth-guard-status">Loading page…</p>
      </div>
    </main>
  )
}

function NotFoundPage() {
  return (
    <main className="not-found-page">
      <p className="section-eyebrow">Green Hour Energy</p>
      <h1>This page is not available.</h1>
      <Link className="button button-navy" to="/"><ArrowLeft size={16} /> Return to the homepage</Link>
    </main>
  )
}

export function App() {
  return (
    <Suspense fallback={<RouteFallback />}>
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/products" element={<CatalogPage />} />
        <Route path="/category/:slug" element={<CatalogPage />} />
        <Route path="/products/:slug" element={<ProductDetailPage />} />
        <Route path="/compare" element={<ComparePage />} />
        <Route path="/subsidies" element={<SubsidiesPage />} />
        <Route path="/news" element={<PublicNewsListPage mode="news" />} />
        <Route path="/news/:slug" element={<PublicArticleDetailPage mode="news" />} />
        <Route path="/blog" element={<PublicNewsListPage mode="blog" />} />
        <Route path="/blog/:slug" element={<PublicArticleDetailPage mode="blog" />} />
        <Route
          path="/cart"
          element={
            <ProtectedRoute allowedRole="buyer">
              <CartPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/checkout"
          element={
            <ProtectedRoute allowedRole="buyer">
              <CheckoutPage />
            </ProtectedRoute>
          }
        />
        <Route path="/login" element={<BuyerLoginPage />} />
        <Route path="/register" element={<BuyerRegisterPage />} />
        <Route path="/verify-email" element={<VerifyEmailPage />} />
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        <Route path="/seller/login" element={<SellerLoginPage />} />
        <Route path="/seller/register" element={<SellerRegisterPage />} />
        <Route path="/admin/login" element={<AdminLoginPage />} />
        <Route path="/image-verifier/login" element={<ImageVerifierLoginPage />} />
        <Route path="/blog-manager/login" element={<BlogManagerLoginPage />} />
        <Route
          path="/account"
          element={
            <ProtectedRoute allowedRole="buyer">
              <BuyerAccountPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/account/profile"
          element={
            <ProtectedRoute allowedRole="buyer">
              <BuyerProfilePage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/account/orders"
          element={
            <ProtectedRoute allowedRole="buyer">
              <BuyerOrdersPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/account/orders/:id/confirmation"
          element={
            <ProtectedRoute allowedRole="buyer">
              <BuyerOrderConfirmationPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/account/wishlist"
          element={
            <ProtectedRoute allowedRole="buyer">
              <BuyerWishlistPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/account/addresses"
          element={
            <ProtectedRoute allowedRole="buyer">
              <BuyerAddressesPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/account/notifications"
          element={
            <ProtectedRoute allowedRole="buyer">
              <BuyerNotificationsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/account/security"
          element={
            <ProtectedRoute allowedRole="buyer">
              <BuyerSecurityPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/seller/dashboard"
          element={
            <ProtectedRoute allowedRole="seller">
              <SellerDashboardPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/seller/profile"
          element={
            <ProtectedRoute allowedRole="seller">
              <SellerProfilePage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/seller/verification"
          element={
            <ProtectedRoute allowedRole="seller">
              <SellerVerificationPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/seller/categories"
          element={
            <ProtectedRoute allowedRole="seller">
              <SellerCategoriesPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/seller/products"
          element={
            <ProtectedRoute allowedRole="seller">
              <SellerProductsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/seller/products/new"
          element={
            <ProtectedRoute allowedRole="seller">
              <SellerProductEditorPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/seller/products/:id"
          element={
            <ProtectedRoute allowedRole="seller">
              <SellerProductEditorPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/seller/inventory"
          element={
            <ProtectedRoute allowedRole="seller">
              <SellerInventoryPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/seller/orders"
          element={
            <ProtectedRoute allowedRole="seller">
              <SellerOrdersPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/seller/earnings"
          element={
            <ProtectedRoute allowedRole="seller">
              <SellerEarningsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/seller/notifications"
          element={
            <ProtectedRoute allowedRole="seller">
              <SellerNotificationsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/seller/security"
          element={
            <ProtectedRoute allowedRole="seller">
              <SellerSecurityPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/dashboard"
          element={
            <ProtectedRoute allowedRole="admin">
              <AdminDashboardPage />
            </ProtectedRoute>
          }
        />
        <Route path="/admin/users" element={<ProtectedRoute allowedRole="admin"><AdminUsersPage /></ProtectedRoute>} />
        <Route path="/admin/sellers" element={<ProtectedRoute allowedRole="admin"><AdminSellersPage /></ProtectedRoute>} />
        <Route path="/admin/products" element={<ProtectedRoute allowedRole="admin"><AdminProductsPage /></ProtectedRoute>} />
        <Route path="/admin/products/:id" element={<ProtectedRoute allowedRole="admin"><AdminProductDetailPage /></ProtectedRoute>} />
        <Route path="/admin/categories" element={<ProtectedRoute allowedRole="admin"><AdminCategoriesPage /></ProtectedRoute>} />
        <Route path="/admin/category-requests" element={<ProtectedRoute allowedRole="admin"><AdminCategoryRequestsPage /></ProtectedRoute>} />
        <Route path="/admin/orders" element={<ProtectedRoute allowedRole="admin"><AdminOrdersPage /></ProtectedRoute>} />
        <Route path="/admin/reviews" element={<ProtectedRoute allowedRole="admin"><AdminReviewsPage /></ProtectedRoute>} />
        <Route path="/admin/subsidies" element={<ProtectedRoute allowedRole="admin"><AdminSubsidiesPage /></ProtectedRoute>} />
        <Route path="/admin/payments" element={<ProtectedRoute allowedRole="admin"><AdminPaymentsPage /></ProtectedRoute>} />
        <Route path="/admin/refunds" element={<ProtectedRoute allowedRole="admin"><AdminRefundsPage /></ProtectedRoute>} />
        <Route path="/admin/audit" element={<ProtectedRoute allowedRole="admin"><AdminAuditPage /></ProtectedRoute>} />
        <Route path="/admin/settings" element={<ProtectedRoute allowedRole="admin"><AdminSettingsPage /></ProtectedRoute>} />
        <Route path="/admin/staff" element={<ProtectedRoute allowedRole="admin"><AdminStaffPage /></ProtectedRoute>} />
        <Route path="/admin/banners" element={<ProtectedRoute allowedRole="admin"><AdminBannersPage /></ProtectedRoute>} />
        <Route path="/admin/image-history" element={<ProtectedRoute allowedRole="admin"><AdminImageHistoryPage /></ProtectedRoute>} />
        <Route path="/admin/blog/posts" element={<ProtectedRoute allowedRole="admin"><BlogPostsListPage scope="admin" pageTitle="Editorial Oversight" pageDescription="Inspect, publish, unpublish, archive, delete, or restore CMS articles." /></ProtectedRoute>} />
        <Route path="/admin/blog/posts/:id/preview" element={<ProtectedRoute allowedRole="admin"><BlogPostPreviewPage scope="admin" /></ProtectedRoute>} />
        <Route path="/admin/blog/posts/:id/history" element={<ProtectedRoute allowedRole="admin"><BlogPostHistoryPage scope="admin" /></ProtectedRoute>} />
        <Route path="/admin/blog/landing-news" element={<ProtectedRoute allowedRole="admin"><BlogLandingNewsPage scope="admin" /></ProtectedRoute>} />
        <Route path="/admin/blog/activity" element={<ProtectedRoute allowedRole="admin"><BlogActivityPage scope="admin" /></ProtectedRoute>} />
        <Route path="/admin/security" element={<ProtectedRoute allowedRole="admin"><AdminSecurityPage /></ProtectedRoute>} />
        <Route path="/image-verifier/dashboard" element={<ProtectedRoute allowedRole="image_verifier"><ImageVerifierDashboardPage /></ProtectedRoute>} />
        <Route path="/image-verifier/pending" element={<ProtectedRoute allowedRole="image_verifier"><ImageVerifierQueuePage statusMode="pending" /></ProtectedRoute>} />
        <Route path="/image-verifier/approved" element={<ProtectedRoute allowedRole="image_verifier"><ImageVerifierQueuePage statusMode="approved" /></ProtectedRoute>} />
        <Route path="/image-verifier/rejected" element={<ProtectedRoute allowedRole="image_verifier"><ImageVerifierQueuePage statusMode="rejected" /></ProtectedRoute>} />
        <Route path="/image-verifier/history" element={<ProtectedRoute allowedRole="image_verifier"><ImageVerifierHistoryPage /></ProtectedRoute>} />
        <Route path="/image-verifier/security" element={<ProtectedRoute allowedRole="image_verifier"><ImageVerifierSecurityPage /></ProtectedRoute>} />
        <Route path="/blog-manager/dashboard" element={<ProtectedRoute allowedRole="blog_manager"><BlogManagerDashboardPage /></ProtectedRoute>} />
        <Route path="/blog-manager/posts" element={<ProtectedRoute allowedRole="blog_manager"><BlogPostsListPage scope="blog-manager" /></ProtectedRoute>} />
        <Route path="/blog-manager/posts/new" element={<ProtectedRoute allowedRole="blog_manager"><BlogPostEditorPage /></ProtectedRoute>} />
        <Route path="/blog-manager/posts/:id/edit" element={<ProtectedRoute allowedRole="blog_manager"><BlogPostEditorPage /></ProtectedRoute>} />
        <Route path="/blog-manager/posts/:id/preview" element={<ProtectedRoute allowedRole="blog_manager"><BlogPostPreviewPage scope="blog-manager" /></ProtectedRoute>} />
        <Route path="/blog-manager/posts/:id/history" element={<ProtectedRoute allowedRole="blog_manager"><BlogPostHistoryPage scope="blog-manager" /></ProtectedRoute>} />
        <Route path="/blog-manager/drafts" element={<ProtectedRoute allowedRole="blog_manager"><BlogPostsListPage scope="blog-manager" presetStatus="draft" pageTitle="Draft Articles" pageDescription="Unpublished working drafts ready for editing and review." /></ProtectedRoute>} />
        <Route path="/blog-manager/published" element={<ProtectedRoute allowedRole="blog_manager"><BlogPostsListPage scope="blog-manager" presetStatus="published" pageTitle="Published News & Blog" pageDescription="Currently live articles across Green Hour Energy." /></ProtectedRoute>} />
        <Route path="/blog-manager/trending" element={<ProtectedRoute allowedRole="blog_manager"><BlogPostsListPage scope="blog-manager" presetTrending={true} pageTitle="Trending News" pageDescription="Editorially selected trending headlines. Trending is curated by editors, not readership counts." /></ProtectedRoute>} />
        <Route path="/blog-manager/landing-news" element={<ProtectedRoute allowedRole="blog_manager"><BlogLandingNewsPage scope="blog-manager" /></ProtectedRoute>} />
        <Route path="/blog-manager/categories" element={<ProtectedRoute allowedRole="blog_manager"><BlogCategoriesPage /></ProtectedRoute>} />
        <Route path="/blog-manager/media" element={<ProtectedRoute allowedRole="blog_manager"><BlogMediaLibraryPage /></ProtectedRoute>} />
        <Route path="/blog-manager/activity" element={<ProtectedRoute allowedRole="blog_manager"><BlogActivityPage scope="blog-manager" /></ProtectedRoute>} />
        <Route path="/blog-manager/security" element={<ProtectedRoute allowedRole="blog_manager"><BlogManagerSecurityPage /></ProtectedRoute>} />
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
      <ComparisonTray />
    </Suspense>
  )
}
