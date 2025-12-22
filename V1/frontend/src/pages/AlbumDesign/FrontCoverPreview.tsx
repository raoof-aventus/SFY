import { useEffect, useRef, useState } from 'react';
import Cropper, { Area } from 'react-easy-crop';

import { FontOption, darkCoverFontColors, defaultCover, fontOptions, lightCoverFontColors } from './constants';

export type CoverPreviewTypography = {
  family: string;
  title: { size: string; lineHeight: string };
  subtitle: { size: string; lineHeight: string };
};

const fontPreviewSettings: Record<string, CoverPreviewTypography> = {
  Canyon: {
    family: "'Buffalo', cursive",
    title: { size: '30px', lineHeight: '1.1' },
    subtitle: { size: '20px', lineHeight: '1.5' },
  },
  Moon: {
    family: "'Luna', cursive",
    title: { size: '16px', lineHeight: '1.65' },
    subtitle: { size: '10px', lineHeight: '1.9' },
  },
  // Rova: {
  //   family: "'Rumba', cursive",
  //   title: { size: '20px', lineHeight: '1.25' },
  //   subtitle: { size: '16px', lineHeight: '1.9' },
  // },
  Ember: {
    family: "'Candal', cursive",
    title: { size: '18px', lineHeight: '1.3' },
    subtitle: { size: '14px', lineHeight: '1.4' },
  },
};

const fallbackFont = fontOptions[0];
const defaultTypography: CoverPreviewTypography = fallbackFont
  ? fontPreviewSettings[fallbackFont.label] ?? {
      family: fallbackFont.fontFamily,
      title: { size: '24px', lineHeight: '1.2' },
      subtitle: { size: '24px', lineHeight: '1.2' },
    }
  : {
      family: "'Buffalo', cursive",
      title: { size: '24px', lineHeight: '1.2' },
      subtitle: { size: '24px', lineHeight: '1.2' },
    };

const lightColorSet = new Set(lightCoverFontColors.map((color) => color.trim().toLowerCase()));
const darkColorSet = new Set(darkCoverFontColors.map((color) => color.trim().toLowerCase()));

export const FRONT_COVER_CANVAS_HEIGHT = 400;
export const FRONT_COVER_CANVAS_WIDTH = 400;
export const COVER_IMAGE_WIDTH = 350.22;
export const COVER_IMAGE_HEIGHT = 240;
export const COVER_IMAGE_ASPECT_RATIO = COVER_IMAGE_WIDTH / COVER_IMAGE_HEIGHT;

export type FrontCoverPreviewContent = {
  coverPhoto?: string | null;
  albumTitle?: string;
  albumSubtitle?: string;
  coverColor?: string;
  fontOption?: FontOption | null;
};

export const getCoverPreviewTypography = (fontOption?: FontOption | null): CoverPreviewTypography => {
  if (!fontOption) {
    return defaultTypography;
  }
  return (
    fontPreviewSettings[fontOption.label] ?? {
      family: fontOption.fontFamily,
      title: { ...defaultTypography.title },
      subtitle: { ...defaultTypography.subtitle },
    }
  );
};

export const getCoverPreviewTextColor = (coverColor?: string | null) => {
  if (!coverColor) {
    return '#ffffff';
  }
  const normalized = coverColor.trim().toLowerCase();
  if (lightColorSet.has(normalized)) {
    return '#ffffff';
  }
  if (darkColorSet.has(normalized)) {
    return '#000000';
  }
  return '#ffffff';
};

type FrontCoverPreviewCanvasProps = FrontCoverPreviewContent & {
  width?: number;
  height?: number;
  className?: string;
  showBadge?: boolean;
  badgeLabel?: string;
  brandLabel?: string;
};

