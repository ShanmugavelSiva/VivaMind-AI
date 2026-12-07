import { lazy, Suspense } from 'react'
import { Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { AuthProvider } from './context/AuthContext'
import { useAuth } from './context/useAuth'
import AppShell from './components/AppShell'
const Landing = lazy(() => import('./pages/Landing'))
const Login = lazy(() => import('./pages/Login'))
const Signup = lazy(() => import('./pages/Signup'))
const Dashboard = lazy(() => import('./pages/Dashboard'))
const UploadProject = lazy(() => import('./pages/UploadProject'))
const ProjectReview = lazy(() => import('./pages/ProjectReview'))
const VivaSetup = lazy(() => import('./pages/VivaSetup'))
const VivaSimulator = lazy(() => import('./pages/VivaSimulator'))
const VivaResult = lazy(() => import('./pages/VivaResult'))
const History = lazy(() => import('./pages/History'))
const MyProjects = lazy(() => import('./pages/MyProjects'))
const VivaPractice = lazy(() => import('./pages/VivaPractice'))
const Profile = lazy(() => import('./pages/Profile'))

function ProtectedRoute({ children }) {
  const { user, loading } = useAuth()
  const location = useLocation()
  if (loading) return <div className="route-loader">Loading your workspace...</div>
  const hasToken = Boolean(localStorage.getItem('vivamind_token'))
  return user && hasToken ? children : <Navigate to={`/login?next=${encodeURIComponent(location.pathname + location.search)}`} replace />
}

function AppRoutes() {
  return <Suspense fallback={<div className="route-loader">Loading VivaMind AI...</div>}><Routes>
    <Route path="/" element={<Landing />} />
    <Route path="/login" element={<Login />} />
    <Route path="/signup" element={<Signup />} />
    <Route element={<ProtectedRoute><AppShell /></ProtectedRoute>}>
      <Route path="/dashboard" element={<Dashboard />} />
      <Route path="/upload" element={<UploadProject />} />
      <Route path="/review/:projectId" element={<ProjectReview />} />
      <Route path="/viva/:projectId/setup" element={<VivaSetup />} />
      <Route path="/viva/:sessionId" element={<VivaSimulator />} />
      <Route path="/viva/:sessionId/result" element={<VivaResult />} />
      <Route path="/history" element={<History />} />
      <Route path="/my-projects" element={<MyProjects />} />
      <Route path="/viva-practice" element={<VivaPractice />} />
      <Route path="/profile" element={<Profile />} />
      <Route path="/settings" element={<Profile />} />
    </Route>
    <Route path="*" element={<Navigate to="/dashboard" replace />} />
  </Routes></Suspense>
}

export default function App() {
  return <AuthProvider><AppRoutes /></AuthProvider>
}
