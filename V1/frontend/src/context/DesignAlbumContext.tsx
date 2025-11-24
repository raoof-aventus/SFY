import { createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { defaultCover, fontOptions, FontOption } from '../pages/AlbumDesign/constants';
import { isCloudinaryConfigured, uploadImageToCloudinary } from '../utils/cloudinary';
import { generateMediaId, releaseObjectUrl } from '../utils/media';
import type { UploadAsset, SerializableAsset } from '../types/media';
import { hydrateAssets, serializeAsset } from '../types/media';

export type SelectedPhoto = UploadAsset;

export type CoverInfo = {
  coverPhoto: string;
  coverPhotoName: string;
  coverPhotoRemoteUrl?: string | null;
  coverPhotoStatus: 'idle' | 'uploading' | 'uploaded' | 'error';
  coverPhotoPublicId?: string | null;
  albumTitle: string;
  albumSubtitle: string;
  coverColor: string;
  selectedFont: FontOption;
  specialNotes: string;
  selectedPages: string;
};

type UploadableFile = File & { previewUrl?: string };

type DesignAlbumContextValue = {
  coverInfo: CoverInfo;
  updateCoverInfo: (updates: Partial<CoverInfo>) => void;
  uploadCoverPhoto: (file: File) => void;
  photos: SelectedPhoto[];
  addPhotos: (files: FileList | UploadableFile[]) => void;
  removePhoto: (photoId: string) => void;
  replacePhoto: (photoId: string, file: UploadableFile) => void;
  clearPhotos: () => void;
};

const DesignAlbumContext = createContext<DesignAlbumContextValue | undefined>(undefined);

type ProviderProps = {
  children: ReactNode;
  initialCoverInfo?: Partial<CoverInfo>;
  initialPhotos?: SerializableAsset[] | null;
};

const photoUploadFolder = import.meta.env.VITE_CLOUDINARY_ALBUM_FOLDER || 'album-projects';
const cloudUploadsEnabled = isCloudinaryConfigured();

export const DesignAlbumProvider = ({ children, initialCoverInfo, initialPhotos }: ProviderProps) => {
  const [coverInfo, setCoverInfo] = useState<CoverInfo>({
    coverPhoto: initialCoverInfo?.coverPhoto ?? defaultCover,
    coverPhotoName: initialCoverInfo?.coverPhotoName ?? 'Sample-cover.jpg',
    coverPhotoRemoteUrl: initialCoverInfo?.coverPhotoRemoteUrl ?? null,
    coverPhotoStatus: initialCoverInfo?.coverPhotoStatus ?? 'idle',
    coverPhotoPublicId: initialCoverInfo?.coverPhotoPublicId ?? null,
    albumTitle: initialCoverInfo?.albumTitle ?? '',
    albumSubtitle: initialCoverInfo?.albumSubtitle ?? '',
    coverColor: initialCoverInfo?.coverColor ?? '#0f3b2c',
    selectedFont: initialCoverInfo?.selectedFont ?? fontOptions[0],
    specialNotes: initialCoverInfo?.specialNotes ?? '',
    selectedPages: initialCoverInfo?.selectedPages ?? '20 Pages',
  });

  const [photos, setPhotos] = useState<SelectedPhoto[]>(() => hydrateAssets(initialPhotos));

  const updateCoverInfo = (updates: Partial<CoverInfo>) => {
    setCoverInfo((prev) => ({
      ...prev,
      ...updates,
    }));
  };

  const uploadCoverPhoto = useCallback((file: File) => {
    setCoverInfo((prev) => ({
      ...prev,
      coverPhotoStatus: cloudUploadsEnabled ? 'uploading' : 'uploaded',
      coverPhotoName: file.name,
    }));
    if (!cloudUploadsEnabled) {
      return;
    }
    uploadImageToCloudinary(file, { folder: photoUploadFolder })
      .then((result) => {
        setCoverInfo((prev) => ({
          ...prev,
          coverPhotoRemoteUrl: result.secureUrl || prev.coverPhotoRemoteUrl || prev.coverPhoto,
          coverPhoto: result.secureUrl || prev.coverPhoto,
          coverPhotoStatus: 'uploaded',
          coverPhotoPublicId: result.publicId ?? prev.coverPhotoPublicId ?? null,
        }));
      })
      .catch((error) => {
        console.error('Cover photo upload failed', error);
        setCoverInfo((prev) => ({
          ...prev,
          coverPhotoStatus: 'error',
        }));
      });
  }, []);

  const beginPhotoUpload = useCallback((photoId: string, file?: File) => {
    if (!file || !cloudUploadsEnabled) {
      setPhotos((prev) =>
        prev.map((photo) => (photo.id === photoId ? { ...photo, status: 'uploaded' } : photo))
      );
      return;
    }
    uploadImageToCloudinary(file, { folder: photoUploadFolder })
      .then((result) => {
        setPhotos((prev) =>
          prev.map((photo) => {
            if (photo.id !== photoId) {
              return photo;
            }
            if (photo.url && photo.url.startsWith('blob:') && result.secureUrl) {
              releaseObjectUrl(photo.url);
            }
            return {
              ...photo,
              url: result.secureUrl || photo.url,
              remoteUrl: result.secureUrl || photo.remoteUrl || photo.url,
              publicId: result.publicId ?? photo.publicId ?? null,
              status: 'uploaded',
              file: undefined,
            };
          })
        );
      })
      .catch((error) => {
        console.error('Failed to upload image', error);
        setPhotos((prev) => prev.map((photo) => (photo.id === photoId ? { ...photo, status: 'error' } : photo)));
      });
  }, []);

  const addPhotos = useCallback(
    (files: FileList | UploadableFile[]) => {
      const incoming = Array.isArray(files) ? files : Array.from(files);
      if (incoming.length === 0) {
        return;
      }

      const newPhotos: SelectedPhoto[] = incoming.map((file) => {
        const previewUrl = (file as UploadableFile).previewUrl ?? URL.createObjectURL(file);
        return {
          id: generateMediaId(file),
          file,
          url: previewUrl,
          originalFileName: file.name,
          fileSize: file.size,
          status: cloudUploadsEnabled ? 'uploading' : 'uploaded',
        };
      });

      setPhotos((prev) => [...prev, ...newPhotos]);
      newPhotos.forEach((photo) => beginPhotoUpload(photo.id, photo.file));
    },
    [beginPhotoUpload]
  );

  const removePhoto = useCallback((photoId: string) => {
    setPhotos((prev) => {
      prev.forEach((photo) => {
        if (photo.id === photoId) {
          releaseObjectUrl(photo.url);
        }
      });
      return prev.filter((photo) => photo.id !== photoId);
    });
  }, []);

  const replacePhoto = useCallback((photoId: string, file: UploadableFile) => {
    const previewUrl = file.previewUrl ?? URL.createObjectURL(file);
    setPhotos((prev) =>
      prev.map((photo) => {
        if (photo.id !== photoId) {
          return photo;
        }
        releaseObjectUrl(photo.url);
        return {
          ...photo,
          file,
          url: previewUrl,
          originalFileName: file.name,
          fileSize: file.size,
          status: cloudUploadsEnabled ? 'uploading' : 'uploaded',
        };
      })
    );
    beginPhotoUpload(photoId, file);
  }, [beginPhotoUpload]);

  const clearPhotos = useCallback(() => {
    setPhotos((prev) => {
      prev.forEach((photo) => {
        releaseObjectUrl(photo.url);
      });
      return [];
    });
  }, []);

  useEffect(() => {
    return () => {
      photos.forEach((photo) => {
        releaseObjectUrl(photo.url);
      });
    };
  }, [photos]);

  const value = useMemo<DesignAlbumContextValue>(
    () => ({
      coverInfo,
      updateCoverInfo,
      uploadCoverPhoto,
      photos,
      addPhotos,
      removePhoto,
      replacePhoto,
      clearPhotos,
    }),
    [coverInfo, photos, addPhotos, removePhoto, replacePhoto, clearPhotos, uploadCoverPhoto]
  );

  return <DesignAlbumContext.Provider value={value}>{children}</DesignAlbumContext.Provider>;
};

export const useDesignAlbum = () => {
  const context = useContext(DesignAlbumContext);
  if (!context) {
    throw new Error('useDesignAlbum must be used within a DesignAlbumProvider');
  }
  return context;
};

export const serializeSelectedPhotos = (photos: SelectedPhoto[]) => photos.map(serializeAsset);
