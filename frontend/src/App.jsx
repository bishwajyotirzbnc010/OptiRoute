import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import AppShell from './components/AppShell'
import ProtectedRoute from './components/ProtectedRoute'
import { AuthProvider } from './context/AuthContext'
import { CustomRouteProvider } from './context/CustomRouteContext'
import DashboardPage from './pages/DashboardPage'
import HotspotsPage from './pages/HotspotsPage'
import LandingPage from './pages/LandingPage'
import LoginPage from './pages/LoginPage'
import ProfilePage from './pages/ProfilePage'
import RegisterPage from './pages/RegisterPage'
import ReviewsPage from './pages/ReviewsPage'

function UpcomingLayerPage({ title, description }) {
  return (
    <AppShell title={title} subtitle={description}>
      <div className="max-w-lg rounded-xl border border-[rgba(31,27,22,0.09)] bg-[#fdfbf7] p-6">
        <p className="text-[14px] text-[#5e554a]">
          Scheduled for the next layer in this build.
        </p>
      </div>
    </AppShell>
  )
}

export default function App() {
  return (
    <AuthProvider>
      <CustomRouteProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<LandingPage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route
              path="/dashboard"
              element={
                <ProtectedRoute>
                  <DashboardPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/profile"
              element={
                <ProtectedRoute>
                  <ProfilePage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/hotspots"
              element={
                <ProtectedRoute>
                  <HotspotsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/reviews"
              element={
                <ProtectedRoute>
                  <ReviewsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/planner"
              element={
                <ProtectedRoute>
                  <UpcomingLayerPage
                    title="Plan itinerary"
                    description="Geo-temporal route optimizer and interactive map"
                  />
                </ProtectedRoute>
              }
            />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </CustomRouteProvider>
    </AuthProvider>
  )
}
