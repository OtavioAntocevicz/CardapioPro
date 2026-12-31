import { ProtectedRoute } from '@/components/ProtectedRoute'
import { Spinner } from '@/components/ui/Spinner'
import { RESET_PASSWORD_PATH } from '@/config/routes'
import { useAuthBootstrap } from '@/hooks/useAuth'
import { PublicMenuOutlet } from '@/routes/PublicMenuOutlet'
import { lazy, Suspense } from 'react'
import { Navigate, Outlet, Route, Routes } from 'react-router-dom'

const LandingPage = lazy(() =>
  import('@/pages/site/LandingPage').then((m) => ({ default: m.LandingPage })),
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
  import('@/pages/site/PlansPublicPage').then((m) => ({ default: m.PlansPublicPage })),
)
const NotFoundPage = lazy(() =>
  import('@/pages/NotFoundPage').then((m) => ({ default: m.NotFoundPage })),
)
const ExamplePage = lazy(() =>
  import('@/pages/site/ExamplePage').then((m) => ({ default: m.ExamplePage })),
)
const AreaRoute = lazy(() =>
  import('@/components/AreaRoute').then((m) => ({ default: m.AreaRoute })),
)
const DashboardLayout = lazy(() =>
  import('@/layouts/DashboardLayout').then((m) => ({ default: m.DashboardLayout })),
)
const AdminLayout = lazy(() =>
  import('@/layouts/AdminLayout').then((m) => ({ default: m.AdminLayout })),
)
const MenuPage = lazy(() =>
  import('@/pages/dashboard/MenuPage').then((m) => ({ default: m.MenuPage })),
)
const OrganizePage = lazy(() =>
  import('@/pages/dashboard/OrganizePage').then((m) => ({ default: m.OrganizePage })),
)
const RestaurantPage = lazy(() =>
  import('@/pages/dashboard/RestaurantPage').then((m) => ({ default: m.RestaurantPage })),
)
const LookPage = lazy(() =>
  import('@/pages/dashboard/LookPage').then((m) => ({ default: m.LookPage })),
)
const PlanPage = lazy(() =>
  import('@/pages/dashboard/PlanPage').then((m) => ({ default: m.PlanPage })),
)
const SupportPage = lazy(() =>
  import('@/pages/dashboard/SupportPage').then((m) => ({ default: m.SupportPage })),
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
const AdminAccountsPage = lazy(() =>
  import('@/pages/admin/AdminAccountsPage').then((m) => ({ default: m.AdminAccountsPage })),
)
const AdminSpacePage = lazy(() =>
  import('@/pages/admin/AdminSpacePage').then((m) => ({ default: m.AdminSpacePage })),
)
const AdminTicketsPage = lazy(() =>
  import('@/pages/admin/AdminTicketsPage').then((m) => ({ default: m.AdminTicketsPage })),
)
const AdminErrorsPage = lazy(() =>
  import('@/pages/admin/AdminErrorsPage').then((m) => ({ default: m.AdminErrorsPage })),
)

/** Endereços do painel antes de 2027, que podem estar salvos nos favoritos. */
const OLD_PATHS = {
  settings: '/app/restaurante',
  personalizacao: '/app/visual',
  plans: '/app/plano',
  support: '/app/suporte',
  menus: '/app/organizar',
  categories: '/app/organizar',
  products: '/app',
}

function RouteFallback() {
  return (
    <div className="flex min-h-dvh items-center justify-center">
      <Spinner />
    </div>
  )
}

/** Páginas que dependem de quem entrou. A inicial também: o link de recuperar senha pode cair nela. */
function SessionRoutes() {
  useAuthBootstrap()
  return <Outlet />
}

export function AppRoutes() {
  return (
    <Suspense fallback={<RouteFallback />}>
      <Routes>
        <Route path="/termos" element={<TermsPage />} />
        <Route path="/privacidade" element={<PrivacyPage />} />
        <Route path="/planos" element={<PlansPublicPage />} />
        <Route path="/exemplo" element={<ExamplePage />} />
        <Route path="/m/:slug" element={<PublicMenuOutlet />} />

        <Route element={<SessionRoutes />}>
          <Route path="/" element={<LandingPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/recuperar-senha" element={<ForgotPasswordPage />} />
          <Route path={RESET_PASSWORD_PATH} element={<ResetPasswordPage />} />

          <Route element={<ProtectedRoute />}>
            <Route element={<AreaRoute area="client" />}>
              <Route path="/app" element={<DashboardLayout />}>
                <Route index element={<MenuPage />} />
                <Route path="organizar" element={<OrganizePage />} />
                <Route path="restaurante" element={<RestaurantPage />} />
                <Route path="visual" element={<LookPage />} />
                <Route path="plano" element={<PlanPage />} />
                <Route path="suporte" element={<SupportPage />} />
                {Object.entries(OLD_PATHS).map(([from, to]) => (
                  <Route key={from} path={from} element={<Navigate to={to} replace />} />
                ))}
              </Route>
              {/* Endereço antigo da administração: AreaRoute leva o admin para /admin. */}
              <Route path="/app/admin/*" element={<NotFoundPage />} />
            </Route>
            <Route element={<AreaRoute area="admin" />}>
              <Route path="/admin" element={<AdminLayout />}>
                <Route index element={<AdminOverviewPage />} />
                <Route path="restaurantes" element={<AdminRestaurantsPage />} />
                <Route path="restaurantes/:id" element={<AdminRestaurantPage />} />
                <Route path="contas" element={<AdminAccountsPage />} />
                <Route path="espaco" element={<AdminSpacePage />} />
                <Route path="chamados" element={<AdminTicketsPage />} />
                <Route path="erros" element={<AdminErrorsPage />} />
              </Route>
            </Route>
          </Route>

          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Routes>
    </Suspense>
  )
}
