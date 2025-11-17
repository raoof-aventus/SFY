import { ChangeEvent, useCallback, useMemo, useRef, useState } from 'react';
import { Upload, X } from 'lucide-react';
import { OrderData, UpdateOrderDataFn, UploadedPhoto } from '../types';
import { uploadImageToCloudinary, isCloudinaryConfigured } from '../../../utils/cloudinary';
import { generateMediaId, releaseObjectUrl } from '../../../utils/media';

type Step6Props = {
  orderData: OrderData;
  updateOrderData: UpdateOrderDataFn;
  onNext: () => void;
  onBack: () => void;
};

const IMAGE_REQUIREMENTS: Record<number, { min: number; max: number }> = {
  20: { min: 20, max: 30 },
  25: { min: 25, max: 35 },
  30: { min: 30, max: 40 },
};

export function Step6({ orderData, updateOrderData, onNext, onBack }: Step6Props) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [error, setError] = useState<string | null>(null);
  const uploadsEnabled = isCloudinaryConfigured();
  const photoUploadFolder = import.meta.env.VITE_CLOUDINARY_BOOK_FOLDER || 'book-projects';

  const selectedPages = orderData.pages ?? 20;
  const imageRequirement = IMAGE_REQUIREMENTS[selectedPages] ?? {
    min: Math.max(1, selectedPages),
    max: selectedPages + 10,
  };

  const existingPhotos = useMemo(() => orderData.photos ?? [], [orderData.photos]);
  const successfulPhotos = useMemo(() => existingPhotos.filter((photo) => photo.status !== 'error'), [existingPhotos]);
  const hasPendingUploads = existingPhotos.some((photo) => photo.status === 'uploading');
  const totalPhotos = successfulPhotos.length;
  const canProceed = !hasPendingUploads && totalPhotos >= imageRequirement.min && totalPhotos <= imageRequirement.max;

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

  return (
    <section className="bg-white rounded-2xl shadow-xl p-6 sm:p-8 max-w-3xl w-full">
      <h2 className="text-3xl sm:text-4xl mb-8" style={{ fontFamily: 'cursive' }}>
        Step 6: Upload Photos
      </h2>

      <div className="mb-6">
        <p className="text-lg mb-4 text-gray-700" style={{ fontFamily: 'cursive' }}>
          Upload minimum {imageRequirement.min} and up to {imageRequirement.max} photos
        </p>
        <p className="text-sm mb-4 text-gray-600" style={{ fontFamily: 'cursive' }}>
          Photos uploaded: {totalPhotos} / {imageRequirement.max}
        </p>

        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="w-full border-2 border-dashed border-gray-300 rounded-xl p-10 sm:p-12 text-center transition-all hover:border-[#1a4d3f] hover:bg-gray-50"
        >
          <Upload className="w-12 h-12 mx-auto mb-4 text-gray-400" />
          <p className="text-lg mb-2" style={{ fontFamily: 'cursive' }}>
            Choose photos
          </p>
          <p className="text-sm text-gray-500" style={{ fontFamily: 'cursive' }}>
            Click to select files
          </p>
        </button>

        <input ref={fileInputRef} type="file" accept="image/*" multiple onChange={handleFileChange} className="hidden" />
      </div>

      {existingPhotos.length > 0 && (
        <div className="mb-6">
          <h3 className="text-lg mb-3" style={{ fontFamily: 'cursive' }}>
            Selected Photos
          </h3>
          <div className="grid grid-cols-3 sm:grid-cols-5 gap-3 max-h-64 overflow-y-auto">
            {existingPhotos.map((photo, index) => (
              <div key={photo.id} className="relative group">
                <img
                  src={photo.url}
                  alt={photo.originalFileName || 'Uploaded photo'}
                  className="w-full h-24 object-cover rounded-lg"
                />
                {photo.status !== 'uploaded' && (
                  <div className="absolute inset-0 bg-black/50 text-white text-[11px] flex items-center justify-center rounded-lg">
                    {photo.status === 'uploading' ? 'Uploading…' : 'Upload failed'}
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
            ))}
          </div>
          {hasPendingUploads && (
            <p className="mt-2 text-xs text-[#6b7f7a]">Please wait for pending uploads to finish.</p>
          )}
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
          className="px-6 sm:px-8 py-3 bg-gray-800 text-white rounded-full hover:bg-gray-900 transition-colors"
          style={{ fontFamily: 'cursive' }}
        >
          Back
        </button>
        <button
          type="button"
          onClick={onNext}
          disabled={!canProceed}
          className="px-6 sm:px-8 py-3 bg-[#1a4d3f] text-white rounded-full hover:bg-[#2a5d4f] transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          style={{ fontFamily: 'cursive' }}
        >
          Next Step
        </button>
      </div>
    </section>
  );
}

export default Step6;
