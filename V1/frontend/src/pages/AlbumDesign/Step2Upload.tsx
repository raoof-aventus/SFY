import { ChangeEvent, DragEvent, useRef, useState } from 'react';
import { ImagePlus } from 'lucide-react';
import { useDesignAlbum } from '../../context/DesignAlbumContext';
import { MAX_PHOTOS, MIN_PHOTOS } from './constants';

type Step2Props = {
  onNavigateBack: () => void;
  onNavigateNext: () => void;
};

export const DesignAlbumStep2 = ({ onNavigateBack, onNavigateNext }: Step2Props) => {
  const { photos, addPhotos, removePhoto } = useDesignAlbum();
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const hasPendingUploads = photos.some((photo) => photo.status === 'uploading');
  const hasErroredPhoto = photos.some((photo) => photo.status === 'error');
  const validPhotos = photos.filter((photo) => photo.status !== 'error');

  const handleChooseClick = () => {
    fileInputRef.current?.click();
  };

  const handleInputChange = (event: ChangeEvent<HTMLInputElement>) => {
    if (!event.target.files) {
      return;
    }
    addPhotos(event.target.files);
    event.target.value = '';
    setUploadError(null);
  };

  const preventDefaults = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.stopPropagation();
  };

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    preventDefaults(event);
    addPhotos(event.dataTransfer.files);
    setUploadError(null);
  };

  const handleUpload = () => {
    if (hasPendingUploads) {
      setUploadError('Please wait for all photos to finish uploading.');
      return;
    }
    if (hasErroredPhoto) {
      setUploadError('Remove or replace any photos that failed to upload.');
      return;
    }
    if (validPhotos.length < MIN_PHOTOS) {
      setUploadError(`Please select at least ${MIN_PHOTOS} photos before continuing.`);
      return;
    }
    if (validPhotos.length > MAX_PHOTOS) {
      setUploadError(`You can upload up to ${MAX_PHOTOS} photos.`);
      return;
    }
    setUploadError(null);
    setIsUploading(true);
    setTimeout(() => {
      setIsUploading(false);
      onNavigateNext();
    }, 400);
  };

  return (
    <main className="bg-[#f5f1e8] py-14 px-4 sm:px-6">
      <div className="mx-auto max-w-4xl space-y-8">
        <header className="text-center">
          <h1 className="text-2xl sm:text-3xl font-serif text-[#1a4d3a]">Upload Photos</h1>
          <p className="mt-3 text-sm text-[#6b7f7a]">
            Upload between {MIN_PHOTOS} and {MAX_PHOTOS} photos for your album. Drag and drop or use the button below.
          </p>
        </header>

        <div
          role="button"
          tabIndex={0}
          onClick={handleChooseClick}
          onKeyDown={(event) => {
            if (event.key === 'Enter' || event.key === ' ') {
              event.preventDefault();
              handleChooseClick();
            }
          }}
          onDragEnter={preventDefaults}
          onDragOver={preventDefaults}
          onDrop={handleDrop}
          className="flex min-h-[200px] flex-col items-center justify-center gap-3 rounded-3xl border-2 border-dashed border-[#d7e3db] bg-white px-6 py-10 text-center text-sm text-[#1a4d3a] shadow-sm transition hover:border-[#1a4d3a]"
        >
          <ImagePlus size={28} className="text-[#1a4d3a]" />
          <p className="font-semibold">Drag images here or click to choose files</p>
          <p className="text-xs text-[#6b7f7a]">
            Supported formats: JPG, PNG. Selected {validPhotos.length} / {MAX_PHOTOS}.
          </p>
        </div>

        <input ref={fileInputRef} type="file" accept="image/*" multiple className="hidden" onChange={handleInputChange} />

        {uploadError && (
          <p className="text-sm font-semibold text-[#8b0e13]" role="alert">
            {uploadError}
          </p>
        )}

        {photos.length > 0 && (
          <section className="rounded-3xl border border-[#e0eadf] bg-white p-6 shadow">
            <h2 className="text-sm font-semibold text-[#1a4d3a]">Selected Photos</h2>
            <ul className="mt-4 grid gap-3 text-xs text-[#1a4d3a] sm:grid-cols-2">
              {photos.map((photo) => (
                <li
                  key={photo.id}
                  className="flex items-start gap-3 rounded-2xl border border-[#d7e3db] bg-[#f9f6f0] p-3 shadow-sm"
                >
                  <img
                    src={photo.url}
                    alt={photo.originalFileName || photo.file?.name || 'Uploaded photo'}
                    className="h-14 w-14 rounded-lg object-cover"
                  />
                  <div className="flex-1">
                    <p className="font-semibold">{photo.originalFileName || photo.file?.name || 'Uploaded photo'}</p>
                    <p className="text-[11px] text-[#6b7f7a]">
                      {((photo.file?.size ?? photo.fileSize ?? 0) / 1024 / 1024).toFixed(2)} MB
                      {photo.status === 'uploading' && ' • Uploading...'}
                      {photo.status === 'error' && ' • Upload failed'}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => removePhoto(photo.id)}
                    className="rounded-full border border-transparent px-2 py-1 text-[11px] font-semibold text-[#8b0e13] transition hover:border-[#8b0e13]"
                  >
                    Remove
                  </button>
                </li>
              ))}
            </ul>
          </section>
        )}

        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <button
            type="button"
            onClick={onNavigateBack}
            className="inline-flex items-center justify-center rounded-full border border-[#d7e3db] px-6 py-2 text-sm font-semibold text-[#1a4d3a] transition hover:-translate-y-0.5 hover:border-[#1a4d3a]"
          >
            Back
          </button>
          <button
            type="button"
            onClick={handleUpload}
            disabled={isUploading}
            className="inline-flex items-center justify-center rounded-full bg-[#1a4d3a] px-6 py-2 text-sm font-semibold text-white shadow transition hover:-translate-y-0.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#1a4d3a] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isUploading ? 'Processing...' : 'Continue'}
          </button>
        </div>
      </div>
    </main>
  );
};
