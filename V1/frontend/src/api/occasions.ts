import { resolveApiUrl } from '../utils/apiBase';

const OCCASIONS_API_BASE = resolveApiUrl('/api/cms/occasions', import.meta.env.VITE_OCCASIONS_BASE_URL);
const OCCASIONS_API_ORIGIN = (() => {
  if (!OCCASIONS_API_BASE) {
    return '';
  }
  try {
    const parsed = new URL(OCCASIONS_API_BASE);
    return parsed.origin;
  } catch {
    return '';
  }
})();

export type OccasionApiRecord = {
  id: number;
  title: string;
  slug: string;
  banner_heading: string;
  banner_content: string;
  banner_image_url: string;
  about_heading: string;
  about_content: string;
  gallery_images: { id: number; image_url: string; display_order: number }[];
  faqs: { id: number; question: string; answer: string; display_order: number }[];
  primary_cta_label?: string | null;
  meta_title?: string | null;
};

const handleResponse = async <T>(response: Response): Promise<T> => {
  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(errorText || 'Unable to load occasions');
  }
  return response.json();
};

export const fetchOccasions = async (): Promise<OccasionApiRecord[]> => {
  if (!OCCASIONS_API_BASE) {
    return [];
  }
  const response = await fetch(OCCASIONS_API_BASE);
  return handleResponse(response);
};

export const fetchOccasionBySlug = async (slug: string): Promise<OccasionApiRecord | null> => {
  if (!OCCASIONS_API_BASE || !slug) {
    return null;
  }
  const normalizedSlug = slug.toLowerCase();
  const response = await fetch(`${OCCASIONS_API_BASE}/${normalizedSlug}`);
  if (response.status === 404) {
    return null;
  }
  return handleResponse(response);
};

const withApiPrefix = (value: string) => {
  if (!value) return value;
  if (value.startsWith('/api/')) {
    return value;
  }
  if (value.startsWith('/')) {
    return `/api${value}`;
  }
  return `/api/${value}`;
};

export const resolveOccasionAssetUrl = (value?: string | null) => {
  if (!value) {
    return '';
  }
  if (/^https?:\/\//i.test(value)) {
    return value;
  }
  const normalizedPath = withApiPrefix(value);
  if (OCCASIONS_API_ORIGIN) {
    return `${OCCASIONS_API_ORIGIN}${normalizedPath}`;
  }
  if (typeof window !== 'undefined') {
    return `${window.location.origin}${normalizedPath}`;
  }
  return normalizedPath;
};
