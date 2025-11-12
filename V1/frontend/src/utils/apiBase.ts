const trimTrailingSlash = (value: string) => value.replace(/\/+$/, '');
const ensureLeadingSlash = (value: string) => (value.startsWith('/') ? value : `/${value}`);

const defaultApiBase =
  import.meta.env.VITE_API_BASE_URL ??
  (import.meta.env.DEV
    ? 'http://localhost:5000'
    : typeof window !== 'undefined'
      ? window.location.origin
      : '');

const normalizedBase = defaultApiBase ? trimTrailingSlash(defaultApiBase) : '';

export const resolveApiUrl = (fallbackPath: string, override?: string) => {
  const candidate = override || fallbackPath;
  if (!candidate) return '';
  if (/^https?:\/\//i.test(candidate)) {
    return candidate;
  }
  if (!normalizedBase) {
    return candidate;
  }
  return `${normalizedBase}${ensureLeadingSlash(candidate)}`;
};

