type UploadOptions = {
  folder?: string;
};

export type CloudinaryUploadResult = {
  secureUrl: string;
  publicId?: string;
  bytes?: number;
};

const cloudName = import.meta.env.VITE_CLOUDINARY_CLOUD_NAME || '';
const uploadPreset = import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET || '';
const defaultFolder = import.meta.env.VITE_CLOUDINARY_UPLOAD_FOLDER || '';

export const isCloudinaryConfigured = () => Boolean(cloudName && uploadPreset);

export const uploadImageToCloudinary = async (file: File, options?: UploadOptions): Promise<CloudinaryUploadResult> => {
  if (!isCloudinaryConfigured()) {
    return {
      secureUrl: '',
      publicId: undefined,
      bytes: file.size,
    };
  }

  const formData = new FormData();
  formData.append('file', file);
  formData.append('upload_preset', uploadPreset);
  const folderValue = options?.folder || defaultFolder;
  if (folderValue) {
    formData.append('folder', folderValue);
  }

  const response = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/upload`, {
    method: 'POST',
    body: formData,
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(errorText || 'Unable to upload image');
  }

  const payload = await response.json();
  return {
    secureUrl: payload.secure_url || payload.url || '',
    publicId: payload.public_id,
    bytes: payload.bytes,
  };
};
