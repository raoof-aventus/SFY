import { useEffect, useState } from 'react';
import type { CSSProperties } from 'react';
import Cropper, { type Area } from 'react-easy-crop';
import 'react-easy-crop/react-easy-crop.css';

import '../../bootstrap.min.css';
import {
  ArrowLeftRight,
  Crop,
  Move,
  Plus,
  Redo2,
  RotateCcw,
  RotateCw,
  Trash2,
  Undo2,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { AlbumPage, AlbumSlot, getLayoutTemplate } from './layouts';
import { SelectedPhoto } from '../../context/DesignAlbumContext';
import { getDisplaySpreadIndices } from './spreadUtils';
// import { SQUARE_IMAGE_SIZE } from './imageUtils';
import { FrontCoverPreviewCanvas, FRONT_COVER_CANVAS_WIDTH } from './FrontCoverPreview';
import type { FrontCoverPreviewContent } from './FrontCoverPreview';

type MainCanvasProps = {
  pages: AlbumPage[];
  currentPageIndex: number;
  zoom: number;
  onZoomChange: (zoom: number) => void;
  onUndo: () => void;
  onRedo: () => void;
  canUndo: boolean;
  canRedo: boolean;
  photos: SelectedPhoto[];
  selectedSlotId: string | null;
  onSelectSlot: (slotId: string) => void;
  onClearSlot: (pageId: string, slotId: string) => void;
  onDropImage: (pageId: string, slotId: string, photoId: string) => void;
  onSetActivePage: (pageId: string) => void;
  onRotateSlot: (pageId: string, slotId: string, delta: number) => void;
  onSwapSlots: (
    source: { pageId: string; slotId: string },
    target: { pageId: string; slotId: string }
  ) => void;
  onCropSlot: (
    pageId: string,
    slotId: string,
    updates: { offsetX?: number; offsetY?: number; zoom?: number }
  ) => void;
  frontCoverPreview: FrontCoverPreviewContent;
};

type CropPosition = Pick<Area, 'x' | 'y'>;

type CropSession = {
  pageId: string;
  slotId: string;
  imageUrl: string;
  rotation: number;
  zoom: number;
  crop: CropPosition;
  fileName?: string;
};

const clampZoom = (value: number) => Math.min(1, Math.max(0.5, Number(value.toFixed(2))));
const clampSlotZoom = (value: number) => Math.min(2, Math.max(0.5, Number(value.toFixed(2))));
const clampCropCoordinate = (value: number) => Math.min(50, Math.max(-50, Number(value.toFixed(2))));
const clampSlotOffset = (value: number) => Math.min(0.5, Math.max(-0.5, value));
const PAGE_PREVIEW_SIZE = {
  width: 400,
  height: 400,
} as const;


const getPageLabel = (index: number) => {
  if (index === 0) return 'Back Cover';
  if (index === 1) return 'Front Cover';
  return `Page ${index - 1}`;
};

const getSlotImage = (slot: AlbumSlot, photos: SelectedPhoto[]) => {
  if (!slot.imageId) {
    return null;
  }
  return photos.find((photo) => photo.id === slot.imageId) ?? null;
};

const getCaptionSizeClass = (text: string) => {
  const length = text.trim().length;
  if (length > 90) {
    return 'text-[10px] leading-tight';
  }
  if (length > 60) {
    return 'text-xs leading-tight';
  }
  return 'text-sm';
};

export default function MainCanvas({
  pages,
  currentPageIndex,
  zoom,
  onZoomChange,
  onUndo,
  onRedo,
  canUndo,
  canRedo,
  photos,
  selectedSlotId,
  onSelectSlot,
  onClearSlot,
  onDropImage,
  onSetActivePage,
  onRotateSlot,
  onSwapSlots,
  onCropSlot,
  frontCoverPreview,
}: MainCanvasProps) {
  const [draggedSlot, setDraggedSlot] = useState<string | null>(null);
  const [swapSource, setSwapSource] = useState<{ pageId: string; slotId: string } | null>(null);
  const [cropSession, setCropSession] = useState<CropSession | null>(null);
  
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const checkMobile = () => setIsMobile(window.innerWidth <= 1280);
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  useEffect(() => {
    if (!cropSession) {
      return;
    }
    const page = pages.find((entry) => entry.id === cropSession.pageId);
    const slot = page?.slots.find((candidate) => candidate.id === cropSession.slotId);
    if (!slot || !slot.imageId) {
      setCropSession(null);
    }
  }, [pages, cropSession]);

  const totalPages = pages.length;
  const spreadIndices = getDisplaySpreadIndices(currentPageIndex, totalPages);
  const { primaryIndex, secondaryIndex } = isMobile
    ? { primaryIndex: currentPageIndex, secondaryIndex: null }
    : spreadIndices;

  const currentPage = typeof primaryIndex === 'number' ? pages[primaryIndex] : undefined;
  const nextPage = typeof secondaryIndex === 'number' ? pages[secondaryIndex] : undefined;
  const cropPreviewOffsets = cropSession
    ? {
        offsetX: clampSlotOffset(-(cropSession.crop.x / 100)),
        offsetY: clampSlotOffset(-(cropSession.crop.y / 100)),
      }
    : { offsetX: 0, offsetY: 0 };
  const cropPreviewObjectPosition = {
    x: Math.max(0, Math.min(100, 50 + cropPreviewOffsets.offsetX * 100)),
    y: Math.max(0, Math.min(100, 50 + cropPreviewOffsets.offsetY * 100)),
  };

  const handleDragOver = (event: React.DragEvent, slotId: string) => {
    event.preventDefault();
    setDraggedSlot(slotId);
  };

  const handleDragLeave = (slotId: string) => {
    if (draggedSlot === slotId) {
      setDraggedSlot(null);
    }
  };

  const handleDrop = (event: React.DragEvent, pageId: string, slotId: string) => {
    event.preventDefault();
    onSetActivePage(pageId);
    onSelectSlot(slotId);
    setDraggedSlot(null);
    const slotPayload = event.dataTransfer.getData('application/x-slot-source');
    if (slotPayload) {
      try {
        const source = JSON.parse(slotPayload) as { pageId: string; slotId: string };
        onSwapSlots(source, { pageId, slotId });
      } catch {
        // ignore malformed payloads
      }
      setSwapSource(null);
      return;
    }
    const photoId = event.dataTransfer.getData('text/plain');
    if (photoId) {
      onDropImage(pageId, slotId, photoId);
    }
    setSwapSource(null);
  };

  const openCropModal = (page: AlbumPage, slot: AlbumSlot, image: SelectedPhoto) => {
    setCropSession({
      pageId: page.id,
      slotId: slot.id,
      imageUrl: image.url,
      rotation: slot.rotation ?? 0,
      zoom: clampSlotZoom(slot.zoom ?? 1),
      crop: {
        x: clampCropCoordinate(-(slot.offsetX ?? 0) * 100),
        y: clampCropCoordinate(-(slot.offsetY ?? 0) * 100),
      },
      fileName: image.originalFileName || image.file?.name,
    });
  };

  const handleModalCropChange = (position: CropPosition) => {
    setCropSession((previous) =>
      previous
        ? {
            ...previous,
            crop: {
              x: Number(position.x.toFixed(2)),
              y: Number(position.y.toFixed(2)),
            },
          }
        : previous
    );
  };

  const handleModalZoomChange = (value: number) => {
    setCropSession((previous) => (previous ? { ...previous, zoom: clampSlotZoom(value) } : previous));
  };

  const handleModalApply = () => {
    const session = cropSession;
    if (!session) {
      return;
    }
    onCropSlot(session.pageId, session.slotId, {
      zoom: session.zoom,
      offsetX: clampSlotOffset(-(session.crop.x / 100)),
      offsetY: clampSlotOffset(-(session.crop.y / 100)),
    });
    setCropSession(null);
  };

  const handleModalCancel = () => {
    setCropSession(null);
  };

  const renderSlot = (page: AlbumPage, slot: AlbumSlot, slotIndex: number) => {
    const isSelected = slot.id === selectedSlotId;
    const assignedImage = getSlotImage(slot, photos);
    const template = getLayoutTemplate(page.layoutId);
    const templateSlotClass = template.slotClassNames?.[slotIndex] ?? '';
    const fallbackHeight = templateSlotClass ? '' : 'min-h-0 h-full w-full';
    const rotation = slot.rotation ?? 0;
    const isSwapSource = swapSource?.pageId === page.id && swapSource.slotId === slot.id;
    const offsetX = slot.offsetX ?? 0;
    const offsetY = slot.offsetY ?? 0;
    const objectPositionX = Math.max(0, Math.min(100, 50 + offsetX * 100));
    const objectPositionY = Math.max(0, Math.min(100, 50 + offsetY * 100));
    const isCropActive = Boolean(cropSession && cropSession.pageId === page.id && cropSession.slotId === slot.id);
    const slotClasses = [
      'relative group flex items-center justify-center rounded-1xl border-2 bg-white/80  text-sm text-gray-500 transition overflow-hidden',
      isSwapSource
        ? 'border-orange-500 ring-2 ring-orange-200'
        : isCropActive
        ? 'border-pink-500 ring-2 ring-pink-300'
        : isSelected
        ? 'border-blue-500 ring-2 ring-blue-200'
        : draggedSlot === slot.id
        ? 'border-blue-400'
        : 'border-dashed border-gray-300',
      templateSlotClass,
      fallbackHeight,
    ]
      .filter(Boolean)
      .join(' ');

    const handleSlotClick = () => {
      onSetActivePage(page.id);
      onSelectSlot(slot.id);
      if (swapSource) {
        if (isSwapSource) {
          setSwapSource(null);
          return;
        }
        onSwapSlots(swapSource, { pageId: page.id, slotId: slot.id });
        setSwapSource(null);
      }
    };

    const handleSlotDragStart = (event: React.DragEvent) => {
      if (!assignedImage) {
        event.preventDefault();
        return;
      }
      const payload = JSON.stringify({ pageId: page.id, slotId: slot.id });
      event.dataTransfer.setData('application/x-slot-source', payload);
      event.dataTransfer.setData('text/plain', assignedImage.id);
      event.dataTransfer.effectAllowed = 'move';
    };

    const handleSlotDragEnd = () => {
      setDraggedSlot(null);
      setSwapSource(null);
    };

    const handleDelete = (event: React.MouseEvent) => {
      event.preventDefault();
      event.stopPropagation();
      onClearSlot(page.id, slot.id);
      if (isSwapSource) {
        setSwapSource(null);
      }
      if (cropSession?.pageId === page.id && cropSession.slotId === slot.id) {
        setCropSession(null);
      }
    };

    const handleRotate = (delta: number) => {
      onRotateSlot(page.id, slot.id, delta);
    };

    const handleCropButtonClick = (event: React.MouseEvent) => {
      event.preventDefault();
      event.stopPropagation();
      if (!assignedImage || !page) {
        return;
      }
      openCropModal(page, slot, assignedImage);
    };

    

    const handleSwapToggle = (event: React.MouseEvent) => {
      event.preventDefault();
      event.stopPropagation();
      setSwapSource((previous) => {
        if (previous && previous.pageId === page.id && previous.slotId === slot.id) {
          return null;
        }
        return { pageId: page.id, slotId: slot.id };
      });
    };

    return (
      <div
        key={slot.id}
        data-slot-id={slot.id}
        onClick={handleSlotClick}
        onDragOver={(event) => handleDragOver(event, slot.id)}
        onDragLeave={() => handleDragLeave(slot.id)}
        onDrop={(event) => handleDrop(event, page.id, slot.id)}
        className={slotClasses}
        draggable={Boolean(assignedImage)}
        onDragStart={handleSlotDragStart}
        onDragEnd={handleSlotDragEnd}
      >
        {assignedImage ? (
          <>
            <div className="relative h-full w-full rounded-lg overflow-hidden">
              <img
                src={assignedImage.url}
                alt={assignedImage.originalFileName || assignedImage.file?.name || 'Selected photo'}
                className="h-full w-full rounded-lg object-cover pointer-events-none"
                style={{
                  transform: `scale(${slot.zoom}) rotate(${rotation}deg)`,
                  objectPosition: `${objectPositionX}% ${objectPositionY}%`,
                }}
              />
            </div>
            <div className="absolute top-2 left-1/2 -translate-x-1/2 flex items-center gap-1 rounded-full bg-white/95 px-2 py-1 shadow-sm opacity-0 group-hover:opacity-100 transition">
              <span className="inline-flex items-center justify-center rounded-full p-1 text-gray-600 cursor-grab">
                <Move className="w-3.5 h-3.5" />
              </span>
              <button
                type="button"
                onClick={handleDelete}
                className="inline-flex items-center justify-center rounded-full p-1 text-gray-600 hover:bg-gray-100"
                title="Delete"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={(event) => {
                  event.stopPropagation();
                  handleRotate(-90);
                }}
                className="inline-flex items-center justify-center rounded-full p-1 text-gray-600 hover:bg-gray-100"
                title="Rotate left"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={(event) => {
                  event.stopPropagation();
                  handleRotate(90);
                }}
                className="inline-flex items-center justify-center rounded-full p-1 text-gray-600 hover:bg-gray-100"
                title="Rotate right"
              >
                <RotateCw className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={handleCropButtonClick}
                className="inline-flex items-center justify-center rounded-full p-1 text-gray-600 hover:bg-gray-100"
                title="Crop image"
              >
                <Crop className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={handleSwapToggle}
                className={`inline-flex items-center justify-center rounded-full p-1 ${
                  isSwapSource ? 'text-orange-600 bg-orange-50' : 'text-gray-600 hover:bg-gray-100'
                }`}
                title={isSwapSource ? 'Select a slot to swap with' : 'Swap with another slot'}
              >
                <ArrowLeftRight className="w-3.5 h-3.5" />
              </button>
              
            </div>
            
          </>
        ) : (
          <div className="flex flex-col items-center text-center text-gray-400">
            <Plus className="w-8 h-8 mb-2" />
            <p className="text-xs">Drop image here</p>
          </div>
        )}
      </div>
    );
  };

  const renderLockedFrontCover = () => (
    <div className="flex flex-col items-center" style={{ width: FRONT_COVER_CANVAS_WIDTH }}>
      <FrontCoverPreviewCanvas
        albumTitle={frontCoverPreview.albumTitle}
        albumSubtitle={frontCoverPreview.albumSubtitle}
        coverColor={frontCoverPreview.coverColor}
        coverPhoto={frontCoverPreview.coverPhoto}
        fontOption={frontCoverPreview.fontOption}
        showBadge
      />
      <p className="mt-3 text-sm font-medium text-gray-600">Front Cover (locked)</p>
    </div>
  );

  const renderLockedBackCover = (backgroundColor: string) => (
    <div className="flex flex-col items-center" style={{ width: PAGE_PREVIEW_SIZE.width }}>
      <div
        className="w-full h-full rounded-1xl border border-white/40 shadow-inner flex flex-col items-center justify-end  px-6 preview-canvas"
        style={{ width: PAGE_PREVIEW_SIZE.width, height: PAGE_PREVIEW_SIZE.height, backgroundColor}}
      >
        <p className="text-lg font-semibold mb-4"
  style={{
    fontFamily: "Sarabun, sans-serif",
    fontSize: "16px",
    color: "rgba(4, 4, 4, 1)",
  }}
>
  Storiesforyou
</p>
        
      </div>
      <p className="mt-3 text-sm font-medium text-gray-600">Back Cover (locked)</p>
      <p className="mt-1 text-xs text-gray-500 max-w-sm text-center">Interior spreads stay fully editable for your story.</p>
    </div>
  );

  const renderPage = (page: AlbumPage | undefined, index: number) => {
    if (!page) {
      return (
        <div
          className="bg-gray-100 border border-dashed border-gray-300 rounded-1xl flex items-center justify-center text-gray-400"
          style={{ width: PAGE_PREVIEW_SIZE.width, height: PAGE_PREVIEW_SIZE.height }}
        >
          No page
        </div>
      );
    }

    if (page.id === 'front-cover') {
      return renderLockedFrontCover();
    }
    if (page.id === 'back-cover') {
      return renderLockedBackCover(page.background || '#ffffff');
    }

    const template = getLayoutTemplate(page.layoutId);
    const captionText = page.text?.trim() ?? '';
    const hasCaption = captionText.length > 0;
    const captionPosition = page.captionPosition ?? 'bottom';
    const isCaptionTop = captionPosition === 'top';
    const captionSizeClass = hasCaption ? getCaptionSizeClass(captionText) : '';
    const pageStyle: CSSProperties = {
      width: PAGE_PREVIEW_SIZE.width,
      height: PAGE_PREVIEW_SIZE.height,
      backgroundColor: page.background || '#ffffff',
    };

    return (
      <div className="flex flex-col items-center" style={{ width: PAGE_PREVIEW_SIZE.width }}>
        <div className="shadow-1xl rounded-1xl p-4 sm:p-5 relative border border-white/40 overflow-hidden" style={pageStyle}>
          <div className={`flex h-full flex-col ${hasCaption ? 'gap-3' : ''}`}>
            {isCaptionTop && hasCaption && (
              <p className={`shrink-0 text-center font-medium text-gray-700 break-words px-2 ${captionSizeClass}`}>
                {captionText}
              </p>
            )}
            <div className={`grid flex-1 min-h-0 ${template.canvasClass}`}>{page.slots.map((slot, slotIndex) => renderSlot(page, slot, slotIndex))}</div>
            {!isCaptionTop && hasCaption && (
              <p className={`shrink-0 text-center font-medium text-gray-700 break-words px-2 ${captionSizeClass}`}>
                {captionText}
              </p>
            )}
          </div>
          <div className="absolute inset-2 rounded-1xl border border-black/5 pointer-events-none" />
        </div>
        <p className="mt-2 text-sm font-medium text-gray-600">{getPageLabel(index)}</p>
      </div>
    );
  };

  if (!currentPage) {
    return null;
  }

  return (
    <div className="flex-1 flex flex-col bg-gray-50 main-canvas-wrapper">
      <div className="p-3 sm:p-4 bg-white border-b border-gray-200 hidden xl:flex gap-3 items-center justify-between">
        {/* Undo */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onUndo}
            disabled={!canUndo}
            className="p-2 hover:bg-gray-100 rounded transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
            title="Undo"
          >
            <Undo2 className="w-5 h-5" />
          </button>
          <button
            type="button"
            onClick={onRedo}
            disabled={!canRedo}
            className="p-2 hover:bg-gray-100 rounded transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
            title="Redo"
          >
            <Redo2 className="w-5 h-5" />
          </button>
        </div>
        {/* Zoom */}
        <div className="flex items-center justify-between sm:justify-end gap-3">
          <button
            type="button"
            onClick={() => onZoomChange(clampZoom(zoom - 0.1))}
            className="p-2 hover:bg-gray-100 rounded transition-colors"
            title="Zoom Out"
          >
            <ZoomOut className="w-5 h-5" />
          </button>
          <span className="text-sm font-medium">{Math.round(zoom * 100)}%</span>
          <button
            type="button"
            onClick={() => onZoomChange(clampZoom(zoom + 0.1))}
            className="p-2 hover:bg-gray-100 rounded transition-colors"
            title="Zoom In"
          >
            <ZoomIn className="w-5 h-5" />
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-auto py-4 sm:p-6 lg:p-7 flex items-center justify-center">
        <div
          className="flex items-center md:items-start flex-col md:flex-row gap-4 md:gap-6 lg:gap-7"
          style={{ transform: `scale(${zoom})`, transformOrigin: 'center' }}
        >
          {renderPage(currentPage, primaryIndex ?? 0)}
          {nextPage && <>{renderPage(nextPage, secondaryIndex ?? 0)}</>}
        </div>

        {nextPage && (
          <div className="mt-5 md:hidden w-full">
            <div className="flex justify-center">
              <div style={{ transform: `scale(${zoom})`, transformOrigin: 'center top' }}>{renderPage(nextPage, secondaryIndex ?? 0)}</div>
            </div>
          </div>
        )}
      </div>
      {cropSession && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 px-4 py-6"
          role="dialog"
          aria-modal="true"
          aria-label="Crop selected image"
          tabIndex={-1}
          onKeyDown={(event) => {
            if (event.key === 'Escape') {
              handleModalCancel();
            }
          }}
        >
          <div className="w-full max-w-5xl overflow-hidden rounded-2xl bg-white shadow-2xl">
            <div className="grid gap-6 p-5 md:p-6 lg:grid-cols-[1.2fr_0.8fr]">
              <div className="relative h-80 w-full overflow-hidden rounded-2xl bg-black">
                <Cropper
                  image={cropSession.imageUrl}
                  crop={cropSession.crop}
                  onCropChange={handleModalCropChange}
                  zoom={cropSession.zoom}
                  onZoomChange={handleModalZoomChange}
                  aspect={undefined}
                  cropShape="rect"
                  showGrid={false}
                  zoomWithScroll={false}
                  objectFit="cover"
                  rotation={cropSession.rotation}
                  minZoom={0.5}
                  maxZoom={2}
                  mediaProps={{
                    alt: cropSession.fileName || 'Selected photo',
                  }}
                />
              </div>
              <div className="flex flex-col gap-5">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-gray-500">Zoom</p>
                  <div className="mt-2 flex items-center justify-between text-sm text-gray-700">
                    <span>Level</span>
                    <span>{Math.round(cropSession.zoom * 100)}%</span>
                  </div>
                  <input
                    type="range"
                    min={0.5}
                    max={2}
                    step={0.01}
                    value={cropSession.zoom}
                    aria-label="Zoom level"
                    className="mt-3 h-1 w-full cursor-pointer appearance-none rounded-full bg-gray-200 accent-gray-600"
                    onChange={(event) => handleModalZoomChange(Number(event.target.value))}
                  />
                </div>
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-gray-500">Live preview</p>
                  <div className="mt-3 h-36 w-full overflow-hidden rounded-2xl border border-gray-200 bg-black">
                    <img
                      src={cropSession.imageUrl}
                      alt={cropSession.fileName || 'Live preview'}
                      className="h-full w-full object-cover"
                      style={{
                        transform: `scale(${cropSession.zoom}) rotate(${cropSession.rotation}deg)`,
                        objectPosition: `${cropPreviewObjectPosition.x}% ${cropPreviewObjectPosition.y}%`,
                      }}
                    />
                  </div>
                </div>
                <div className="mt-auto flex flex-wrap gap-3">
                  <button
                    type="button"
                    onClick={handleModalCancel}
                    className="flex-1 rounded-2xl border border-gray-300 bg-white px-4 py-2 text-sm font-semibold text-gray-700 transition hover:bg-gray-50"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={handleModalApply}
                    className="flex-1 rounded-2xl bg-green-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-green-500"
                  >
                    Apply crop
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
