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

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<AdminPanel adminName="Admin User" onLogout={() => {}} />}>
          <Route index element={<Navigate to="dashboard" replace />} />
          <Route path="dashboard" element={<Dashboard />} />
          <Route path="users" element={<UserManagement />} />
          <Route path="orders" element={<OrderManagement />} />
          <Route path="payments" element={<PaymentManagement />} />
          <Route path="products" element={<ProductManagement />} />
          <Route path="support" element={<SupportTickets />} />
          <Route path="activity" element={<UserActivity />} />
          <Route path="marketing" element={<Marketing />} />
          <Route path="reviews" element={<Reviews />} />
          <Route path="cms" element={<CMS />} />
          <Route path="finance" element={<Finance />} />
          <Route path="roles" element={<AdminRoles />} />
          <Route path="settings" element={<Settings />} />
          <Route path="*" element={<Navigate to="dashboard" replace />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}

export default App;
