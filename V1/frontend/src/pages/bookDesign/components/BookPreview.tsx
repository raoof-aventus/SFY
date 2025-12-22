import { useEffect, useMemo, useRef, useState } from 'react';
import type { CSSProperties, MouseEvent as ReactMouseEvent, TouchEvent as ReactTouchEvent } from 'react';
import type { CoverPreviewTypography } from '../../AlbumDesign/FrontCoverPreview';
import {
  defaultSubtitlePosition,
  defaultTitlePosition,
  ImageType,
  OrderData,
  RecipientType,
  TextPosition,
} from '../types';
import adultAnim from '../../../assets/design-your-story/Adultanim.png';
import adultOriginal from '../../../assets/design-your-story/Adult.png';
import childAnim from '../../../assets/design-your-story/Childanim.png';
import childOriginal from '../../../assets/design-your-story/Child.png';
import { lightCoverFontColors, darkCoverFontColors } from '../steps/Step3';

type EditableTextKey = 'title' | 'subtitle';

type BookPreviewProps = {
  orderData: OrderData;
  currentStep: number;
  onUpdateTextPosition?: (target: EditableTextKey, position: TextPosition) => void;
};

const bookFontFamilyMap: Record<string, string> = {
  Canyon: "'Buffalo', cursive",
  Moon: "'Luna', cursive",
  // Rova: "'Rumba', cursive",
  Ember: "'Candal', cursive",
};

const getFontFamily = (font: string) => bookFontFamilyMap[font] ?? 'cursive';

const fontPreviewSettings: Record<string, CoverPreviewTypography> = {
  Canyon: {
    family: "'Buffalo', cursive",
    title: { size: '40px', lineHeight: '1.1' },
    subtitle: { size: '30px', lineHeight: '0.5' },
  },
  Moon: {
    family: "'Luna', cursive",
    title: { size: '18px', lineHeight: '1.9' },
    subtitle: { size: '14px', lineHeight: '1.5' },
  },
  // Rova: {
  //   family: "'Rumba', cursive",
  //   title: { size: '26px', lineHeight: '1.25' },
  //   subtitle: { size: '20px', lineHeight: '1.9' },
  // },
  Ember: {
    family: "'Candal', cursive",
    title: { size: '28px', lineHeight: '1.2' },
    subtitle: { size: '18px', lineHeight: '1.9' },
  },
};

const defaultTypography: CoverPreviewTypography = {
  family: "'Buffalo', cursive",
  title: { size: '24px', lineHeight: '1.2' },
  subtitle: { size: '18px', lineHeight: '1.4' },
};

const getFontPreviewTypography = (font?: string): CoverPreviewTypography => {
  if (!font) {
    return defaultTypography;
  }
  return (
    fontPreviewSettings[font] ?? {
      family: getFontFamily(font),
      title: { ...defaultTypography.title },
      subtitle: { ...defaultTypography.subtitle },
    }
  );
};

const LIGHT_COLOR_SET = new Set(lightCoverFontColors.map((color) => color.toLowerCase()));
const DARK_COLOR_SET = new Set(darkCoverFontColors.map((color) => color.toLowerCase()));

const getPreviewImage = (recipientType: RecipientType, imageType: ImageType) => {
  if (recipientType === 'CHILD') {
    return imageType === 'ANIME' ? childAnim : childOriginal;
  }

  if (recipientType === 'ADULT') {
    return imageType === 'ANIME' ? adultAnim : adultOriginal;
  }

  return undefined;
};

const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), max);

