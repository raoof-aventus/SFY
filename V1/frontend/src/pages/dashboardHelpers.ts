import { resolveApiUrl } from '../utils/apiBase';

export const userProfileBaseUrl = resolveApiUrl('/api/user-profile', import.meta.env.VITE_USER_PROFILE_BASE_URL);
export const ordersBaseUrl = resolveApiUrl('/api/orders', import.meta.env.VITE_ORDERS_BASE_URL);
export const autosavesBaseUrl = resolveApiUrl('/api/album-autosaves', import.meta.env.VITE_AUTOSAVES_BASE_URL);
export const projectDraftsBaseUrl = resolveApiUrl('/api/project-drafts', import.meta.env.VITE_PROJECT_DRAFTS_BASE_URL);

export const statusChipColor: Record<string, string> = {
  pending: 'bg-amber-100 text-amber-800',
  processing: 'bg-sky-100 text-sky-800',
  shipped: 'bg-blue-100 text-blue-800',
  delivered: 'bg-emerald-100 text-emerald-800',
  cancelled: 'bg-rose-100 text-rose-800',
};

export const formatDate = (value?: string) => {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleString();
};

export const parseItems = (itemsJson?: string | null): string => {
  if (!itemsJson) return '—';
  try {
    const parsed = JSON.parse(itemsJson);
    if (Array.isArray(parsed)) {
      return `${parsed.length} item${parsed.length === 1 ? '' : 's'}`;
    }
    if (typeof parsed === 'object' && parsed !== null) {
      const itemCount = Object.keys(parsed).length;
      return itemCount ? `${itemCount} item${itemCount === 1 ? '' : 's'}` : '—';
    }
    return String(parsed);
  } catch {
    return itemsJson;
  }
};
