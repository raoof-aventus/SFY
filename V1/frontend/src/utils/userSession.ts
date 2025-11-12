export type StoredUserSession = {
  id: number | string;
  name: string;
  mobile_no: string;
  email_id?: string;
  city?: string;
  pincode?: string;
  address?: string;
  created_by?: string;
  created_at?: string;
};

export const USER_SESSION_KEY = "stories-user";

const isBrowser = () => typeof window !== "undefined" && typeof localStorage !== "undefined";

export const saveUserSession = (profile: StoredUserSession | null) => {
  if (!isBrowser()) return;
  if (!profile || !profile.id) {
    localStorage.removeItem(USER_SESSION_KEY);
    return;
  }
  localStorage.setItem(
    USER_SESSION_KEY,
    JSON.stringify({
      id: profile.id,
      name: profile.name,
      mobile_no: profile.mobile_no,
      email_id: profile.email_id ?? "",
      city: profile.city ?? "",
      pincode: profile.pincode ?? "",
      address: profile.address ?? "",
      created_by: profile.created_by ?? "",
      created_at: profile.created_at ?? "",
    })
  );
};

export const loadUserSession = (): StoredUserSession | null => {
  if (!isBrowser()) return null;
  const raw = localStorage.getItem(USER_SESSION_KEY);
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw);
    if (parsed && parsed.id) {
      return parsed;
    }
    return null;
  } catch (error) {
    console.warn("Failed to parse user session", error);
    return null;
  }
};

export const clearUserSession = () => {
  if (!isBrowser()) return;
  localStorage.removeItem(USER_SESSION_KEY);
};

