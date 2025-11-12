import { createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { defaultCover, fontOptions, FontOption } from '../pages/design/constants';

export type SelectedPhoto = {
  id: string;
  file: File;
  url: string;
};

type CoverInfo = {
  coverPhoto: string;
  coverPhotoName: string;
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
  photos: SelectedPhoto[];
  addPhotos: (files: FileList | UploadableFile[]) => void;
  removePhoto: (photoId: string) => void;
  replacePhoto: (photoId: string, file: UploadableFile) => void;
  clearPhotos: () => void;
};

const DesignAlbumContext = createContext<DesignAlbumContextValue | undefined>(undefined);

type ProviderProps = {
  children: ReactNode;
};

const generatePhotoId = (file: File) =>
  `${file.name}-${file.size}-${file.lastModified}-${Math.random().toString(16).slice(2)}`;

const isBlobUrl = (url: string) => url.startsWith('blob:');

export const DesignAlbumProvider = ({ children }: ProviderProps) => {
  const [coverInfo, setCoverInfo] = useState<CoverInfo>({
    coverPhoto: defaultCover,
    coverPhotoName: 'Sample-cover.jpg',
    albumTitle: '',
    albumSubtitle: '',
    coverColor: '#0f3b2c',
    selectedFont: fontOptions[0],
    specialNotes: '',
    selectedPages: '20 Pages',
  });

  const [photos, setPhotos] = useState<SelectedPhoto[]>([]);

  const updateCoverInfo = (updates: Partial<CoverInfo>) => {
    setCoverInfo((prev) => ({
      ...prev,
      ...updates,
    }));
  };

  const addPhotos = useCallback((files: FileList | UploadableFile[]) => {
    const incoming = Array.isArray(files) ? files : Array.from(files);
    if (incoming.length === 0) {
      return;
    }

    setPhotos((prev) => {
      const next = [...prev];

      incoming.forEach((file) => {
        const existing = next.find(
          (photo) => photo.file.name === file.name && photo.file.size === file.size && photo.file.lastModified === file.lastModified
        );

        if (!existing) {
          const previewUrl = (file as UploadableFile).previewUrl;
          const url = previewUrl ?? URL.createObjectURL(file);
          next.push({
            id: generatePhotoId(file),
            file,
            url,
          });
        }
      });

      return next;
    });
  }, []);

  const removePhoto = useCallback((photoId: string) => {
    setPhotos((prev) => {
      const next = prev.filter((photo) => {
        if (photo.id === photoId) {
          if (isBlobUrl(photo.url)) {
            URL.revokeObjectURL(photo.url);
          }
          return false;
        }
        return true;
      });
      return next;
    });
  }, []);

  const replacePhoto = useCallback((photoId: string, file: UploadableFile) => {
    setPhotos((prev) =>
      prev.map((photo) => {
        if (photo.id !== photoId) {
          return photo;
        }
        if (isBlobUrl(photo.url)) {
          URL.revokeObjectURL(photo.url);
        }
        const previewUrl = file.previewUrl;
        const url = previewUrl ?? URL.createObjectURL(file);
        return {
          ...photo,
          file,
          url,
        };
      })
    );
  }, []);

  const clearPhotos = useCallback(() => {
    setPhotos((prev) => {
      prev.forEach((photo) => {
        if (isBlobUrl(photo.url)) {
          URL.revokeObjectURL(photo.url);
        }
      });
      return [];
    });
  }, []);

  useEffect(() => {
    return () => {
      photos.forEach((photo) => {
        if (isBlobUrl(photo.url)) {
          URL.revokeObjectURL(photo.url);
        }
      });
    };
  }, [photos]);

  const value = useMemo<DesignAlbumContextValue>(
    () => ({
      coverInfo,
      updateCoverInfo,
      photos,
      addPhotos,
      removePhoto,
      replacePhoto,
      clearPhotos,
    }),
    [coverInfo, photos, addPhotos, removePhoto, replacePhoto, clearPhotos]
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
