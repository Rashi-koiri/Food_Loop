import { lazy, Suspense } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { MotionConfig } from 'framer-motion';
import { AuthProvider } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import PublicLayout from './layouts/PublicLayout';
import ProtectedRoute from './components/common/ProtectedRoute';
import Loader from './components/common/Loader';

// Public Pages (eagerly loaded for instant navigation)
import Home from './pages/public/Home';
import NotFound from './pages/public/NotFound';
import Login from './pages/auth/Login';
import Register from './pages/auth/Register';

const HowItWorks = lazy(() => import('./pages/public/HowItWorks'));
const ForDonors = lazy(() => import('./pages/public/ForDonors'));
const ForNGOs = lazy(() => import('./pages/public/ForNGOs'));
const Impact = lazy(() => import('./pages/public/Impact'));
const About = lazy(() => import('./pages/public/About'));
const Contact = lazy(() => import('./pages/public/Contact'));

// Lazy-loaded Portal Pages
const DonorDashboard = lazy(() => import('./pages/donor/DonorDashboard'));
const DonorDonations = lazy(() => import('./pages/donor/DonorDonations'));
const AddDonation = lazy(() => import('./pages/donor/AddDonation'));
const DonorTracking = lazy(() => import('./pages/donor/DonorTracking'));
const DonorImpact = lazy(() => import('./pages/donor/DonorImpact'));
const DonorSettings = lazy(() => import('./pages/donor/DonorSettings'));

const NGODashboard = lazy(() => import('./pages/ngo/NGODashboard'));
const FoodDiscovery = lazy(() => import('./pages/ngo/FoodDiscovery'));
const NGORequests = lazy(() => import('./pages/ngo/NGORequests'));
const ActivePickups = lazy(() => import('./pages/ngo/ActivePickups'));
const ImpactReports = lazy(() => import('./pages/ngo/ImpactReports'));
const NGOSettings = lazy(() => import('./pages/ngo/NGOSettings'));

const AIInsights = lazy(() => import('./pages/analytics/AIInsights'));
const AdminDashboard = lazy(() => import('./pages/admin/AdminDashboard'));
const MapPage = lazy(() => import('./pages/map/MapPage'));

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <AuthProvider>
        <ToastProvider>
          <BrowserRouter>
            <Suspense fallback={<Loader fullScreen label="Loading FoodLoop..." />}>
              <Routes>
                {/* Public Multi-Page Navigation Routes */}
                <Route element={<PublicLayout />}>
                  <Route path="/" element={<Home />} />
                  <Route path="/how-it-works" element={<HowItWorks />} />
                  <Route path="/for-donors" element={<ForDonors />} />
                  <Route path="/for-ngos" element={<ForNGOs />} />
                  <Route path="/impact" element={<Impact />} />
                  <Route path="/about" element={<About />} />
                  <Route path="/contact" element={<Contact />} />
                </Route>

                {/* Authentication Routes */}
                <Route path="/login" element={<Login />} />
                <Route path="/register" element={<Register />} />

                {/* Donor Portal Routes */}
                <Route
                  path="/donor/dashboard"
                  element={
                    <ProtectedRoute allowedRoles={['donor', 'admin']}>
                      <DonorDashboard />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/donor/donations"
                  element={
                    <ProtectedRoute allowedRoles={['donor', 'admin']}>
                      <DonorDonations />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/donor/add-donation"
                  element={
                    <ProtectedRoute allowedRoles={['donor', 'admin']}>
                      <AddDonation />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/donor/tracking"
                  element={
                    <ProtectedRoute allowedRoles={['donor', 'admin']}>
                      <DonorTracking />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/donor/impact"
                  element={
                    <ProtectedRoute allowedRoles={['donor', 'admin']}>
                      <DonorImpact />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/donor/settings"
                  element={
                    <ProtectedRoute allowedRoles={['donor', 'admin']}>
                      <DonorSettings />
                    </ProtectedRoute>
                  }
                />

                {/* NGO Portal Routes */}
                <Route
                  path="/ngo/dashboard"
                  element={
                    <ProtectedRoute allowedRoles={['ngo', 'admin']}>
                      <NGODashboard />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/ngo/discover"
                  element={
                    <ProtectedRoute allowedRoles={['ngo', 'donor', 'admin']}>
                      <FoodDiscovery insideDashboard />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/ngo/requests"
                  element={
                    <ProtectedRoute allowedRoles={['ngo', 'admin']}>
                      <NGORequests />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/ngo/tracking"
                  element={
                    <ProtectedRoute allowedRoles={['ngo', 'admin']}>
                      <ActivePickups />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/ngo/impact"
                  element={
                    <ProtectedRoute allowedRoles={['ngo', 'admin']}>
                      <ImpactReports />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/ngo/settings"
                  element={
                    <ProtectedRoute allowedRoles={['ngo', 'admin']}>
                      <NGOSettings />
                    </ProtectedRoute>
                  }
                />

                {/* Dedicated Authenticated Map Page */}
                <Route
                  path="/map"
                  element={
                    <ProtectedRoute>
                      <MapPage />
                    </ProtectedRoute>
                  }
                />

                {/* Public discovery alias */}
                <Route path="/discover" element={<FoodDiscovery />} />

                {/* Analytics & Admin Routes */}
                <Route
                  path="/ai-insights"
                  element={
                    <ProtectedRoute>
                      <AIInsights />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/admin/dashboard"
                  element={
                    <ProtectedRoute allowedRoles={['admin']}>
                      <AdminDashboard />
                    </ProtectedRoute>
                  }
                />

                {/* 404 Fallback */}
                <Route path="*" element={<NotFound />} />
              </Routes>
            </Suspense>
          </BrowserRouter>
        </ToastProvider>
      </AuthProvider>
    </MotionConfig>
  );
}
