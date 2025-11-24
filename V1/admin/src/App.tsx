import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import AdminPanel from './admin/AdminPanel';
import Dashboard from './admin/pages/Dashboard';
import UserManagement from './admin/pages/UserManagement';
import OrderManagement from './admin/pages/OrderManagement';
import PaymentManagement from './admin/pages/PaymentManagement';
import ProductManagement from './admin/pages/ProductManagement';
import SupportTickets from './admin/pages/SupportTickets';
import UserActivity from './admin/pages/UserActivity';
import Marketing from './admin/pages/Marketing';
import Reviews from './admin/pages/Reviews';
import CMS from './admin/pages/CMS';
import Finance from './admin/pages/Finance';
import AdminRoles from './admin/pages/AdminRoles';
import Settings from './admin/pages/Settings';
import AdminLogin from './admin/pages/AdminLogin';
import ProtectedRoute from './admin/components/ProtectedRoute';
import FeatureGate from './admin/components/FeatureGate';

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<AdminLogin />} />
        <Route element={<ProtectedRoute />}>
          <Route path="/" element={<AdminPanel />}>
            <Route index element={<Navigate to="dashboard" replace />} />
            <Route
              path="dashboard"
              element={
                <FeatureGate feature="dashboard">
                  <Dashboard />
                </FeatureGate>
              }
            />
            <Route
              path="users"
              element={
                <FeatureGate feature="users">
                  <UserManagement />
                </FeatureGate>
              }
            />
            <Route
              path="orders"
              element={
                <FeatureGate feature="orders">
                  <OrderManagement />
                </FeatureGate>
              }
            />
            <Route
              path="payments"
              element={
                <FeatureGate feature="payments">
                  <PaymentManagement />
                </FeatureGate>
              }
            />
            <Route
              path="products"
              element={
                <FeatureGate feature="products">
                  <ProductManagement />
                </FeatureGate>
              }
            />
            <Route
              path="support"
              element={
                <FeatureGate feature="support">
                  <SupportTickets />
                </FeatureGate>
              }
            />
            <Route
              path="activity"
              element={
                <FeatureGate feature="activity">
                  <UserActivity />
                </FeatureGate>
              }
            />
            <Route
              path="marketing"
              element={
                <FeatureGate feature="marketing">
                  <Marketing />
                </FeatureGate>
              }
            />
            <Route
              path="reviews"
              element={
                <FeatureGate feature="reviews">
                  <Reviews />
                </FeatureGate>
              }
            />
            <Route
              path="cms"
              element={
                <FeatureGate feature="cms">
                  <CMS />
                </FeatureGate>
              }
            />
            <Route
              path="finance"
              element={
                <FeatureGate feature="finance">
                  <Finance />
                </FeatureGate>
              }
            />
            <Route
              path="roles"
              element={
                <FeatureGate feature="roles">
                  <AdminRoles />
                </FeatureGate>
              }
            />
            <Route
              path="settings"
              element={
                <FeatureGate feature="settings">
                  <Settings />
                </FeatureGate>
              }
            />
            <Route path="*" element={<Navigate to="dashboard" replace />} />
          </Route>
        </Route>
      </Routes>
    </BrowserRouter>
  );
}

export default App;
