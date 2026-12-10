import { lazy, Suspense } from 'react'
import { BrowserRouter, Routes, Route } from 'react-router-dom'

// Route-level code splitting: each page (and its deps) loads on demand,
// so a guest opening an invitation never downloads the editor/cropper/etc.
const LandingPage = lazy(() => import('./pages/LandingPage.jsx'))
const ThemesGalleryPage = lazy(() => import('./pages/ThemesGalleryPage.jsx'))
const ThemeDetailPage = lazy(() => import('./pages/ThemeDetailPage.jsx'))
const AdatPage = lazy(() => import('./pages/AdatPage.jsx'))
const DashboardLogin = lazy(() => import('./pages/DashboardLogin.jsx'))
const DashboardRSVP = lazy(() => import('./pages/DashboardRSVP.jsx'))
const RegisterPage = lazy(() => import('./pages/RegisterPage.jsx'))
const OnboardingPage = lazy(() => import('./pages/OnboardingPage.jsx'))
const ForgotPasswordPage = lazy(() => import('./pages/ForgotPasswordPage.jsx'))
const ResetPasswordPage = lazy(() => import('./pages/ResetPasswordPage.jsx'))
const MyInvitationsPage = lazy(() => import('./pages/MyInvitationsPage.jsx'))
const EditorPage = lazy(() => import('./pages/EditorPage.jsx'))
const SendQueuePage = lazy(() => import('./pages/SendQueuePage.jsx'))
const InvitationPage = lazy(() => import('./pages/InvitationPage.jsx'))
const UsherPage = lazy(() => import('./pages/UsherPage.jsx'))
const PhotoboothPage = lazy(() => import('./pages/PhotoboothPage.jsx'))
const WelcomeScreen = lazy(() => import('./pages/WelcomeScreen.jsx'))
const BackofficeApp = lazy(() => import('./backoffice/BackofficeApp.jsx'))
const BlogPage = lazy(() => import('./pages/blog/BlogPage.jsx'))
const ArticlePage = lazy(() => import('./pages/blog/ArticlePage.jsx'))

function Loading() {
  return (
    <div style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', color: '#8a7f74', fontFamily: "system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif" }}>
      Memuat…
    </div>
  )
}

export default function App() {
  return (
    <BrowserRouter>
      <Suspense fallback={<Loading />}>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/tema" element={<ThemesGalleryPage />} />
          <Route path="/tema/adat/:adat" element={<AdatPage />} />
          <Route path="/tema/:id" element={<ThemeDetailPage />} />
          <Route path="/blog" element={<BlogPage />} />
          <Route path="/blog/:slug" element={<ArticlePage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/dashboard" element={<DashboardLogin />} />
          <Route path="/forgot-password" element={<ForgotPasswordPage />} />
          <Route path="/reset-password" element={<ResetPasswordPage />} />
          <Route path="/my" element={<MyInvitationsPage />} />
          <Route path="/onboarding" element={<OnboardingPage />} />
          <Route path="/dashboard/:slug" element={<DashboardRSVP />} />
          <Route path="/dashboard/:slug/edit" element={<EditorPage />} />
          <Route path="/dashboard/:slug/kirim" element={<SendQueuePage />} />
          <Route path="/penerima/:token" element={<UsherPage />} />
          <Route path="/penerima/:token/layar" element={<WelcomeScreen />} />
          <Route path="/backoffice/*" element={<BackofficeApp />} />
          <Route path="/:slug/photobooth" element={<PhotoboothPage />} />
          <Route path="/:slug/:code" element={<InvitationPage />} />
          <Route path="/:slug" element={<InvitationPage />} />
        </Routes>
      </Suspense>
    </BrowserRouter>
  )
}
