import { lazy, Suspense } from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider } from './context/AuthContext';
import MainLayout from './layouts/MainLayout';
import { ProtectedRoute, AdminRoute } from './components/ProtectedRoute';

const HomePage = lazy(() => import('./pages/HomePage'));
const AboutPage = lazy(() => import('./pages/AboutPage'));
const ServicesPage = lazy(() => import('./pages/ServicesPage'));
const TrainersPage = lazy(() => import('./pages/TrainersPage'));
const PlansPage = lazy(() => import('./pages/PlansPage'));
const GalleryPage = lazy(() => import('./pages/GalleryPage'));
const BMIPage = lazy(() => import('./pages/BMIPage'));
const ContactPage = lazy(() => import('./pages/ContactPage'));
const WorkoutsPage = lazy(() => import('./pages/WorkoutsPage'));
const ExercisesPage = lazy(() => import('./pages/ExercisesPage'));
const NutritionPage = lazy(() => import('./pages/NutritionPage'));
const ProgressPage = lazy(() => import('./pages/ProgressPage'));
const LoginPage = lazy(() => import('./pages/LoginPage'));
const RegisterPage = lazy(() => import('./pages/RegisterPage'));
const ForgotPasswordPage = lazy(() => import('./pages/ForgotPasswordPage'));
const ResetPasswordPage = lazy(() => import('./pages/ResetPasswordPage'));
const CheckoutPage = lazy(() => import('./pages/CheckoutPage'));
const PaymentSuccessPage = lazy(() => import('./pages/PaymentSuccessPage'));
const PaymentFailedPage = lazy(() => import('./pages/PaymentFailedPage'));
const PaymentPendingPage = lazy(() => import('./pages/PaymentPendingPage'));
const UserDashboardPage = lazy(() => import('./pages/UserDashboardPage'));
const AdminDashboardPage = lazy(() => import('./pages/AdminDashboardPage'));
const NotFoundPage = lazy(() => import('./pages/NotFoundPage'));

const PageLoader = () => (
  <div className="min-h-[70vh] flex items-center justify-center bg-[#0A0A0A]">
    <div className="w-10 h-10 border-4 border-[#C6FF00] border-t-transparent rounded-full animate-spin" />
  </div>
);

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Toaster
          position="top-right"
          toastOptions={{
            style: {
              background: '#161616',
              color: '#fff',
              border: '1px solid rgba(255,255,255,0.1)',
            },
          }}
        />
        <Suspense fallback={<PageLoader />}>
          <Routes>
            <Route
              path="/dashboard"
              element={
                <ProtectedRoute>
                  <UserDashboardPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/dashboard"
              element={
                <AdminRoute>
                  <AdminDashboardPage />
                </AdminRoute>
              }
            />
            <Route
              path="*"
              element={
                <MainLayout>
                  <Routes>
                    <Route path="/" element={<HomePage />} />
                    <Route path="/about" element={<AboutPage />} />
                    <Route path="/services" element={<ServicesPage />} />
                    <Route path="/trainers" element={<TrainersPage />} />
                    <Route path="/plans" element={<PlansPage />} />
                    <Route path="/gallery" element={<GalleryPage />} />
                    <Route path="/bmi-calculator" element={<BMIPage />} />
                    <Route path="/contact" element={<ContactPage />} />
                    <Route path="/workouts" element={<WorkoutsPage />} />
                    <Route path="/exercises" element={<ExercisesPage />} />
                    <Route path="/nutrition" element={<NutritionPage />} />
                    <Route path="/progress" element={<ProgressPage />} />

                    <Route path="/login" element={<LoginPage />} />
                    <Route path="/register" element={<RegisterPage />} />
                    <Route path="/forgot-password" element={<ForgotPasswordPage />} />
                    <Route path="/reset-password/:token" element={<ResetPasswordPage />} />

                    <Route
                      path="/checkout/:planId"
                      element={
                        <ProtectedRoute>
                          <CheckoutPage />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="/payment-success"
                      element={
                        <ProtectedRoute>
                          <PaymentSuccessPage />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="/payment-failed"
                      element={
                        <ProtectedRoute>
                          <PaymentFailedPage />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="/payment-pending"
                      element={
                        <ProtectedRoute>
                          <PaymentPendingPage />
                        </ProtectedRoute>
                      }
                    />
                    <Route path="*" element={<NotFoundPage />} />
                  </Routes>
                </MainLayout>
              }
            />
          </Routes>
        </Suspense>
      </AuthProvider>
    </BrowserRouter>
  );
}
