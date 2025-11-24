import { Activity, DollarSign, FileText, Home, LayoutDashboard, LucideIcon, Megaphone, MessageSquare, Package, Settings as SettingsIcon, Shield, ShoppingCart, Star, TrendingUp, Users } from 'lucide-react';
import type { AdminFeatureAccess } from '../../lib/api';

interface SidebarProps {
  activeTab: string;
  onTabChange: (tab: string) => void;
  allowedFeatures: AdminFeatureAccess[];
}

const ICON_MAP: Record<string, LucideIcon> = {
  Home,
  Users,
  ShoppingCart,
  DollarSign,
  Package,
  MessageSquare,
  Activity,
  Megaphone,
  Star,
  FileText,
  TrendingUp,
  Shield,
  Settings: SettingsIcon,
};

const resolveIcon = (name?: string) => ICON_MAP[name || ''] || LayoutDashboard;

export default function Sidebar({ activeTab, onTabChange, allowedFeatures }: SidebarProps) {
  return (
    <aside className="w-64 bg-white border-r border-gray-200 h-screen fixed left-0 top-0 overflow-y-auto dark:bg-slate-900 dark:border-slate-800">
      <div className="p-6 border-b border-gray-200">
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Admin Panel</h1>
      </div>

      <nav className="p-4 space-y-1">
        {allowedFeatures.map((feature) => {
          const Icon = resolveIcon(feature.icon);
          const isActive = activeTab === feature.id;

          return (
            <button
              key={feature.id}
              onClick={() => onTabChange(feature.id)}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${
                isActive
                  ? 'bg-blue-50 text-blue-700 font-medium dark:bg-blue-500/20 dark:text-blue-200'
                  : 'text-gray-700 hover:bg-gray-50 dark:text-gray-200 dark:hover:bg-slate-800'
              }`}
            >
              <Icon size={20} />
              <div className="text-left">
                <p className="text-sm font-medium">{feature.label}</p>
                {feature.description && <p className="text-xs text-gray-500">{feature.description}</p>}
              </div>
            </button>
          );
        })}

        {allowedFeatures.length === 0 && (
          <div className="px-4 py-3 text-sm text-gray-500 bg-gray-50 rounded-lg dark:bg-slate-800 dark:text-slate-300">
            No panels are assigned to your role. Contact a Super Admin for access.
          </div>
        )}
      </nav>
    </aside>
  );
}
