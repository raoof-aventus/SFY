import { useEffect, useRef, useState } from 'react';
import { ArrowRight, UploadCloud } from 'lucide-react';
import { useDesignAlbum } from '../../context/DesignAlbumContext';
import { coverColors, defaultCover, fontOptions, getTotalPages, pageOptions } from './constants';
import { CropCoverModal, FrontCoverPreviewCanvas } from './FrontCoverPreview';
import './Step1Design.css';

const TITLE_CHAR_LIMIT = 30;
const SUBTITLE_CHAR_LIMIT = 22;

const clampTextLength = (value: string, limit: number) => {
  if (!value) {
    return '';
  }
  return value.length > limit ? value.slice(0, limit) : value;
};

type Step1Props = {
  onNavigateNext: () => void;
};

export const DesignAlbumStep1 = ({ onNavigateNext }: Step1Props) => {
  const { coverInfo, updateCoverInfo, uploadCoverPhoto } = useDesignAlbum();
  const [specialNotes, setSpecialNotes] = useState(coverInfo.specialNotes);
  const [isConfirmed, setIsConfirmed] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [isCropModalOpen, setIsCropModalOpen] = useState(false);
  const [croppingImageSrc, setCroppingImageSrc] = useState<string | null>(null);
  const [pendingCoverFile, setPendingCoverFile] = useState<File | null>(null);
  const previousBlobUrlRef = useRef<string | null>(null);
  const croppingSrcRef = useRef<string | null>(null);
  const totalPages = getTotalPages(coverInfo.selectedPages);
  const limitedAlbumTitle = clampTextLength(coverInfo.albumTitle, TITLE_CHAR_LIMIT);
  const limitedAlbumSubtitle = clampTextLength(coverInfo.albumSubtitle, SUBTITLE_CHAR_LIMIT);

  useEffect(() => {
    if (coverInfo.albumTitle !== limitedAlbumTitle) {
      updateCoverInfo({ albumTitle: limitedAlbumTitle });
    }
  }, [coverInfo.albumTitle, limitedAlbumTitle, updateCoverInfo]);

  useEffect(() => {
    if (coverInfo.albumSubtitle !== limitedAlbumSubtitle) {
      updateCoverInfo({ albumSubtitle: limitedAlbumSubtitle });
    }
  }, [coverInfo.albumSubtitle, limitedAlbumSubtitle, updateCoverInfo]);

  const trimmedTitle = limitedAlbumTitle.trim();
  const trimmedSubtitle = limitedAlbumSubtitle.trim();

  const defaultFont = fontOptions[0];
  const selectedFont = coverInfo.selectedFont ?? defaultFont;
  const selectedFontLabel = selectedFont?.label || '';

  const isCoverPhotoCustom = Boolean(coverInfo.coverPhoto) && coverInfo.coverPhoto !== defaultCover;
  const hasCoverColor = Boolean(coverInfo.coverColor);
  const hasFontSelection = Boolean(selectedFontLabel);
  const isFormValid = isCoverPhotoCustom && trimmedTitle.length > 0 && hasCoverColor && hasFontSelection;

  const openFilePicker = () => {
    fileInputRef.current?.click();
  };

  const closeCropModal = () => {
    if (croppingSrcRef.current) {
      URL.revokeObjectURL(croppingSrcRef.current);
      croppingSrcRef.current = null;
    }
    setCroppingImageSrc(null);
    setPendingCoverFile(null);
    setIsCropModalOpen(false);
  };

  const handleCropApply = async (croppedBlob: Blob) => {
    if (!pendingCoverFile) {
      return;
    }
    const fileName = pendingCoverFile.name || 'cover-photo.jpg';
    const fileType = croppedBlob.type || pendingCoverFile.type || 'image/jpeg';
    const croppedFile = new File([croppedBlob], fileName, { type: fileType });
    const blobUrl = URL.createObjectURL(croppedFile);

    if (previousBlobUrlRef.current) {
      URL.revokeObjectURL(previousBlobUrlRef.current);
    }
    previousBlobUrlRef.current = blobUrl;

    updateCoverInfo({
      coverPhoto: blobUrl,
      coverPhotoName: fileName,
    });
    uploadCoverPhoto(croppedFile);
    closeCropModal();
  };

  const handleCoverPhotoChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) {
      return;
    }

    const croppingUrl = URL.createObjectURL(file);
    if (croppingSrcRef.current) {
      URL.revokeObjectURL(croppingSrcRef.current);
    }
    croppingSrcRef.current = croppingUrl;
    setCroppingImageSrc(croppingUrl);
    setPendingCoverFile(file);
    setIsCropModalOpen(true);
  };

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!isConfirmed || !isFormValid) {
      return;
    }
    setIsSubmitting(true);
    updateCoverInfo({ specialNotes });
    setTimeout(() => {
      setIsSubmitting(false);
      onNavigateNext();
    }, 300);
  };

  return (
    <main className="bg-[#f8f8f8] py-14 px-4 sm:px-6">
      <div
        className="step1-grid mx-auto grid max-w-7xl gap-10 lg:grid-cols-[2fr_1fr]"
        style={{ maxWidth: '87rem' }}
      >
        <section className="rounded-3xl border border-[#e0eadf] bg-[#f8f8f8] px-6 py-8 shadow-2xl shadow-[#133a27]/10 sm:px-8 lg:px-10">
          <header className="mb-8 text-center sm:text-left">
            <h1
              className="text-2xl sm:text-3xl font-semibold text-[#133a27] caveat-font"
              style={{
                fontSize: '26px',
                lineHeight: '1.25rem',
                fontFamily: "'Caveat', cursive",
              }}
            >
              Design Your Album
            </h1>
          </header>

          <form className="space-y-10" onSubmit={handleSubmit}>
            <fieldset className="step1-form-grid grid gap-6 md:grid-cols-2 lg:grid-cols-3 aku-margin-bottom-10">
              <div
                className="flex flex-col gap-2 text-sm font-semibold text-[#133a27] caveat-font"
                style={{
                  fontSize: '22px',
                  lineHeight: '1.25rem',
                  fontFamily: "'Caveat', cursive",
                }}
              >
                <span className="caveat-font">Choose Cover Photo*</span>
                <button
                  type="button"
                  onClick={openFilePicker}
                  className="group flex items-center justify-center gap-2 rounded-lg border border-dashed border-[#9ab0a8] bg-[#ffffff] px-4 py-3 text-sm font-medium text-[#133a27] transition hover:border-[#133a27] hover:bg-[#f1ede4] focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#133a27]"
                >
                  <UploadCloud size={18} className="text-[#133a27]" />
                  <span style={{ fontSize: '22px' }}>Upload Cover Photo</span>
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={handleCoverPhotoChange}
                />
                <p className="text-xs font-normal text-[#6b7f7a]" style={{fontFamily: "'Caveat', cursive",  }}>
                  {coverInfo.coverPhotoName
                    ? `Selected: ${coverInfo.coverPhotoName}`
                    : 'JPG or PNG - up to 10MB'}
                </p>
                {coverInfo.coverPhotoStatus === 'uploading' && (
                  <p className="text-xs font-semibold text-[#133a27]"style={{fontFamily: "'Caveat', cursive", fontSize:"16px" }}>Uploading cover photo...</p>
                )}
                {coverInfo.coverPhotoStatus === 'error' && (
                  <p className="text-xs font-semibold text-red-600"style={{fontFamily: "'Caveat', cursive", fontSize:"16px" }}>Upload failed. Please try again.</p>
                )}
                {!isCoverPhotoCustom && (
                  <p className="text-xs font-semibold text-red-600"style={{fontFamily: "'Caveat', cursive", fontSize:"16px" }}>Upload a custom cover</p>
                )}
              </div>

              <label
                className="flex flex-col gap-2 text-sm font-semibold text-[#133a27] caveat-font"
                style={{
                  fontSize: '22px',
                  lineHeight: '1.25rem',
                  fontFamily: "'Caveat', cursive",
                }}
              >
                <span className="caveat-font">Album Title*</span>
                <input
                  type="text"
                  maxLength={TITLE_CHAR_LIMIT}
                  value={limitedAlbumTitle}
                  onChange={(event) =>
                    updateCoverInfo({
                      albumTitle: clampTextLength(event.target.value, TITLE_CHAR_LIMIT),
                    })
                  }
                  placeholder="Stories For You"
                  className="rounded-lg border border-[#d7e3db] px-4 py-2 text-sm text-[#133a27] placeholder:text-[#9ab0a8] focus:border-[#133a27] focus:outline-none focus:ring-2 focus:ring-[#133a27]/40"
                  style={{ fontFamily: 'caveat,cursive', fontSize:"22px"   }}
                />
                <p className="text-xs font-normal text-[#6b7f7a]"style={{fontFamily: "'Caveat', cursive", fontSize:"16px" }}>
                  Up to {TITLE_CHAR_LIMIT} characters.
                </p>
                {!trimmedTitle && (
                  <p className="text-xs font-semibold text-red-600"style={{fontFamily: "'Caveat', cursive",fontSize:"16px" }}>
                    Album title is required.
                  </p>
                )}
              </label>

              <label
                className="flex flex-col gap-2 text-sm font-semibold text-[#133a27] caveat-font"
                style={{
                  fontSize: '22px',
                  lineHeight: '1.25rem',
                  fontFamily: "'Caveat', cursive",
                }}
              >
                <span className="caveat-font">Album Sub Title </span>
                <input
                  type="text"
                  maxLength={SUBTITLE_CHAR_LIMIT}
                  value={limitedAlbumSubtitle}
                  onChange={(event) =>
                    updateCoverInfo({
                      albumSubtitle: clampTextLength(event.target.value, SUBTITLE_CHAR_LIMIT),
                    })
                  }
                  placeholder="2025 - Family Edition"
                  className="rounded-lg border border-[#d7e3db] px-4 py-2 text-sm text-[#133a27] placeholder:text-[#9ab0a8] focus:border-[#133a27] focus:outline-none focus:ring-2 focus:ring-[#133a27]/40"
                  style={{ fontFamily: 'caveat,cursive', fontSize:"22px"  }}
                />
                <p className="text-xs font-normal text-[#6b7f7a]"style={{fontFamily: "'Caveat', cursive",fontSize:"16px" }}>
                  Up to {SUBTITLE_CHAR_LIMIT} characters. Optional
                </p>
                {!trimmedSubtitle && (
                  <p className="text-xs font-normal text-[#6b7f7a]"style={{display:'none'}}></p>
                )}
              </label>
            </fieldset>

            <section className='mobile-margin-10'>
              <p
                className="mb-4 text-sm font-semibold text-[#133a27] caveat-font"
                style={{
                  fontSize: '22px',
                  lineHeight: '1.25rem',
                  fontFamily: "'Caveat', cursive",
                }}
              >
                Select Cover Color*
              </p>
              <div className="flex flex-wrap gap-3">
                {coverColors.map((color) => (
                  <button
                    key={color}
                    type="button"
                    onClick={() => updateCoverInfo({ coverColor: color })}
                    className={`h-9 w-9 rounded-full border transition-transform duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#133a27] ${
                      coverInfo.coverColor === color
                        ? 'border-[#133a27] ring-2 ring-[#133a27]/40 hover:-translate-y-1'
                        : 'border-[#d7e3db] hover:-translate-y-1'
                    }`}
                    style={{ backgroundColor: color }}
                    aria-label={`Select color ${color}`}
                  />
                ))}
              </div>
            </section>

            <section className='mobile-margin-10'>
              <p
                className="mb-4 text-sm font-semibold text-[#133a27] caveat-font"
                style={{
                  fontSize: '22px',
                  lineHeight: '1.25rem',
                  fontFamily: "'Caveat', cursive",
                }}
              >
                Select a Font*
              </p>
              <div className="flex flex-wrap gap-4">
                {fontOptions.map((font) => (
                  <button
                    key={font.label}
                    type="button"
                    onClick={() => updateCoverInfo({ selectedFont: font })}
                    className={`min-w-[92px] rounded-md border px-4 py-2 text-sm font-semibold shadow transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#133a27] ${
                      selectedFontLabel === font.label
                        ? 'border-[#133a27] bg-[#133a27] text-white shadow-lg shadow-[#133a27]/30'
                        : 'border-[#d7e3db] bg-white text-[#133a27] hover:-translate-y-1'
                    }`}
                    style={{ fontFamily: font.fontFamily }}
                  >
                    {font.label}
                  </button>
                ))}
              </div>
            </section>

           <section className="mobile-margin-10">
  <label
    className="flex flex-col gap-3 text-sm font-semibold text-[#133a27] caveat-font"
    style={{
      fontSize: "22px",
      lineHeight: "1.25rem",
      fontFamily: "'Caveat', cursive",
    }}
  >
    <span className="caveat-font">Special Notes*</span>

    <textarea
      rows={6}
      maxLength={5000}
      value={specialNotes}
      onChange={(event) => setSpecialNotes(event.target.value)}
      placeholder="Add your special moments..."
      className="rounded-lg border border-[#d7e3db] px-4 py-3 text-sm text-[#133a27] placeholder:text-[#9ab0a8] focus:border-[#133a27] focus:outline-none focus:ring-2 focus:ring-[#133a27]/40"
      style={{ fontSize: "24px", fontFamily: "'Caveat', cursive", textTransform: "capitalize" }}
    />
  </label>
</section>

            <section className='mobile-margin-10'>
              <p
                className="mb-2 text-sm font-semibold text-[#133a27] caveat-font"
                style={{
                  fontSize: '22px',
                  lineHeight: '1.25rem',
                  fontFamily: "'Caveat', cursive",
                }}
              >
                Select number of pages*
              </p>
              <div className="flex flex-wrap gap-4">
                {pageOptions.map((option) => (
                  <button
                    key={option}
                    type="button"
                    onClick={() => updateCoverInfo({ selectedPages: option })}
                    className={`flex flex-col items-center rounded-lg px-6 py-3 text-sm font-semibold transition-all text-center focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#133a27] ${
                      coverInfo.selectedPages === option
                        ? 'bg-[#133a27] text-white shadow-lg shadow-[#133a27]/30'
                        : 'border border-[#d7e3db] bg-white text-[#133a27] hover:-translate-y-1'
                    }`}
                  style={{fontFamily: "'Caveat', cursive"}}>
                    <span>{option}</span>
                    <span className="text-xs font-normal text-[#f5c454]"></span>
                  </button>
                ))}
              </div>
              <p className="mt-3 text-xs text-[#6b7f7a]"style={{fontFamily: "'Caveat', cursive", fontSize:"16px"  }}>
                Your album will include{' '}
                <span className="font-semibold text-[#133a27]">{totalPages}</span> total pages
                (including front and back covers).
              </p>
            </section>

            <label className="flex items-center gap-3 text-sm text-[#133a27]"style={{fontFamily: 'caveat,cursive', fontSize:"22px"  }}>
              <input
                type="checkbox"
                className="h-4 w-4 rounded border-[#d7e3db] text-[#133a27] focus:ring-[#133a27]"
                checked={isConfirmed}
                onChange={(event) => setIsConfirmed(event.target.checked)}
              />
              I confirm the above details are correct.
            </label>

            <button
              type="submit"
              disabled={!isConfirmed || isSubmitting || !isFormValid}
              className="inline-flex items-center justify-center gap-3 rounded-full bg-[#133a27] px-6 sm:px-8 py-3 text-sm font-semibold text-white shadow-lg shadow-[#133a27]/20 transition-transform hover:-translate-y-0.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#133a27] disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:translate-y-0"
            >
              <span className="caveat-font"style={{fontFamily: 'caveat,cursive', fontSize:"16px"  }}>{isSubmitting ? 'Saving...' : 'Proceed'}</span>
              <ArrowRight size={18} />
            </button>
            {!isFormValid && (
              <p className="text-xs font-semibold text-red-600"style={{fontFamily: "'Caveat', cursive", fontSize:"16px"  }}>
                Complete the cover photo, album title, color, and font selections to continue.
              </p>
            )}
          </form>
        </section>

        <aside className="flex flex-col items-center justify-top gap-2 mobileblock">
          <div className="front-cover-preview">
            <FrontCoverPreviewCanvas
              albumTitle={trimmedTitle}
              albumSubtitle={trimmedSubtitle}
              coverPhoto={coverInfo.coverPhoto}
              coverColor={coverInfo.coverColor}
              fontOption={selectedFont}
            />
          </div>
          {isCropModalOpen && croppingImageSrc && (
            <CropCoverModal
              imageSrc={croppingImageSrc}
              onApply={handleCropApply}
              onCancel={closeCropModal}
            />
          )}
          <div className="mt-4 text-center px-2">
            <p
              className="desclaimertext"
              style={{ fontFamily: "'Caveat', cursive" }}
            >
              Disclaimer : The picture above is just a sample of how your storybook will look. Your book will be
              customized completely according to your preferences once the order is confirmed.
            </p>
          </div>
        </aside>
      </div>
    </main>
  );
};
