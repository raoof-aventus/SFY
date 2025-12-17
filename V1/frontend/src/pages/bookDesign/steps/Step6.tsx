import { ChangeEvent, DragEvent, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Upload, X } from 'lucide-react';
import {

  OrderData,
  UpdateOrderDataFn,
  UploadedPhoto,
} from '../types';
import { uploadImageToCloudinary, isCloudinaryConfigured } from '../../../utils/cloudinary';
import { generateMediaId, releaseObjectUrl } from '../../../utils/media';
import Cropper, { type Area } from 'react-easy-crop';
import 'react-easy-crop/react-easy-crop.css';

type Step6Props = {
  orderData: OrderData;
  updateOrderData: UpdateOrderDataFn;
  onNext: () => void;
  onBack: () => void;
};

const IMAGE_REQUIREMENTS: Record<number, { min: number; max: number }> = {
  20: { min: 10, max: 15 },
  25: { min: 12, max: 20 },
  30: { min: 15, max: 25 },
};

const MIN_ZOOM = 1;
const MAX_ZOOM = 3;
const ZOOM_STEP = 0.1;

const createImage = (url: string): Promise<HTMLImageElement> =>
  new Promise((resolve, reject) => {
    const image = new Image();
    image.crossOrigin = 'anonymous';
    image.onload = () => resolve(image);
    image.onerror = (error) => reject(error);
    image.src = url;
  });

const getCroppedImage = async (imageSrc: string, pixelCrop: Area): Promise<Blob> => {
  const image = await createImage(imageSrc);
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');

  if (!ctx) {
    throw new Error('Could not get canvas context for cropping');
  }

  canvas.width = pixelCrop.width;
  canvas.height = pixelCrop.height;

  ctx.drawImage(
    image,
    pixelCrop.x,
    pixelCrop.y,
    pixelCrop.width,
    pixelCrop.height,
    0,
    0,
    pixelCrop.width,
    pixelCrop.height
  );

  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          reject(new Error('Failed to create cropped image'));
          return;
        }
        resolve(blob);
      },
      'image/jpeg',
      1
    );
  });
};

