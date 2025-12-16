import { useMemo } from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import Sidebar from './components/Sidebar';
import Header from './components/Header';
import { useAuth } from '../lib/authContext';

export default function AdminPanel() {
  const { admin, logout, roles, features } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const filteredFeatures = useMemo(
    () => {
      const baseFeatures = (features || []).filter((feature) => feature.id !== 'products' && feature.id !== 'finance');
      const hiddenRoles = new Set(['superadmin', 'manager', 'support']);
      const hiddenFeatureIds = new Set(['reviews', 'support']);
      const hasHiddenRole = (roles || []).some((role) => hiddenRoles.has(role.name.toLowerCase()));

      return hasHiddenRole
        ? baseFeatures.filter((feature) => !hiddenFeatureIds.has(feature.id))
        : baseFeatures;
    },
    [features, roles]
  );

  const activeTab = useMemo(() => {
    const path = location.pathname.replace(/^\//, '');
    if (!path) return 'dashboard';
    const [segment] = path.split('/');
    return segment || 'dashboard';
  }, [location.pathname]);

  const handleTabChange = (tab: string) => {
    navigate(tab === 'dashboard' ? '/dashboard' : `/${tab}`);
  };

  return (
    <div className="min-h-screen bg-gray-50 text-gray-900 transition-colors dark:bg-slate-950 dark:text-slate-100">
      <Sidebar activeTab={activeTab} onTabChange={handleTabChange} allowedFeatures={filteredFeatures} />
      <Header adminName={admin?.name || 'Admin'} onLogout={logout} />
      <main className="ml-64 pt-16">
        <div className="p-8">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
