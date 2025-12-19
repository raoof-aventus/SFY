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

export const FRONT_COVER_CANVAS_HEIGHT = 370;
export const FRONT_COVER_CANVAS_WIDTH = 370;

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
  const subtitleText = albumSubtitle?.trim() || '2025';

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
          className="mt-1"
          style={{
            fontFamily: typography.family,
            fontSize: typography.subtitle.size,
            lineHeight: typography.subtitle.lineHeight,
            color: previewTextColor,
          }}
        >
          {subtitleText}
        </p>
        <p
          className="text-lg font-semibold text-white drop-shadow-sm"
          style={{
            fontFamily: 'Sarabun, sans-serif',
            fontSize: '14px',
            justifyContent: "flex-end",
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
