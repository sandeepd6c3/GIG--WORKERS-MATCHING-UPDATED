import React,{lazy,Suspense} from 'react';
import Loader from '../components/common/Loader';
import { Routes, Route } from 'react-router-dom';

// Auth Pages
const Login = lazy(()=>import('../pages/auth/Login'));
const Register = lazy(()=>import('../pages/auth/Register'));
const ForgotPassword = lazy(()=>import('../pages/auth/ForgotPassword'));

// Customer Pages
const Home = lazy(()=>import('../pages/customer/Home'));
const Categories = lazy(()=>import('../pages/customer/Categories'));
const FindWorkers = lazy(()=>import('../pages/customer/FindWorkers'));
const WorkerProfile = lazy(()=>import('../pages/customer/WorkerProfile'));
const Booking = lazy(()=>import('../pages/customer/Booking'));
const MyBookings = lazy(()=>import('../pages/customer/MyBookings'));
const CustomerNotifications = lazy(()=>import('../pages/customer/Notifications'));
const CustomerProfile = lazy(()=>import('../pages/customer/Profile'));

// Worker Pages
const WorkerDashboard = lazy(()=>import('../pages/worker/Dashboard'));
const WorkerPublicProfile = lazy(()=>import('../pages/worker/Profile'));
const WorkerBookings = lazy(()=>import('../pages/worker/Bookings'));
const WorkerEarnings = lazy(()=>import('../pages/worker/Earnings'));
const WorkerReviews = lazy(()=>import('../pages/worker/Reviews'));
const WorkerVerification = lazy(()=>import('../pages/worker/Verification'));
const WorkerNotifications = lazy(()=>import('../pages/worker/Notifications'));

// Admin Pages
const AdminDashboard = lazy(()=>import('../pages/admin/Dashboard'));
const AdminUsers = lazy(()=>import('../pages/admin/Users'));
const AdminWorkers = lazy(()=>import('../pages/admin/Workers'));
const AdminBookings = lazy(()=>import('../pages/admin/Bookings'));
const AdminCategories = lazy(()=>import('../pages/admin/Categories'));
const AdminReviews = lazy(()=>import('../pages/admin/Reviews'));
const AdminPayments = lazy(()=>import('../pages/admin/Payments'));
const AdminAnalytics = lazy(()=>import('../pages/admin/Analytics'));
const AdminVerification = lazy(()=>import('../pages/admin/Verification'));
const AdminSettings = lazy(()=>import('../pages/admin/Settings'));

import ProtectedRoute from '../components/common/ProtectedRoute';
const NotFound = lazy(()=>import('../pages/common/NotFound'));
import useAuth from '../hooks/useAuth';

const ProfileDispatcher = () => {
  const { user } = useAuth();
  if (user?.role === 'worker') return <WorkerPublicProfile />;
  if (user?.role === 'admin') return <AdminSettings />;
  return <CustomerProfile />;
};

const AppRoutes = () => {
  return (
    <Suspense fallback={<Loader label="Loading page..."/>}><Routes>
      {/* Public / Customer Routes */}
      <Route path="/" element={<Home />} />
      <Route path="/categories" element={<Categories />} />
      <Route path="/workers" element={<FindWorkers />} />
      <Route path="/workers/:id" element={<WorkerProfile />} />
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="/forgot-password" element={<ForgotPassword />} />

      {/* Customer Protected Routes */}
      <Route path="/booking/:workerId" element={<ProtectedRoute allowedRoles={['customer']}><Booking /></ProtectedRoute>} />
      <Route path="/my-bookings" element={<ProtectedRoute allowedRoles={['customer']}><MyBookings /></ProtectedRoute>} />
      <Route path="/notifications" element={<ProtectedRoute allowedRoles={['customer']}><CustomerNotifications /></ProtectedRoute>} />
      <Route path="/profile" element={<ProtectedRoute allowedRoles={['customer', 'worker', 'admin']}><ProfileDispatcher /></ProtectedRoute>} />

      {/* Worker Protected Routes */}
      <Route path="/worker/dashboard" element={<ProtectedRoute allowedRoles={['worker']}><WorkerDashboard /></ProtectedRoute>} />
      <Route path="/worker/profile" element={<ProtectedRoute allowedRoles={['worker']}><WorkerPublicProfile /></ProtectedRoute>} />
      <Route path="/worker/bookings" element={<ProtectedRoute allowedRoles={['worker']}><WorkerBookings /></ProtectedRoute>} />
      <Route path="/worker/earnings" element={<ProtectedRoute allowedRoles={['worker']}><WorkerEarnings /></ProtectedRoute>} />
      <Route path="/worker/reviews" element={<ProtectedRoute allowedRoles={['worker']}><WorkerReviews /></ProtectedRoute>} />
      <Route path="/worker/verification" element={<ProtectedRoute allowedRoles={['worker']}><WorkerVerification /></ProtectedRoute>} />
      <Route path="/worker/notifications" element={<ProtectedRoute allowedRoles={['worker']}><WorkerNotifications /></ProtectedRoute>} />

      {/* Admin Protected Routes */}
      <Route path="/admin/dashboard" element={<ProtectedRoute allowedRoles={['admin']}><AdminDashboard /></ProtectedRoute>} />
      <Route path="/admin/users" element={<ProtectedRoute allowedRoles={['admin']}><AdminUsers /></ProtectedRoute>} />
      <Route path="/admin/workers" element={<ProtectedRoute allowedRoles={['admin']}><AdminWorkers /></ProtectedRoute>} />
      <Route path="/admin/bookings" element={<ProtectedRoute allowedRoles={['admin']}><AdminBookings /></ProtectedRoute>} />
      <Route path="/admin/categories" element={<ProtectedRoute allowedRoles={['admin']}><AdminCategories /></ProtectedRoute>} />
      <Route path="/admin/reviews" element={<ProtectedRoute allowedRoles={['admin']}><AdminReviews /></ProtectedRoute>} />
      <Route path="/admin/payments" element={<ProtectedRoute allowedRoles={['admin']}><AdminPayments /></ProtectedRoute>} />
      <Route path="/admin/analytics" element={<ProtectedRoute allowedRoles={['admin']}><AdminAnalytics /></ProtectedRoute>} />
      <Route path="/admin/verification" element={<ProtectedRoute allowedRoles={['admin']}><AdminVerification /></ProtectedRoute>} />
      <Route path="/admin/settings" element={<ProtectedRoute allowedRoles={['admin']}><AdminSettings /></ProtectedRoute>} />

      {/* 404 Catch-All Route */}
      <Route path="*" element={<NotFound />} />
    </Routes></Suspense>
  );
};

export default AppRoutes;
