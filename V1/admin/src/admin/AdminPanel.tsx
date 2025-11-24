import { useMemo } from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import Sidebar from './components/Sidebar';
import Header from './components/Header';

interface AdminPanelProps {
  adminName: string;
  onLogout: () => void;
}

export default function AdminPanel({ adminName, onLogout }: AdminPanelProps) {
  const location = useLocation();
  const navigate = useNavigate();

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
      <Sidebar activeTab={activeTab} onTabChange={handleTabChange} />
      <Header adminName={adminName} onLogout={onLogout} />
      <main className="ml-64 pt-16">
        <div className="p-8">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
