import { useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import type { AdminSessionPayload } from './api';
import { adminAuthApi } from './api';
import { setAuthToken } from './apiClient';
import type { AdminProfile, AuthContextValue } from './authContext';
import { AuthContext } from './authContext';

const STORAGE_KEY = 'sfy-admin-session';

interface StoredSession {
  token: string;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [admin, setAdmin] = useState<AdminProfile | null>(null);
  const [roles, setRoles] = useState<AuthContextValue['roles']>([]);
  const [permissions, setPermissions] = useState<AuthContextValue['permissions']>([]);
  const [features, setFeatures] = useState<AuthContextValue['features']>([]);
  const [loading, setLoading] = useState(true);
  const [token, setToken] = useState<string | null>(null);

  useEffect(() => {
    const restoreSession = async () => {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        setLoading(false);
        return;
      }

      try {
        const stored = JSON.parse(raw) as StoredSession;
        if (!stored.token) {
          localStorage.removeItem(STORAGE_KEY);
          setLoading(false);
          return;
        }

        setAuthToken(stored.token);
        setToken(stored.token);
        const session = await adminAuthApi.getSession();
        applySession(session, stored.token);
      } catch (error) {
        console.warn('Failed to restore admin session', error);
        localStorage.removeItem(STORAGE_KEY);
        setAuthToken(null);
        setToken(null);
      } finally {
        setLoading(false);
      }
    };

    restoreSession();
  }, []);

  const applySession = (session: AdminSessionPayload, overrideToken?: string) => {
    const resolvedToken = overrideToken ?? session.token;
    setToken(resolvedToken);
    setAuthToken(resolvedToken);
    setAdmin(session.admin);
    setRoles(session.roles);
    setPermissions(session.permissions);
    setFeatures(session.features);
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ token: resolvedToken }));
  };

  const login = async (email: string, password: string) => {
    const session = await adminAuthApi.login({ email, password });
    applySession(session);
    return session.features[0]?.id || null;
  };

  const logout = async () => {
    try {
      if (token) {
        await adminAuthApi.logout();
      }
    } catch (error) {
      console.warn('Admin logout failed', error);
    } finally {
      setToken(null);
      setAuthToken(null);
      setAdmin(null);
      setRoles([]);
      setPermissions([]);
      setFeatures([]);
      localStorage.removeItem(STORAGE_KEY);
    }
  };

  const featureSet = useMemo(() => new Set(features.map((feature) => feature.id)), [features]);
  const hasFeature = (featureId: string) => featureSet.has(featureId);
  const firstFeature = features.length > 0 ? features[0].id : null;

  return (
    <AuthContext.Provider
      value={{
        admin,
        loading,
        roles,
        permissions,
        features,
        login,
        logout,
        hasFeature,
        firstFeature,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
