import { useEffect, useState } from 'react';
import type { CSSProperties } from 'react';
import Cropper, { type Area } from 'react-easy-crop';
import 'react-easy-crop/react-easy-crop.css';
import {
  ArrowLeftRight,
  Move,
  Plus,
  Redo2,
  RotateCcw,
  RotateCw,
  SlidersHorizontal,
  Trash2,
  Undo2,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { AlbumPage, AlbumSlot, getLayoutTemplate } from './layouts';
import { SelectedPhoto } from '../../context/DesignAlbumContext';
import { getDisplaySpreadIndices } from './spreadUtils';
import { SQUARE_IMAGE_SIZE } from './imageUtils';

type FrontCoverPreview = {
  coverPhoto: string;
  albumTitle: string;
  albumSubtitle: string;
  coverColor: string;
  fontFamily: string;
};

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
  onCropSlot: (pageId: string, slotId: string, updates: { offsetX?: number; offsetY?: number }) => void;
  frontCoverPreview: FrontCoverPreview;
};

type CropPosition = Pick<Area, 'x' | 'y'>;

const clampZoom = (value: number) => Math.min(2, Math.max(0.5, Number(value.toFixed(2))));
const PAGE_PREVIEW_SIZE = SQUARE_IMAGE_SIZE;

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
  const [activeCropSlotId, setActiveCropSlotId] = useState<string | null>(null);
  const [cropperPosition, setCropperPosition] = useState<CropPosition>({ x: 0, y: 0 });
  const [cropperAspect, setCropperAspect] = useState(1);
  const totalPages = pages.length;
  const { primaryIndex, secondaryIndex } = getDisplaySpreadIndices(currentPageIndex, totalPages);
  const currentPage = typeof primaryIndex === 'number' ? pages[primaryIndex] : undefined;
  const nextPage = typeof secondaryIndex === 'number' ? pages[secondaryIndex] : undefined;

  useEffect(() => {
    if (activeCropSlotId && activeCropSlotId !== selectedSlotId) {
      setActiveCropSlotId(null);
    }
  }, [activeCropSlotId, selectedSlotId]);

  useEffect(() => {
    if (!activeCropSlotId) {
      return;
    }
    for (const pageEntry of pages) {
      const targetSlot = pageEntry.slots.find((slot) => slot.id === activeCropSlotId);
      if (targetSlot) {
        setCropperPosition({
          x: -(targetSlot.offsetX ?? 0) * 100,
          y: -(targetSlot.offsetY ?? 0) * 100,
        });
        break;
      }
    }
  }, [activeCropSlotId, pages]);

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
    const isCropOpen = activeCropSlotId === slot.id && Boolean(assignedImage);
    const slotClasses = [
      'relative group flex items-center justify-center rounded-1xl border-2 bg-white/80 p-4 text-sm text-gray-500 transition overflow-hidden',
      isSwapSource
        ? 'border-orange-500 ring-2 ring-orange-200'
        : isCropOpen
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
      if (activeCropSlotId === slot.id) {
        setActiveCropSlotId(null);
      }
    };

    const handleRotate = (delta: number) => {
      onRotateSlot(page.id, slot.id, delta);
    };

    const handleAdjust = (event: React.MouseEvent) => {
      event.preventDefault();
      event.stopPropagation();
      onSetActivePage(page.id);
      onSelectSlot(slot.id);
      setSwapSource(null);
      if (activeCropSlotId === slot.id) {
        setActiveCropSlotId(null);
        return;
      }
      const slotElement = event.currentTarget.closest('[data-slot-id]') as HTMLElement | null;
      const bounds = slotElement?.getBoundingClientRect();
      if (bounds?.width && bounds?.height) {
        setCropperAspect(bounds.width / bounds.height);
      } else {
        setCropperAspect(1);
      }
      setCropperPosition({
        x: -(offsetX ?? 0) * 100,
        y: -(offsetY ?? 0) * 100,
      });
      setActiveCropSlotId(slot.id);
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

    const handleCropChange = (position: CropPosition) => {
      if (!isCropOpen) {
        return;
      }
      setCropperPosition(position);
      onCropSlot(page.id, slot.id, {
        offsetX: -(position.x / 100),
        offsetY: -(position.y / 100),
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
              {isCropOpen ? (
                <Cropper
                  image={assignedImage.url}
                  crop={cropperPosition}
                  onCropChange={handleCropChange}
                  zoom={slot.zoom}
                  onZoomChange={() => undefined}
                  aspect={cropperAspect}
                  cropShape="rect"
                  showGrid={false}
                  zoomWithScroll={false}
                  objectFit="cover"
                  rotation={rotation}
                  mediaProps={{
                    alt: assignedImage.originalFileName || assignedImage.file?.name || 'Selected photo',
                  }}
                />
              ) : (
                <img
                  src={assignedImage.url}
                  alt={assignedImage.originalFileName || assignedImage.file?.name || 'Selected photo'}
                  className="h-full w-full rounded-lg object-cover pointer-events-none"
                  style={{
                    transform: `translate(${offsetX * 100}%, ${offsetY * 100}%) scale(${slot.zoom}) rotate(${rotation}deg)`,
                  }}
                />
              )}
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
                onClick={handleSwapToggle}
                className={`inline-flex items-center justify-center rounded-full p-1 ${
                  isSwapSource ? 'text-orange-600 bg-orange-50' : 'text-gray-600 hover:bg-gray-100'
                }`}
                title={isSwapSource ? 'Select a slot to swap with' : 'Swap with another slot'}
              >
                <ArrowLeftRight className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={handleAdjust}
                className="inline-flex items-center justify-center rounded-full p-1 text-gray-600 hover:bg-gray-100"
                title="Adjust"
              >
                <SlidersHorizontal className="w-3.5 h-3.5" />
              </button>
            </div>
            {isCropOpen && (
              <div
                className="absolute bottom-3 left-1/2 -translate-x-1/2 flex flex-wrap items-center gap-2 rounded-full bg-white/95 px-3 py-1.5 text-[11px] font-semibold text-gray-700 shadow-lg"
                onClick={(event) => event.stopPropagation()}
              >
                <span className="text-gray-500 font-medium">Use the crop tool to reposition</span>
                <button
                  type="button"
                  onClick={(event) => {
                    event.stopPropagation();
                    onCropSlot(page.id, slot.id, { offsetX: 0, offsetY: 0 });
                    setCropperPosition({ x: 0, y: 0 });
                  }}
                  className="px-2 py-0.5 rounded-full bg-gray-100 text-gray-700 hover:bg-gray-200 transition"
                >
                  Center
                </button>
                <button
                  type="button"
                  onClick={(event) => {
                    event.stopPropagation();
                    setActiveCropSlotId(null);
                  }}
                  className="px-2 py-0.5 rounded-full bg-blue-600 text-white hover:bg-blue-700 transition"
                >
                  Done
                </button>
              </div>
            )}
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

  const renderLockedFrontCover = () => {
    const previewImage = frontCoverPreview.coverPhoto || '/placeholder.jpg';
    return (
      <div className="flex flex-col items-center" style={{ width: PAGE_PREVIEW_SIZE }}>
        <div
          className="relative w-full h-full rounded-1xl border border-white/50 shadow-1xl overflow-hidden bg-white flex flex-col"
          style={{ width: PAGE_PREVIEW_SIZE, height: PAGE_PREVIEW_SIZE }}
        >
          <div className="w-full overflow-hidden" style={{ flex: '0 0 60%' }}>
            <img src={previewImage} alt="Front cover preview" className="h-full w-full object-cover" />
          </div>
          <div
            className="flex-1 p-6 text-center flex flex-col items-center justify-center"
            style={{ backgroundColor: frontCoverPreview.coverColor, fontFamily: frontCoverPreview.fontFamily || 'serif' }}
          >
            <p className="text-1xl italic font-semibold text-white">{frontCoverPreview.albumTitle || 'Stories For You'}</p>
            <p className="text-sm text-white mt-1 opacity-90">{frontCoverPreview.albumSubtitle || '2025 Edition'}</p>
            <p className="text-xs mt-4 text-white/80 tracking-wide uppercase">Storiesforyou</p>
          </div>
          <div className="absolute top-4 right-4 bg-black/70 text-white text-xs font-semibold px-3 py-1.5 rounded-full">
            Front cover preview
          </div>
        </div>
        <p className="mt-3 text-sm font-medium text-gray-600">Front Cover (locked)</p>
      </div>
    );
  };

  const renderLockedBackCover = (backgroundColor: string) => (
    <div className="flex flex-col items-center" style={{ width: PAGE_PREVIEW_SIZE }}>
      <div
        className="w-full h-full rounded-1xl border border-white/40 shadow-inner flex flex-col items-center justify-center text-center px-6"
        style={{ width: PAGE_PREVIEW_SIZE, height: PAGE_PREVIEW_SIZE, backgroundColor }}
      >
        <p className="text-lg font-semibold text-white drop-shadow-sm">Back cover</p>
        <p className="text-sm text-white/80 mt-2 max-w-sm">
          This solid color extends edge-to-edge for a premium, seamless finish.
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
          style={{ width: PAGE_PREVIEW_SIZE, height: PAGE_PREVIEW_SIZE }}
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
    const captionSizeClass = hasCaption ? getCaptionSizeClass(captionText) : '';
    const pageStyle: CSSProperties = {
      width: PAGE_PREVIEW_SIZE,
      height: PAGE_PREVIEW_SIZE,
      backgroundColor: page.background || '#ffffff',
    };

    return (
      <div className="flex flex-col items-center" style={{ width: PAGE_PREVIEW_SIZE }}>
        <div className="shadow-1xl rounded-1xl p-4 sm:p-5 relative border border-white/40 overflow-hidden" style={pageStyle}>
          <div className={`flex h-full flex-col ${hasCaption ? 'gap-3' : ''}`}>
            <div className={`grid flex-1 ${template.canvasClass}`}>{page.slots.map((slot, slotIndex) => renderSlot(page, slot, slotIndex))}</div>
            {hasCaption && (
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
    <div className="flex-1 flex flex-col bg-gray-50">
      <div className="p-3 sm:p-4 bg-white border-b border-gray-200 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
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

      <div className="flex-1 overflow-auto p-4 sm:p-6 lg:p-7 flex items-center justify-center">
        <div
          className="flex items-center md:items-start flex-col md:flex-row gap-4 md:gap-6 lg:gap-7"
          style={{ transform: `scale(${zoom})`, transformOrigin: 'center' }}
        >
          {renderPage(currentPage, primaryIndex ?? 0)}
          {nextPage && <div className="hidden md:block">{renderPage(nextPage, secondaryIndex ?? 0)}</div>}
        </div>

        {nextPage && (
          <div className="mt-5 md:hidden w-full">
            <div className="flex justify-center">
              <div style={{ transform: `scale(${zoom})`, transformOrigin: 'center top' }}>{renderPage(nextPage, secondaryIndex ?? 0)}</div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}