export function BookPreview({ orderData, currentStep, onUpdateTextPosition }: BookPreviewProps) {
  const textContainerRef = useRef<HTMLDivElement>(null);
  const [activeDrag, setActiveDrag] = useState<EditableTextKey | null>(null);
  const allowTextDrag = currentStep === 6 && Boolean(onUpdateTextPosition);
  const displayRecipientPreview = currentStep === 1;
  const displayCoverText = currentStep > 1;
  const coverColor = orderData.coverColor || '#0d3b2e';
  const previewCoverColor = currentStep <= 2 ? '#ecebd5' : coverColor;
  const normalizedCoverColor = coverColor.toLowerCase();
  const previewTextColor = useMemo(() => {
    if (LIGHT_COLOR_SET.has(normalizedCoverColor)) {
      return '#ffffff';
    }
    if (DARK_COLOR_SET.has(normalizedCoverColor)) {
      return '#000000';
    }
    return '#ffffff';
  }, [normalizedCoverColor]);
  const displayTitle = orderData.customTitle || 'Stories For You';
  const displaySubtitle = orderData.customSubtitle || '';
  const selectedTypography = useMemo(() => getFontPreviewTypography(orderData.font), [orderData.font]);
  const selectedFontFamily = selectedTypography.family;
  const titlePosition = useMemo<TextPosition>(
    () => ({
      top: orderData.titlePosition?.top ?? defaultTitlePosition.top,
      left: orderData.titlePosition?.left ?? defaultTitlePosition.left,
    }),
    [orderData.titlePosition],
  );
  const subtitlePosition = useMemo<TextPosition>(
    () => ({
      top: orderData.subtitlePosition?.top ?? defaultSubtitlePosition.top,
      left: orderData.subtitlePosition?.left ?? defaultSubtitlePosition.left,
    }),
    [orderData.subtitlePosition],
  );
  const recipientLabel =
    orderData.recipientType === 'CHILD'
      ? 'Child'
      : orderData.recipientType === 'ADULT'
      ? 'Adult'
      : '';
  const imageStyleLabel =
    orderData.imageType === 'ANIME' ? 'Anime' : orderData.imageType === 'ORIGINAL' ? 'Original' : '';
  // const bookSizeLabel =
  //   orderData.bookSize === '10x10' ? '10" x 10"' : orderData.bookSize === '8x8' ? '8" x 8"' : '';
  const previewImage =
    orderData.recipientType && orderData.imageType
      ? getPreviewImage(orderData.recipientType, orderData.imageType)
      : undefined;
  const previewWidthRem =
    orderData.bookSize === '10x10'
      ? 22
      : orderData.bookSize === '8x8'
      ? 20
      : 20;
  const previewHeightRem = (previewWidthRem * 9) / 16;

  useEffect(() => {
    if (!allowTextDrag && activeDrag) {
      setActiveDrag(null);
    }
  }, [activeDrag, allowTextDrag]);

  useEffect(() => {
    if (!allowTextDrag || !activeDrag || !onUpdateTextPosition) {
      return;
    }
    const handlePointerMove = (event: MouseEvent | TouchEvent) => {
      const container = textContainerRef.current;
      if (!container) {
        return;
      }
      const rect = container.getBoundingClientRect();
      if (!rect.width || !rect.height) {
        return;
      }
      const isTouch = 'touches' in event;
      const point = isTouch ? event.touches[0] : (event as MouseEvent);
      if (!point) {
        return;
      }
      if (isTouch) {
        event.preventDefault();
      }
      const relativeX = point.clientX - rect.left;
      const relativeY = point.clientY - rect.top;
      const leftPercent = clamp((relativeX / rect.width) * 100, 5, 95);
      const topPercent = clamp((relativeY / rect.height) * 100, 5, 95);
      onUpdateTextPosition(activeDrag, { top: topPercent, left: leftPercent });
    };
    const stopDragging = () => {
      setActiveDrag(null);
    };
    window.addEventListener('mousemove', handlePointerMove);
    window.addEventListener('touchmove', handlePointerMove, { passive: false });
    window.addEventListener('mouseup', stopDragging);
    window.addEventListener('touchend', stopDragging);
    window.addEventListener('touchcancel', stopDragging);
    return () => {
      window.removeEventListener('mousemove', handlePointerMove);
      window.removeEventListener('touchmove', handlePointerMove);
      window.removeEventListener('mouseup', stopDragging);
      window.removeEventListener('touchend', stopDragging);
      window.removeEventListener('touchcancel', stopDragging);
    };
  }, [activeDrag, allowTextDrag, onUpdateTextPosition]);

  const handlePointerDown =
    (target: EditableTextKey) => (event: ReactMouseEvent<HTMLParagraphElement> | ReactTouchEvent<HTMLParagraphElement>) => {
      if (!allowTextDrag) {
        return;
      }
      event.preventDefault();
      setActiveDrag(target);
    };

  const getTextStyle = (target: EditableTextKey, position: TextPosition) => {
    const cursorValue: CSSProperties['cursor'] | undefined = allowTextDrag
      ? activeDrag === target
        ? 'grabbing'
        : 'grab'
      : undefined;
    const userSelectValue: CSSProperties['userSelect'] | undefined = allowTextDrag ? 'none' : undefined;

    return {
      position: 'absolute' as const,
      top: `${position.top}%`,
      left: `${position.left}%`,
      transform: 'translate(-50%, -50%)',
      width: '90%',
      cursor: cursorValue,
      userSelect: userSelectValue,
      transition: allowTextDrag ? 'none' : 'transform 150ms ease, top 150ms ease, left 150ms ease',
    };
  };

  return (
    <aside
      className="w-full rounded-2xl shadow-[#1a4d3f]/5 backdrop-blur">
      <h2 className="text-lg font-semibold text-[#1a4d3f] mb-4 text-center">
        Live Preview
      </h2>
      <div className="flex flex-col items-center gap-6">
        <div
          className="relative overflow-hidden rounded-1xl shadow-2xl border border-black/5 transition-all duration-300 "
          style={{ backgroundColor: previewCoverColor, width: `18rem`, height: `18rem`,boxSizing: "border-box",}}
        >
          <div style={{ height: `${previewHeightRem}rem`, width: '100%', margin: '2px auto' }}>
            {displayRecipientPreview && previewImage ? (
              <img
                src={previewImage}
                alt={`${recipientLabel} ${imageStyleLabel} preview`}
                className="h-[160%] w-full object-cover"
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center text-[11px] text-white/80">
                
              </div>
            )}
          </div>
          <div
            ref={textContainerRef}
            className="relative px-6 py-10 text-center"
            style={{ fontFamily: selectedFontFamily, color: previewTextColor }}
          >
            {displayCoverText && (
              <>
                <p
                  className="text-2xl italic font-semibold drop-shadow-md"
                  style={{
                    ...getTextStyle('title', titlePosition),
                    fontFamily: selectedFontFamily,
                    fontSize: selectedTypography.title.size,
                    lineHeight: selectedTypography.title.lineHeight,
                    position: 'absolute',
                    top: '-90%',
                    left: '50%',
                    transform: 'translate(-50%, -50%)',
                    width: '90%',
                    transition: 'transform 150ms, top 150ms, left 150ms',
                    color: previewTextColor,
                  }}
                  onMouseDown={handlePointerDown('title')}
                  onTouchStart={handlePointerDown('title')}
                >
                  {displayTitle}
                </p>
                <p
                  className="text-sm mt-1 drop-shadow-sm"
                  style={{
                    ...getTextStyle('subtitle', subtitlePosition),
                    fontFamily: selectedFontFamily,
                    fontSize: selectedTypography.subtitle.size,
                    lineHeight: selectedTypography.subtitle.lineHeight,
                    position: 'absolute',
                    top: '0%',
                    left: '50%',
                    transform: 'translate(-50%, -50%)',
                    width: '90%',
                    transition: 'transform 150ms, top 150ms, left 150ms',
                    color: previewTextColor,
                  }}
                  onMouseDown={handlePointerDown('subtitle')}
                  onTouchStart={handlePointerDown('subtitle')}
                >
                  {displaySubtitle}
                </p>
              </>
            )}
            {currentStep >= 2 && currentStep <= 5 && (
            <p
              className="absolute bottom-4 left-1/2 -translate-x-1/2 text-xs opacity-90"
              style={{ fontFamily: 'Sarabun, sans-serif', fontSize: '14px', color: previewTextColor }}
            >
              Storiesforyou
            </p>
            )}
            {allowTextDrag && (
              <div className="absolute inset-x-6 top-2 text-[10px] uppercase tracking-[0.25em] text-white/80 pointer-events-none">
              
              </div>
            )}
          </div>
        </div>
        <div className="text-center text-gray-600 text-sm max-w-md px-1">
          <p className='desclaimertext'>
            Disclaimer : The picture above is just a sample of how your storybook will look. Your book will be customized completely according to your preferences once the order is confirmed.
          </p>
        </div>
        
      </div>
    </aside>
  );
}

export default BookPreview;
