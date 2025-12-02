import { createContext, useContext } from 'react';
import type { AdminFeatureAccess, AdminPermission, AdminRoleSummary } from './api';

export interface AdminProfile {
  id: number;
  name: string;
  email: string;
  isActive: boolean;
  lastLogin?: string | null;
}

export interface AuthContextValue {
  admin: AdminProfile | null;
  loading: boolean;
  roles: AdminRoleSummary[];
  permissions: AdminPermission[];
  features: AdminFeatureAccess[];
  login: (email: string, password: string) => Promise<string | null>;
  logout: () => Promise<void>;
  hasFeature: (featureId: string) => boolean;
  firstFeature: string | null;
}

export const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
}
