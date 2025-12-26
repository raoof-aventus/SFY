import { memo, useLayoutEffect, useRef, useState } from 'react';
import { AlertTriangle } from 'lucide-react';

import { AlbumPage, AlbumSlot, getLayoutTemplate } from './layouts';
import {
  FrontCoverPreviewCanvas,
  FRONT_COVER_CANVAS_HEIGHT,
  FRONT_COVER_CANVAS_WIDTH,
} from './FrontCoverPreview';
import type { FrontCoverPreviewContent } from './FrontCoverPreview';
import { SelectedPhoto } from '../../context/DesignAlbumContext';

export const PAGE_PREVIEW_DIMENSION = 170;

/* -------------------------------- Slot Preview -------------------------------- */

const renderSlotPreview = (
  slot: AlbumSlot,
  photoMap: Map<string, SelectedPhoto>
) => {
  const placeholderClasses =
    'flex h-full w-full flex-col items-center justify-center gap-1 rounded-sm border border-dashed bg-gray-50 border-gray-300 text-[10px] uppercase tracking-wide text-gray-400';

  const croppedUrl = slot.croppedImage?.url;
  if (croppedUrl) {
    return (
      <div className="h-full w-full overflow-hidden rounded-sm">
        <img src={croppedUrl} alt="Cropped photo" className="h-full w-full object-cover" />
      </div>
    );
  }

  if (!slot.imageId) {
    return (
      <div className={placeholderClasses}>
        <AlertTriangle className="h-3.5 w-3.5 text-gray-400" />
        <span>Empty</span>
      </div>
    );
  }

  const photo = photoMap.get(slot.imageId);

  if (!photo) {
    return (
      <div className="flex h-full w-full items-center justify-center gap-1 overflow-hidden rounded-sm border border-amber-300 bg-amber-50 text-amber-600">
        <AlertTriangle className="h-3.5 w-3.5 text-amber-500" />
        <span>Missing</span>
      </div>
    );
  }

  const rotation = slot.rotation ?? 0;
  const zoom = slot.zoom ?? 1;
  const offsetX = slot.offsetX ?? 0;
  const offsetY = slot.offsetY ?? 0;

  const objectPositionX = Math.max(0, Math.min(100, 50 + offsetX * 100));
  const objectPositionY = Math.max(0, Math.min(100, 50 + offsetY * 100));

  return (
    <div className="h-full w-full overflow-hidden rounded-sm">
      <img
        src={photo.url}
        alt={photo.originalFileName || photo.file?.name || 'Uploaded photo'}
        className="h-full w-full object-cover"
        style={{
          transform: `scale(${zoom}) rotate(${rotation}deg)`,
          objectPosition: `${objectPositionX}% ${objectPositionY}%`,
        }}
      />
    </div>
  );
};

/* -------------------------------- Page Preview -------------------------------- */

type PagePreviewProps = {
  page: AlbumPage;
  photoMap: Map<string, SelectedPhoto>;
  frontCoverPreview: FrontCoverPreviewContent;
  className?: string;
};

