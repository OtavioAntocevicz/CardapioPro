import { AreaRoute } from '@/components/AreaRoute'
import { ProtectedRoute } from '@/components/ProtectedRoute'
import { Spinner } from '@/components/ui/Spinner'
import { RESET_PASSWORD_PATH } from '@/config/routes'
import { AdminLayout } from '@/layouts/AdminLayout'
import { DashboardLayout } from '@/layouts/DashboardLayout'
import { PublicMenuOutlet } from '@/routes/PublicMenuOutlet'
import { lazy, Suspense } from 'react'
import { Route, Routes } from 'react-router-dom'

const LandingPage = lazy(() =>
  import('@/pages/LandingPage').then((m) => ({ default: m.LandingPage })),
)
const LoginPage = lazy(() =>
  import('@/pages/auth/LoginPage').then((m) => ({ default: m.LoginPage })),
)
const RegisterPage = lazy(() =>
  import('@/pages/auth/RegisterPage').then((m) => ({ default: m.RegisterPage })),
)
const ForgotPasswordPage = lazy(() =>
  import('@/pages/auth/ForgotPasswordPage').then((m) => ({ default: m.ForgotPasswordPage })),
)
const ResetPasswordPage = lazy(() =>
  import('@/pages/auth/ResetPasswordPage').then((m) => ({ default: m.ResetPasswordPage })),
)
const TermsPage = lazy(() =>
  import('@/pages/legal/TermsPage').then((m) => ({ default: m.TermsPage })),
)
const PrivacyPage = lazy(() =>
  import('@/pages/legal/PrivacyPage').then((m) => ({ default: m.PrivacyPage })),
)
const PlansPublicPage = lazy(() =>
  import('@/pages/PlansPublicPage').then((m) => ({ default: m.PlansPublicPage })),
)
const NotFoundPage = lazy(() =>
  import('@/pages/NotFoundPage').then((m) => ({ default: m.NotFoundPage })),
)
const DashboardOverview = lazy(() =>
  import('@/pages/dashboard/DashboardOverview').then((m) => ({ default: m.DashboardOverview })),
)
const RestaurantSettingsPage = lazy(() =>
  import('@/pages/dashboard/RestaurantSettingsPage').then((m) => ({
    default: m.RestaurantSettingsPage,
  })),
)
const CustomizationPage = lazy(() =>
  import('@/pages/dashboard/CustomizationPage').then((m) => ({ default: m.CustomizationPage })),
)
const UserPlansPage = lazy(() =>
  import('@/pages/dashboard/UserPlansPage').then((m) => ({ default: m.UserPlansPage })),
)
const SupportPage = lazy(() =>
  import('@/pages/dashboard/SupportPage').then((m) => ({ default: m.SupportPage })),
)
const CategoriesPage = lazy(() =>
  import('@/pages/dashboard/CategoriesPage').then((m) => ({ default: m.CategoriesPage })),
)
const MenusPage = lazy(() =>
  import('@/pages/dashboard/MenusPage').then((m) => ({ default: m.MenusPage })),
)
const ProductsPage = lazy(() =>
  import('@/pages/dashboard/ProductsPage').then((m) => ({ default: m.ProductsPage })),
)
const AdminOverviewPage = lazy(() =>
  import('@/pages/admin/AdminOverviewPage').then((m) => ({ default: m.AdminOverviewPage })),
)
const AdminRestaurantsPage = lazy(() =>
  import('@/pages/admin/AdminRestaurantsPage').then((m) => ({ default: m.AdminRestaurantsPage })),
)
const AdminRestaurantPage = lazy(() =>
  import('@/pages/admin/AdminRestaurantPage').then((m) => ({ default: m.AdminRestaurantPage })),
)
const AdminTicketsPage = lazy(() =>
  import('@/pages/admin/AdminTicketsPage').then((m) => ({ default: m.AdminTicketsPage })),
)
const AdminErrorsPage = lazy(() =>
  import('@/pages/admin/AdminErrorsPage').then((m) => ({ default: m.AdminErrorsPage })),
)

function RouteFallback() {
  return (
    <div className="flex min-h-[40vh] items-center justify-center bg-slate-100 dark:bg-slate-950">
      <Spinner />
    </div>
  )
}

export function AppRoutes() {
  return (
    <Suspense fallback={<RouteFallback />}>
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/recuperar-senha" element={<ForgotPasswordPage />} />
        <Route path={RESET_PASSWORD_PATH} element={<ResetPasswordPage />} />
        <Route path="/termos" element={<TermsPage />} />
        <Route path="/privacidade" element={<PrivacyPage />} />
        <Route path="/planos" element={<PlansPublicPage />} />
        <Route path="/m/:slug" element={<PublicMenuOutlet />} />

        <Route element={<ProtectedRoute />}>
          <Route element={<AreaRoute area="client" />}>
            <Route path="/app" element={<DashboardLayout />}>
              <Route index element={<DashboardOverview />} />
              <Route path="settings" element={<RestaurantSettingsPage />} />
              <Route path="personalizacao" element={<CustomizationPage />} />
              <Route path="plans" element={<UserPlansPage />} />
              <Route path="support" element={<SupportPage />} />
              <Route path="menus" element={<MenusPage />} />
              <Route path="categories" element={<CategoriesPage />} />
              <Route path="products" element={<ProductsPage />} />
            </Route>
            {/* Endereço antigo da administração: AreaRoute leva o admin para /admin. */}
            <Route path="/app/admin/*" element={<NotFoundPage />} />
          </Route>
          <Route element={<AreaRoute area="admin" />}>
            <Route path="/admin" element={<AdminLayout />}>
              <Route index element={<AdminOverviewPage />} />
              <Route path="restaurantes" element={<AdminRestaurantsPage />} />
              <Route path="restaurantes/:id" element={<AdminRestaurantPage />} />
              <Route path="chamados" element={<AdminTicketsPage />} />
              <Route path="erros" element={<AdminErrorsPage />} />
            </Route>
          </Route>
        </Route>

        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </Suspense>
  )
}
