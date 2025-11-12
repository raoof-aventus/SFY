export const SQUARE_IMAGE_SIZE = 480;

export type ProcessedImageFile = File & { previewUrl?: string };

/**
 * Normalizes an image file into a centered square canvas so the builder previews stay consistent.
 * Falls back to the original file if the browser cannot process the asset.
 */
export const SquareImageUploader = (file: File, size = SQUARE_IMAGE_SIZE): Promise<ProcessedImageFile> => {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return Promise.resolve(file as ProcessedImageFile);
  }

  if (!file.type.startsWith('image/')) {
    return Promise.resolve(file as ProcessedImageFile);
  }

  return new Promise((resolve) => {
    const image = new Image();
    const objectUrl = URL.createObjectURL(file);

    const cleanup = () => {
      URL.revokeObjectURL(objectUrl);
    };

    image.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = size;
      canvas.height = size;
      const context = canvas.getContext('2d');

      if (!context) {
        cleanup();
        resolve(file as ProcessedImageFile);
        return;
      }

      const width = image.naturalWidth || image.width;
      const height = image.naturalHeight || image.height;
      const minSide = Math.min(width, height);
      const sx = (width - minSide) / 2;
      const sy = (height - minSide) / 2;

      context.clearRect(0, 0, size, size);
      context.drawImage(image, sx, sy, minSide, minSide, 0, 0, size, size);

      const outputMime = file.type.includes('png') ? 'image/png' : 'image/jpeg';
      const previewUrl = canvas.toDataURL(outputMime, outputMime === 'image/png' ? undefined : 0.92);

      canvas.toBlob(
        (blob) => {
          cleanup();
          if (!blob) {
            const fallback = file as ProcessedImageFile;
            fallback.previewUrl = previewUrl;
            resolve(fallback);
            return;
          }
          const baseName = file.name.replace(/\.[^/.]+$/, '') || 'image';
          const extension = outputMime === 'image/png' ? 'png' : 'jpg';
          const processedFile = new File([blob], `${baseName}-square.${extension}`, {
            type: outputMime,
            lastModified: Date.now(),
          }) as ProcessedImageFile;
          processedFile.previewUrl = previewUrl;
          resolve(processedFile);
        },
        outputMime,
        outputMime === 'image/png' ? undefined : 0.92
      );
    };

    image.onerror = () => {
      cleanup();
      resolve(file as ProcessedImageFile);
    };

    image.src = objectUrl;
  });
};