export const SharedPagePreview = memo(
  ({ page, photoMap, frontCoverPreview, className }: PagePreviewProps) => {
    const previewRef = useRef<HTMLDivElement | null>(null);
    const [availableSize, setAvailableSize] = useState(PAGE_PREVIEW_DIMENSION);

    useLayoutEffect(() => {
      if (page.id !== 'front-cover') {
        setAvailableSize(PAGE_PREVIEW_DIMENSION);
        return;
      }

      const node = previewRef.current;
      if (!node) return;

      const updateSize = () => {
        const rect = node.getBoundingClientRect();
        const nextSize = Math.min(
          rect.width,
          rect.height,
          PAGE_PREVIEW_DIMENSION
        );
        if (nextSize > 0) setAvailableSize(nextSize);
      };

      updateSize();

      const observer = new ResizeObserver(updateSize);
      observer.observe(node);

      return () => observer.disconnect();
    }, [page.id]);

    /* ---------------------------- Front Cover ---------------------------- */

    if (page.id === 'front-cover') {
      const scale = Math.min(
        1,
        availableSize /
          Math.max(FRONT_COVER_CANVAS_WIDTH, FRONT_COVER_CANVAS_HEIGHT)
      );

      return (
        <div
          ref={previewRef}
          className={`flex h-full w-full items-center justify-center overflow-hidden rounded-1xl border border-gray-200 bg-white shadow-sm ${
            className ?? ''
          }`}
          style={{ aspectRatio: '1 / 1' }}
        >
          <div className="flex h-full w-full items-center justify-center overflow-hidden">
            <div
              style={{
                width: FRONT_COVER_CANVAS_WIDTH,
                height: FRONT_COVER_CANVAS_HEIGHT,
                transform: `scale(${scale})`,
                transformOrigin: 'center',
              }}
            >
              <FrontCoverPreviewCanvas
                coverPhoto={frontCoverPreview.coverPhoto}
                albumTitle={frontCoverPreview.albumTitle}
                albumSubtitle={frontCoverPreview.albumSubtitle}
                coverColor={frontCoverPreview.coverColor}
                fontOption={frontCoverPreview.fontOption}
                width={FRONT_COVER_CANVAS_WIDTH}
                height={FRONT_COVER_CANVAS_HEIGHT}
                className="h-full w-full"
                showBadge={false}
              />
            </div>
          </div>
        </div>
      );
    }

    /* ----------------------------- Back Cover ----------------------------- */

    if (page.id === 'back-cover') {
      return (
        <div
          className="relative flex h-full w-full flex-col items-center justify-end overflow-hidden rounded-1xl border border-gray-200 bg-white px-6 pb-4 shadow-sm"
          style={{ backgroundColor: page.background || '#d5e597' }}
        >
          <p
            className="mb-0 text-center text-base font-semibold"
            style={{
              fontFamily: 'Sarabun, sans-serif',
              letterSpacing: '0.01em',
              color: '#000',
              justifyContent: 'end',
              fontSize: '12px',
            }}
          >
            Storiesforyou
          </p>
        </div>
      );
    }

    /* ----------------------------- Inner Pages ----------------------------- */

    const template = getLayoutTemplate(page.layoutId);
    const captionText = page.text?.trim() ?? '';
    const hasCaption = captionText.length > 0;
    const captionPosition = page.captionPosition ?? 'bottom';
    const isCaptionTop = captionPosition === 'top';
    const captionElement = hasCaption ? (
      <p className="shrink-0 text-center text-[8px] font-medium leading-tight text-gray-700">
        {captionText}
      </p>
    ) : null;

    return (
      <div className="relative flex h-full w-full flex-col overflow-hidden rounded-1xl border border-gray-200 bg-white shadow-sm">
        <div
          className={`flex h-full w-full flex-col overflow-hidden ${
            hasCaption ? 'gap-1 p-2' : 'p-2'
          }`}
          style={{ backgroundColor: page.background }}
        >
          {isCaptionTop && captionElement}
          <div className={`grid flex-1 min-h-0 ${template.canvasClass}`}>
            {page.slots.length > 0
              ? page.slots.map((slot) => (
                  <div
                    key={slot.id}
                    className="h-full w-full min-h-0 overflow-hidden rounded-xl"
                  >
                    {renderSlotPreview(slot, photoMap)}
                  </div>
                ))
              : Array.from({ length: template.slotCount }).map((_, index) => (
                  <div
                    key={`${page.id}-fallback-${index}`}
                    className="h-full w-full min-h-0 rounded-xl bg-gray-200"
                  />
                ))}
          </div>

          {!isCaptionTop && captionElement}
        </div>

        <div className="pointer-events-none absolute inset-1 rounded-1xl border border-black/5" />
      </div>
    );
  },
  (prev, next) =>
    prev.page === next.page &&
    prev.photoMap === next.photoMap &&
    prev.frontCoverPreview === next.frontCoverPreview
);