export const FrontCoverPreviewCanvas = ({
  coverPhoto,
  albumTitle,
  albumSubtitle,
  coverColor,
  fontOption,
  width = FRONT_COVER_CANVAS_WIDTH,
  height = FRONT_COVER_CANVAS_HEIGHT,
  className = '',
  showBadge = false,
  badgeLabel = 'Front cover preview',
  brandLabel = 'Storiesforyou',
}: FrontCoverPreviewCanvasProps) => {
  const typography = getCoverPreviewTypography(fontOption);
  const previewTextColor = getCoverPreviewTextColor(coverColor);
  const previewImage = coverPhoto || defaultCover;
  const titleText = albumTitle?.trim() || 'Stories For You';
  const subtitleText = albumSubtitle?.trim() || '';

  return (
    <div
      className={`relative flex flex-col rounded-1xl border mobile-100
         border-[#e0eadf] p-6 shadow-xl shadow-[#133a27]/10 ${className}`}
      style={{
        backgroundColor: coverColor || '#0d3b2e',
        height,
        width,
        color: previewTextColor,
      }}
    >
      <div className="overflow-hidden rounded-none flex-shrink-0">
        <img src={previewImage} alt="Album preview cover" className="w-full h-56 object-cover sm:h-60" />
      </div>

      <div className=" flex flex-1 flex-col justify-center text-center mt-6">
        <p
          className="italic font-semibold"
          style={{
            fontFamily: typography.family,
            fontSize: typography.title.size,
            lineHeight: typography.title.lineHeight,
            color: previewTextColor,
          }}
        >
          {titleText}
        </p>
        <p
          className="mt-2"
          style={{
            fontFamily: typography.family,
            fontSize: typography.subtitle.size,
            lineHeight: typography.subtitle.lineHeight,
            color: previewTextColor,
          }}
        >
          {subtitleText}
        </p>
        
      </div>
      <div className="justify-center text-center ">


        <p
          className="text-lg font-semibold text-white drop-shadow-sm"
          style={{
            fontFamily: 'Sarabun, sans-serif',
            fontSize: '16px',
            justifyContent: "end",
            color: previewTextColor,
          }}
        >
          {brandLabel}
        </p>
      </div>

      {showBadge && (
        <div className="absolute top-4 right-4 bg-black/70 text-white text-xs font-semibold px-3 py-1.5 rounded-full">
          {badgeLabel}
        </div>
      )}
    </div>
  );
};

export type BackCoverPreviewCanvasProps = {
  backgroundColor?: string | null;
  width?: number;
  height?: number;
  brandLabel?: string;
  className?: string;
  textColor?: string;
};

export const BackCoverPreviewCanvas = ({
  backgroundColor,
  width = FRONT_COVER_CANVAS_WIDTH,
  height = FRONT_COVER_CANVAS_HEIGHT,
  brandLabel = 'Storiesforyou',
  className = '',
  textColor,
}: BackCoverPreviewCanvasProps) => {
  const resolvedTextColor = textColor ?? getCoverPreviewTextColor(backgroundColor);

  return (
    <div
      className={`w-full h-full rounded-1xl border border-white/40 shadow-inner flex flex-col items-center justify-end px-6 preview-canvas ${className}`}
      style={{ width, height, backgroundColor: backgroundColor || '#ffffff' }}
    >
      <p
        className="text-lg font-semibold mb-4"
        style={{
          fontFamily: 'Sarabun, sans-serif',
          fontSize: '16px',
          color: resolvedTextColor,
        }}
      >
        {brandLabel}
      </p>
    </div>
  );
};

const createImage = (url: string) =>
  new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.addEventListener('load', () => resolve(image));
    image.addEventListener('error', (error) => reject(error));
    image.setAttribute('crossOrigin', 'anonymous');
    image.src = url;
  });

const getCroppedImg = async (imageSrc: string, pixelCrop: Area): Promise<Blob> => {
  const image = await createImage(imageSrc);
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(pixelCrop.width);
  canvas.height = Math.round(pixelCrop.height);
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Unable to get canvas context');
  }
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
          reject(new Error('Canvas is empty'));
          return;
        }
        resolve(blob);
      },
      'image/jpeg',
      0.9
    );
  });
};

export type CropCoverModalProps = {
  imageSrc: string;
  onApply: (croppedBlob: Blob) => void;
  onCancel: () => void;
  aspect?: number;
  minZoom?: number;
  maxZoom?: number;
};

