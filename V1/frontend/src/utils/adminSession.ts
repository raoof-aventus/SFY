export type StoredAdminSession = {
  id: number | string;
  name?: string;
  mobile_no: string;
  token?: string;
  role?: string;
};

const ADMIN_SESSION_KEY = 'stories-admin';

const isBrowser = () => typeof window !== 'undefined' && typeof localStorage !== 'undefined';

export const saveAdminSession = (session: StoredAdminSession | null) => {
  if (!isBrowser()) return;
  if (!session || !session.id) {
    localStorage.removeItem(ADMIN_SESSION_KEY);
    return;
  }
  localStorage.setItem(
    ADMIN_SESSION_KEY,
    JSON.stringify({
      id: session.id,
      name: session.name ?? 'Admin User',
      mobile_no: session.mobile_no,
      token: session.token ?? '',
      role: session.role ?? 'ADMIN',
    })
  );
};

export const loadAdminSession = (): StoredAdminSession | null => {
  if (!isBrowser()) return null;
  const raw = localStorage.getItem(ADMIN_SESSION_KEY);
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw);
    if (parsed && parsed.id) {
      return parsed;
    }
    return null;
  } catch (error) {
    console.warn('Failed to parse admin session', error);
    return null;
  }
};

export const clearAdminSession = () => {
  if (!isBrowser()) return;
  localStorage.removeItem(ADMIN_SESSION_KEY);
};
