import { Home, Users, ShoppingCart, DollarSign, Package, MessageSquare, Activity, Megaphone, Star, Shield, FileText, Settings, TrendingUp } from 'lucide-react';

interface SidebarProps {
  activeTab: string;
  onTabChange: (tab: string) => void;
}

const menuItems = [
  { id: 'dashboard', label: 'Dashboard', icon: Home },
  { id: 'users', label: 'User Management', icon: Users },
  { id: 'orders', label: 'Orders', icon: ShoppingCart },
  { id: 'payments', label: 'Payments', icon: DollarSign },
  { id: 'products', label: 'Products', icon: Package },
  { id: 'support', label: 'Support Tickets', icon: MessageSquare },
  { id: 'activity', label: 'User Activity', icon: Activity },
  { id: 'marketing', label: 'Marketing', icon: Megaphone },
  { id: 'reviews', label: 'Reviews', icon: Star },
  { id: 'cms', label: 'CMS', icon: FileText },
  { id: 'finance', label: 'Finance', icon: TrendingUp },
  { id: 'roles', label: 'Roles & Permissions', icon: Shield },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export default function Sidebar({ activeTab, onTabChange }: SidebarProps) {
  return (
    <aside className="w-64 bg-white border-r border-gray-200 h-screen fixed left-0 top-0 overflow-y-auto dark:bg-slate-900 dark:border-slate-800">
      <div className="p-6 border-b border-gray-200">
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Admin Panel</h1>
        {/* <p className="text-sm text-gray-500 mt-1">E-Commerce</p> */}
      </div>

      <nav className="p-4 space-y-1">
        {menuItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;

          return (
            <button
              key={item.id}
              onClick={() => onTabChange(item.id)}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${
                isActive
                  ? 'bg-blue-50 text-blue-700 font-medium dark:bg-blue-500/20 dark:text-blue-200'
                  : 'text-gray-700 hover:bg-gray-50 dark:text-gray-200 dark:hover:bg-slate-800'
              }`}
            >
              <Icon size={20} />
              <span className="text-sm">{item.label}</span>
            </button>
          );
        })}
      </nav>
    </aside>
  );
}