export function Step6({ orderData, updateOrderData, onNext, onBack }: Step6Props) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const livePreviewUrlRef = useRef<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const uploadsEnabled = isCloudinaryConfigured();
  const photoUploadFolder = import.meta.env.VITE_CLOUDINARY_BOOK_FOLDER || 'book-projects';
  const [photoBeingCroppedId, setPhotoBeingCroppedId] = useState<string | null>(null);
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [croppedAreaPixels, setCroppedAreaPixels] = useState<Area | null>(null);
  const [livePreviewUrl, setLivePreviewUrl] = useState<string | null>(null);
  const [draggedPhotoIndex, setDraggedPhotoIndex] = useState<number | null>(null);
  const [dropTargetIndex, setDropTargetIndex] = useState<number | null>(null);
  

  const selectedPages = orderData.pages ?? 20;
  const imageRequirement = IMAGE_REQUIREMENTS[selectedPages] ?? {
    min: Math.max(1, selectedPages),
    max: selectedPages + 10,
  };

  const existingPhotos = useMemo(() => orderData.photos ?? [], [orderData.photos]);

  const uploadNewPhoto = useCallback(
    (photoId: string, file?: File) => {
      if (!uploadsEnabled || !file) {
        updateOrderData((previous) => ({
          photos: previous.photos.map((photo) => (photo.id === photoId ? { ...photo, status: 'uploaded' } : photo)),
        }));
        return;
      }
      uploadImageToCloudinary(file, { folder: photoUploadFolder })
        .then((result) => {
          updateOrderData((previous) => ({
            photos: previous.photos.map((photo) => {
              if (photo.id !== photoId) {
                return photo;
              }
              releaseObjectUrl(photo.url);
              return {
                ...photo,
                url: result.secureUrl || photo.url,
                remoteUrl: result.secureUrl || photo.remoteUrl || photo.url,
                status: 'uploaded',
                file: undefined,
              };
            }),
          }));
        })
        .catch((uploadError) => {
          console.error('Failed to upload photo', uploadError);
          updateOrderData((previous) => ({
            photos: previous.photos.map((photo) => (photo.id === photoId ? { ...photo, status: 'error' } : photo)),
          }));
        });
    },
    [photoUploadFolder, updateOrderData, uploadsEnabled]
  );

  const croppingPhoto = useMemo(
    () => existingPhotos.find((photo) => photo.id === photoBeingCroppedId) ?? null,
    [existingPhotos, photoBeingCroppedId]
  );

  useEffect(() => {
    if (photoBeingCroppedId && !croppingPhoto) {
      setPhotoBeingCroppedId(null);
    }
  }, [croppingPhoto, photoBeingCroppedId]);

  const clearLivePreview = useCallback(() => {
    if (livePreviewUrlRef.current) {
      releaseObjectUrl(livePreviewUrlRef.current);
      livePreviewUrlRef.current = null;
    }
    setLivePreviewUrl(null);
  }, []);

  useEffect(() => {
    if (!croppingPhoto || !croppedAreaPixels) {
      clearLivePreview();
      return;
    }

    let isCancelled = false;

    getCroppedImage(croppingPhoto.url, croppedAreaPixels)
      .then((blob) => {
        if (isCancelled) {
          return;
        }
        const previewUrl = URL.createObjectURL(blob);
        if (livePreviewUrlRef.current) {
          releaseObjectUrl(livePreviewUrlRef.current);
        }
        livePreviewUrlRef.current = previewUrl;
        setLivePreviewUrl(previewUrl);
      })
      .catch((previewError) => {
        if (!isCancelled) {
          console.error('Failed to render crop preview', previewError);
        }
      });

    return () => {
      isCancelled = true;
    };
  }, [croppingPhoto, croppedAreaPixels, clearLivePreview]);

  useEffect(() => {
    return () => {
      clearLivePreview();
    };
  }, [clearLivePreview]);

  const startCropping = useCallback((photoId: string) => {
    setPhotoBeingCroppedId(photoId);
    setCrop({ x: 0, y: 0 });
    setZoom(1);
    setCroppedAreaPixels(null);
  }, []);

  const handleCropComplete = useCallback((_: Area, croppedPixels: Area) => {
    setCroppedAreaPixels(croppedPixels);
  }, []);

  const handleZoomChange = useCallback((value: number) => {
    setZoom(Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, value)));
  }, []);

  const handleCropCancel = useCallback(() => {
    setPhotoBeingCroppedId(null);
  }, []);

  const handleCropSave = useCallback(async () => {
    if (!croppingPhoto || !croppedAreaPixels) {
      return;
    }

    try {
      const croppedBlob = await getCroppedImage(croppingPhoto.url, croppedAreaPixels);
      const fileName = croppingPhoto.originalFileName ?? `${croppingPhoto.id}.jpg`;
      const mimeType = croppingPhoto.file?.type || croppedBlob.type || 'image/jpeg';
      const croppedFile = new File([croppedBlob], fileName, { type: mimeType });
      const croppedUrl = URL.createObjectURL(croppedBlob);

      releaseObjectUrl(croppingPhoto.url);

      updateOrderData((previous) => ({
        photos: previous.photos.map((photo) => {
          if (photo.id !== croppingPhoto.id) {
            return photo;
          }
          return {
            ...photo,
            url: croppedUrl,
            file: croppedFile,
            remoteUrl: null,
            status: uploadsEnabled ? 'uploading' : 'uploaded',
          };
        }),
      }));

      setPhotoBeingCroppedId(null);

      if (uploadsEnabled) {
        uploadNewPhoto(croppingPhoto.id, croppedFile);
      }
    } catch (cropError) {
      console.error('Failed to crop photo', cropError);
      setError('Unable to crop the photo. Please try again.');
    }
  }, [croppingPhoto, croppedAreaPixels, updateOrderData, uploadsEnabled, uploadNewPhoto]);
  const successfulPhotos = useMemo(() => existingPhotos.filter((photo) => photo.status !== 'error'), [existingPhotos]);
  const hasPendingUploads = existingPhotos.some((photo) => photo.status === 'uploading');
  const totalPhotos = successfulPhotos.length;
  const canProceed = !hasPendingUploads && totalPhotos >= imageRequirement.min && totalPhotos <= imageRequirement.max;


  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files ?? []);
    if (files.length === 0) {
      return;
    }

    const prospectiveTotal = totalPhotos + files.length;
    if (prospectiveTotal > imageRequirement.max) {
      setError(`You can upload a maximum of ${imageRequirement.max} photos.`);
      return;
    }

    const newPhotos: UploadedPhoto[] = files.map((file) => {
      const previewUrl = URL.createObjectURL(file);
      return {
        id: generateMediaId(file),
        file,
        url: previewUrl,
        remoteUrl: null,
        originalFileName: file.name,
        fileSize: file.size,
        status: uploadsEnabled ? 'uploading' : 'uploaded',
      };
    });

    setError(null);
    updateOrderData((previous) => ({
      photos: [...previous.photos, ...newPhotos],
    }));
    newPhotos.forEach((photo) => uploadNewPhoto(photo.id, photo.file));
    event.target.value = '';
  };

  const removePhoto = (index: number) => {
    const nextPhotos = existingPhotos.filter((photo, photoIndex) => {
      if (photoIndex === index) {
        releaseObjectUrl(photo.url);
      }
      return photoIndex !== index;
    });
    updateOrderData({ photos: nextPhotos });
    if (error) {
      setError(null);
    }
  };

  const remainingRequired = Math.max(0, imageRequirement.min - totalPhotos);
  const handlePhotoDragStart = useCallback(
    (event: DragEvent<HTMLDivElement>, index: number) => {
      if (event.dataTransfer) {
        event.dataTransfer.effectAllowed = 'move';
        event.dataTransfer.setData('application/x-photo-index', String(index));
      }
      setDraggedPhotoIndex(index);
      setDropTargetIndex(index);
    },
    []
  );

  const handlePhotoDragOver = useCallback((event: DragEvent<HTMLDivElement>, index: number) => {
    event.preventDefault();
    setDropTargetIndex((current) => (current === index ? current : index));
  }, []);

  const handlePhotoDrop = useCallback(
    (event: DragEvent<HTMLDivElement>, index: number) => {
      event.preventDefault();
      const sourceValue = event.dataTransfer.getData('application/x-photo-index');
      const sourceIndex = draggedPhotoIndex ?? (sourceValue ? Number(sourceValue) : null);
      if (sourceIndex === null || Number.isNaN(sourceIndex) || sourceIndex === index) {
        setDropTargetIndex(null);
        setDraggedPhotoIndex(null);
        return;
      }
      updateOrderData((previous) => {
        const nextPhotos = [...previous.photos];
        const [moved] = nextPhotos.splice(sourceIndex, 1);
        nextPhotos.splice(index, 0, moved);
        return { photos: nextPhotos };
      });
      setDropTargetIndex(null);
      setDraggedPhotoIndex(null);
    },
    [draggedPhotoIndex, updateOrderData]
  );

  const handlePhotoDragEnd = useCallback(() => {
    setDraggedPhotoIndex(null);
    setDropTargetIndex(null);
  }, []);
  

  return (
    <section className="bg-white rounded-2xl shadow-xl p-6 sm:p-8 max-w-3xl w-full">
      <h2 className="akuStep1Title mb-3" style={{fontFamily: 'caveat,cursive', fontSize:"26px"}}
      >
        Step 6: Upload Photos
      </h2>
      

      <div className="mb-6">
        <p className="akuStep1subTitle mb-3 text-gray-700" style={{fontFamily: 'caveat,cursive', fontSize:"22px"}}
        >
          Upload minimum {imageRequirement.min} & up to {imageRequirement.max} photos
        </p>
        <p className="text-sm mb-4 text-gray-600" style={{ fontFamily: 'caveat,cursive', fontSize:"18px" }}>
          Photos uploaded: {totalPhotos} / {imageRequirement.max}
        </p>

        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="w-full border-2 border-dashed border-gray-300 rounded-xl p-10 sm:p-12 text-center transition-all hover:border-[#1a4d3f] hover:bg-gray-50"
        >
          <Upload className="w-12 h-12 mx-auto mb-4 text-gray-400" />
          <p className="text-lg mb-2" style={{ fontFamily: 'caveat,cursive', fontSize:"16px" }}>
            Choose photos
          </p>
          <p className="text-sm text-gray-500" style={{ fontFamily: 'caveat,cursive', fontSize:"16px" }}>
            Click to select files
          </p>
        </button>

        <input ref={fileInputRef} type="file" accept="image/*" multiple onChange={handleFileChange} className="hidden" />
      </div>

      {existingPhotos.length > 0 && (
        <div className="mb-6">
          <h3 className="text-lg mb-3" style={{ fontFamily: 'caveat,cursive', fontSize:"16px" }}>
            Selected Photos
          </h3>
          <p className="text-sm text-gray-600 mb-3" style={{ fontFamily: 'caveat,cursive', fontSize:"16px"  }}>
            Drag photos to reorder them. The order shown here will be used for the page sequence in your book.
          </p>
          <div className="grid grid-cols-3 sm:grid-cols-5 gap-3 max-h-64 overflow-y-auto">
            {existingPhotos.map((photo, index) => {
              const canDragPhoto = photo.status !== 'error';
              const isDragging = draggedPhotoIndex === index;
              const isDropTarget = dropTargetIndex === index && draggedPhotoIndex !== null;
              return (
                <div
                  key={photo.id}
                  className={`relative group transition ${isDragging ? 'opacity-60' : ''} ${
                    isDropTarget ? 'ring-2 ring-[#1a4d3f] ring-offset-2' : ''
                  }`}
                  draggable={canDragPhoto}
                  onDragStart={(event) => canDragPhoto && handlePhotoDragStart(event, index)}
                  onDragOver={(event) => handlePhotoDragOver(event, index)}
                  onDrop={(event) => handlePhotoDrop(event, index)}
                  onDragEnd={handlePhotoDragEnd}
                >
                  <span className="absolute top-1 left-1 z-10 rounded-full bg-[#1a4d3f] px-2 py-0.5 text-[10px] font-semibold text-white shadow">
                    Page {index + 1}
                  </span>
                  <img
                    src={photo.url}
                    alt={photo.originalFileName || 'Uploaded photo'}
                    className="w-full h-24 object-cover rounded-lg"
                  />
                  <div className="absolute inset-0 flex items-center justify-center rounded-lg bg-black/25 opacity-0 transition group-hover:opacity-100 pointer-events-none">
                    <button
                      type="button"
                      onClick={() => startCropping(photo.id)}
                      className="pointer-events-auto text-xs px-3 py-1 bg-white/90 text-[#1a4d3f] font-semibold rounded-full border border-[#1a4d3f] hover:bg-[#1a4d3f] hover:text-white transition"
                      aria-label={`Crop and zoom ${photo.originalFileName ?? 'photo'}`}
                    >
                      Crop & Zoom
                    </button>
                  </div>
                  {photo.status !== 'uploaded' && (
                    <div className="absolute inset-0 bg-black/50 text-white text-[11px] flex items-center justify-center rounded-lg">
                      {photo.status === 'uploading' ? 'Uploading...' : 'Upload failed'}
                    </div>
                  )}
                  <button
                    type="button"
                    onClick={() => removePhoto(index)}
                    className="absolute top-1 right-1 bg-red-500 text-white rounded-full p-1 opacity-0 group-hover:opacity-100 transition-opacity"
                    aria-label="Remove photo"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              );
            })}
          </div>
          {hasPendingUploads && (
            <p className="mt-2 text-xs text-[#6b7f7a]">Please wait for pending uploads to finish.</p>
          )}
        </div>
      )}

      {croppingPhoto && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div className="w-full max-w-3xl rounded-2xl bg-white p-6 shadow-2xl">
            <header className="mb-4 flex items-center justify-between">
              <h3 className="text-xl font-semibold" style={{ fontFamily: 'cursive' }}>
                Crop & Zoom
              </h3>
              <button
                type="button"
                onClick={handleCropCancel}
                className="text-sm text-gray-500 hover:text-gray-900 transition"
                aria-label="Close crop editor"
              >
                Cancel
              </button>
            </header>
            <div className="grid gap-6 md:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
              <div>
                <div className="relative h-80 w-full overflow-hidden rounded-xl bg-black">
                  <Cropper
                    image={croppingPhoto.url}
                    crop={crop}
                    zoom={zoom}
                    onCropChange={setCrop}
                    onCropComplete={handleCropComplete}
                    onZoomChange={setZoom}
                    showGrid={false}
                  />
                </div>
                <div className="mt-4 flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleZoomChange(zoom - ZOOM_STEP)}
                    className="rounded-full border border-gray-300 px-3 py-1 text-sm text-gray-700 hover:border-gray-500 transition"
                    aria-label="Zoom out"
                  >
                    -
                  </button>
                  <input
                    type="range"
                    min={MIN_ZOOM}
                    max={MAX_ZOOM}
                    step={ZOOM_STEP}
                    value={zoom}
                    onChange={(event) => handleZoomChange(Number(event.target.value))}
                    className="flex-1 accent-[#1a4d3f]"
                  />
                  <button
                    type="button"
                    onClick={() => handleZoomChange(zoom + ZOOM_STEP)}
                    className="rounded-full border border-gray-300 px-3 py-1 text-sm text-gray-700 hover:border-gray-500 transition"
                    aria-label="Zoom in"
                  >
                    +
                  </button>
                </div>
              </div>
              <div className="flex flex-col rounded-2xl border border-dashed border-gray-300 bg-gray-50 p-4">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-semibold text-gray-700" style={{ fontFamily: 'cursive' }}>
                    Live Preview
                  </p>
                  {croppedAreaPixels && (
                    <span className="text-xs text-gray-500">
                      {Math.round(croppedAreaPixels.width)} x {Math.round(croppedAreaPixels.height)} px
                    </span>
                  )}
                </div>
                <div className="mt-4 flex min-h-[12rem] items-center justify-center overflow-hidden rounded-xl bg-white shadow-inner">
                  {livePreviewUrl ? (
                    <img src={livePreviewUrl} alt="Cropped preview" className="max-h-60 max-w-full object-contain" />
                  ) : (
                    <p className="px-6 text-center text-xs text-gray-500">
                      Adjust the crop to preview exactly what will appear in your book.
                    </p>
                  )}
                </div>
              </div>
            </div>
            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                onClick={handleCropCancel}
                className="rounded-full border border-gray-300 px-5 py-2 text-sm font-semibold text-gray-700 hover:border-gray-500 transition"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleCropSave}
                className="rounded-full bg-[#1a4d3f] px-5 py-2 text-sm font-semibold text-white hover:bg-[#2a5d4f] transition"
              >
                Apply Crop
              </button>
            </div>
          </div>
        </div>
      )}

      {error && (
        <p className="text-sm text-red-500 mb-4" style={{ fontFamily: 'cursive' }}>
          {error}
        </p>
      )}
      {existingPhotos.some((photo) => photo.status === 'error') && (
        <p className="text-sm text-red-500 mb-4" style={{ fontFamily: 'cursive' }}>
          Remove or re-upload any photos that failed to upload.
        </p>
      )}

      {remainingRequired > 0 && totalPhotos > 0 && (
        <p className="text-sm text-red-500 mb-4" style={{ fontFamily: 'cursive' }}>
          Please upload at least {remainingRequired} more photo{remainingRequired > 1 ? 's' : ''}.
        </p>
      )}
      <div className="flex flex-col sm:flex-row justify-between gap-4 mt-8">
        <button
          type="button"
          onClick={onBack}
          className="px-6 sm:px-8 py-3 bg-gray-400 text-white rounded-full hover:bg-gray-500 transition-colors"
          style={{ fontFamily: 'Caveat, cursive', fontSize: '16px'}}
        >
          Back
        </button>
        <button
          type="button"
          onClick={onNext}
          disabled={!canProceed}
          className="px-6 sm:px-8 py-3 bg-[#1a4d3f] text-white rounded-full hover:bg-[#2a5d4f] transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          style={{fontFamily: 'Caveat, cursive', fontSize: '16px' }}
        >
          Next Step
        </button>
      </div>
    </section>
  );
}

export default Step6;
