const randomString = () => Math.random().toString(16).slice(2);

type FileLike = {
  name?: string;
  size?: number;
  lastModified?: number;
};

export const generateMediaId = (file?: FileLike | null) => {
  const safeName = file?.name ?? 'asset';
  const safeSize = file?.size ?? 0;
  const safeModified = file?.lastModified ?? Date.now();
  return `${safeName}-${safeSize}-${safeModified}-${randomString()}`;
};

export const releaseObjectUrl = (url?: string | null) => {
  if (!url || typeof window === 'undefined') {
    return;
  }
  if (url.startsWith('blob:')) {
    URL.revokeObjectURL(url);
  }
};