export const CropCoverModal = ({
  imageSrc,
  onApply,
  onCancel,
  aspect = COVER_IMAGE_ASPECT_RATIO,
  minZoom = 1,
  maxZoom = 3,
}: CropCoverModalProps) => {
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(minZoom);
  const [croppedAreaPixels, setCroppedAreaPixels] = useState<Area | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const previewUrlRef = useRef<string | null>(null);

  useEffect(() => {
    setCrop({ x: 0, y: 0 });
    setZoom(minZoom);
    setCroppedAreaPixels(null);
    setPreviewUrl(null);
  }, [imageSrc, minZoom]);

  useEffect(() => {
    let active = true;
    if (!croppedAreaPixels) {
      return () => {
        active = false;
      };
    }

    if (previewUrlRef.current) {
      URL.revokeObjectURL(previewUrlRef.current);
      previewUrlRef.current = null;
      setPreviewUrl(null);
    }

    getCroppedImg(imageSrc, croppedAreaPixels)
      .then((blob) => {
        if (!active) {
          return;
        }
        if (previewUrlRef.current) {
          URL.revokeObjectURL(previewUrlRef.current);
        }
        const url = URL.createObjectURL(blob);
        previewUrlRef.current = url;
        setPreviewUrl(url);
      })
      .catch(() => {
        /* ignore preview errors */
      });

    return () => {
      active = false;
    };
  }, [croppedAreaPixels, imageSrc]);

  useEffect(
    () => () => {
      if (previewUrlRef.current) {
        URL.revokeObjectURL(previewUrlRef.current);
      }
    },
    []
  );

  const handleApply = async () => {
    if (!croppedAreaPixels) {
      return;
    }
    try {
      const croppedBlob = await getCroppedImg(imageSrc, croppedAreaPixels);
      onApply(croppedBlob);
    } catch (error) {
      console.error('Failed to crop image', error);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 px-4 py-6">
      <div className="w-full max-w-4xl rounded-3xl bg-white p-6 shadow-2xl">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-[#133a27]">Crop cover photo</h2>
          <button
            type="button"
            onClick={onCancel}
            className="text-sm font-semibold text-[#133a27] transition hover:text-[#0b2a1e]"
          >
            Cancel
          </button>
        </div>
        <div className="grid gap-6 md:grid-cols-[1fr,200px]">
          <div className="relative h-72 overflow-hidden rounded-2xl bg-[#0d3b2e]">
            <Cropper
              image={imageSrc}
              crop={crop}
              zoom={zoom}
              aspect={aspect}
              minZoom={minZoom}
              maxZoom={maxZoom}
              onCropChange={setCrop}
              onCropComplete={(_, areaPixels) => setCroppedAreaPixels(areaPixels)}
              onZoomChange={setZoom}
              showGrid={false}
            />
          </div>
          <div className="flex flex-col gap-4">
            <div className="overflow-hidden rounded-2xl border border-[#e0eadf] bg-[#0d3b2e]/40 p-3">
              <p className="text-xs uppercase tracking-wide text-[#6b7f7a]">
                Live preview (matches the {COVER_IMAGE_WIDTH} x {COVER_IMAGE_HEIGHT} cover area)
              </p>
              <div
                className="mt-2 w-full overflow-hidden rounded-xl bg-[#0d3b2e]"
                style={{
                  aspectRatio: aspect,
                }}
              >
                <img
                  src={previewUrl || imageSrc}
                  alt="Cropped preview"
                  className="h-full w-full object-cover"
             
                />
              </div>
            </div>
            <label className="text-sm font-semibold text-[#133a27]">Zoom</label>
            <input
              type="range"
              min={minZoom}
              max={maxZoom}
              step={0.01}
              value={zoom}
              onChange={(event) => setZoom(Number(event.target.value))}
              className="h-2 cursor-pointer accent-[#133a27]"
            />
            <p className="text-xs text-[#6b7f7a]">
              Drag or scroll inside the rectangular crop area to pan. Zoom is limited to {minZoom}x - {maxZoom}x.
            </p>
            <div className="flex justify-end gap-3">
              <button
                type="button"
                onClick={onCancel}
                className="inline-flex items-center justify-center rounded-full border border-[#133a27] px-4 py-2 text-sm font-semibold text-[#133a27] transition hover:bg-[#133a27]/10"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleApply}
                disabled={!croppedAreaPixels}
                className="inline-flex items-center justify-center rounded-full bg-[#133a27] px-4 py-2 text-sm font-semibold text-white shadow-lg shadow-[#133a27]/30 transition hover:bg-[#0b2a1e] disabled:cursor-not-allowed disabled:bg-[#133a27]/60 disabled:shadow-none"
              >
                Apply
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
