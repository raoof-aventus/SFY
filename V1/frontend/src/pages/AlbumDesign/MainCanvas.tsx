import { useEffect, useState } from 'react';
import type { CSSProperties } from 'react';
import '../../bootstrap.min.css';
import {
  ArrowLeftRight,
  Move,
  Plus,
  Redo2,
  RotateCcw,
  RotateCw,
  Trash2,
  Undo2,
  ZoomIn,
  ZoomOut,
  Crop,
} from 'lucide-react';
import {
  AlbumPage,
  AlbumSlot,
  LayoutCropResult,
  LayoutTemplateId,
  SlotCropData,
  getLayoutTemplate,
 
} from './layouts';
import Cropper, { type Area } from 'react-easy-crop';
import 'react-easy-crop/react-easy-crop.css';
import { SelectedPhoto } from '../../context/DesignAlbumContext';
import { getDisplaySpreadIndices } from './spreadUtils';
// import { SQUARE_IMAGE_SIZE } from './imageUtils';
import { BackCoverPreviewCanvas, FrontCoverPreviewCanvas, FRONT_COVER_CANVAS_WIDTH } from './FrontCoverPreview';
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
  onApplyLayoutCrop: (payload: LayoutCropResult) => void;
  frontCoverPreview: FrontCoverPreviewContent;
};

const clampZoom = (value: number) => Math.min(1, Math.max(0.5, Number(value.toFixed(2))));
const PAGE_PREVIEW_SIZE = {
  width: 400,
  height: 400,
} as const;


const getPageLabel = (index: number) => {
  if (index === 0) return 'Back Cover';
  if (index === 1) return 'Front Cover';
  return `Page ${index - 1}`;
};

const getAssignedPhoto = (slot: AlbumSlot, photos: SelectedPhoto[]) => {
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

const getSlotDisplaySource = (slot: AlbumSlot, assignedImage: SelectedPhoto | null) => {
  if (slot.croppedImage?.url) {
    return {
      url: slot.croppedImage.url,
      alt: 'Cropped photo',
    };
  }
  return {
    url: assignedImage?.url ?? null,
    alt: assignedImage?.originalFileName || assignedImage?.file?.name || 'Selected photo',
  };
};

const ASPECT_RATIO_OPTIONS = [
  { label: '1:1', value: 1 },
  { label: '3:4', value: 3 / 4 },
  { label: '4:5', value: 4 / 5 },
  { label: '2:3', value: 2 / 3 },
  { label: '3:2', value: 3 / 2 },
  { label: '9:16', value: 9 / 16 },
  { label: '16:9', value: 16 / 9 },
  { label: '1:2', value: 1 / 2 },
  { label: '2.12', value: 2.12 / 1 },
] as const;

const layoutSlotInfo: Record<LayoutTemplateId, { labels: string[]; defaultRatios: number[] }> = {
  single: {
    labels: ['Single slot'],
    defaultRatios: [1],
  },
  double: {
    labels: ['Left slot', 'Right slot'],
    defaultRatios: [2.12 / 1, 2.12 / 1],
  },
  triple: {
    labels: ['Left slot', 'Top right', 'Bottom right'],
    defaultRatios: [9 / 16, 1, 1],
  },
  quad: {
    labels: ['Top left', 'Top right', 'Bottom left', 'Bottom right'],
    defaultRatios: [1, 1, 1, 1],
  },
};

type SlotCropState = {
  crop: {
    x: number;
    y: number;
  };
  zoom: number;
  aspectRatio: number;
  croppedAreaPixels: Area | null;
};

const buildDefaultSlotCropState = (layoutId: LayoutTemplateId, index: number): SlotCropState => {
  const ratio =
    layoutSlotInfo[layoutId]?.defaultRatios?.[index] ??
    layoutSlotInfo[layoutId]?.defaultRatios?.[0] ??
    1;
  return {
    aspectRatio: ratio,
    crop: { x: 0, y: 0 },
    zoom: 1,
    croppedAreaPixels: null,
  };
};

const buildSlotCropStateMap = (layoutId: LayoutTemplateId) => {
  const template = getLayoutTemplate(layoutId);
  const map: Record<number, SlotCropState> = {};
  Array.from({ length: template.slotCount }).forEach((_, index) => {
    map[index] = buildDefaultSlotCropState(layoutId, index);
  });
  return map;
};

const clampCropZoom = (value: number) => Math.min(3, Math.max(1, Number(value.toFixed(2))));


const createImageElement = (src: string) =>
  new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.crossOrigin = 'anonymous';
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error('Failed to load image for cropping'));
    image.src = src;
  });

const getCroppedImageData = async (imageSrc: string, pixelCrop: Area | null): Promise<SlotCropData> => {
  const image = await createImageElement(imageSrc);
  const cropArea = pixelCrop ?? { x: 0, y: 0, width: image.width, height: image.height };
  const canvas = document.createElement('canvas');
  canvas.width = cropArea.width;
  canvas.height = cropArea.height;
  const context = canvas.getContext('2d');
  if (!context) {
    throw new Error('Unable to acquire canvas context for cropping');
  }
  context.drawImage(
    image,
    cropArea.x,
    cropArea.y,
    cropArea.width,
    cropArea.height,
    0,
    0,
    cropArea.width,
    cropArea.height
  );
  const url = canvas.toDataURL('image/jpeg');
  return {
    url,
    width: cropArea.width,
    height: cropArea.height,
  };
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
  onApplyLayoutCrop,
  frontCoverPreview,
}: MainCanvasProps) {
  const [draggedSlot, setDraggedSlot] = useState<string | null>(null);
  const [swapSource, setSwapSource] = useState<{ pageId: string; slotId: string } | null>(null);
  
  const [isMobile, setIsMobile] = useState(false);
  const [isCropModalOpen, setIsCropModalOpen] = useState(false);
  const [cropLayoutId, setCropLayoutId] = useState<LayoutTemplateId>('single');
  const [slotCropStates, setSlotCropStates] = useState<Record<number, SlotCropState>>({});
  const [cropTargetSlotIndex, setCropTargetSlotIndex] = useState<number | null>(null);
  const [cropTargetSlotId, setCropTargetSlotId] = useState<string | null>(null);
  const [isApplyingCrop, setIsApplyingCrop] = useState(false);

  useEffect(() => {
    const checkMobile = () => setIsMobile(window.innerWidth <= 1280);
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  const totalPages = pages.length;
  const spreadIndices = getDisplaySpreadIndices(currentPageIndex, totalPages);
  const { primaryIndex, secondaryIndex } = isMobile
    ? { primaryIndex: currentPageIndex, secondaryIndex: null }
    : spreadIndices;

  const currentPage = typeof primaryIndex === 'number' ? pages[primaryIndex] : undefined;
  const nextPage = typeof secondaryIndex === 'number' ? pages[secondaryIndex] : undefined;
  const currentPageSlots = currentPage?.slots ?? [];
  useEffect(() => {
    if (!isCropModalOpen || !currentPage) {
      return;
    }
    setCropLayoutId((current) => (current === currentPage.layoutId ? current : currentPage.layoutId));
  }, [currentPage?.layoutId, isCropModalOpen]);
  useEffect(() => {
    if (!isCropModalOpen) {
      return;
    }
    setSlotCropStates(buildSlotCropStateMap(cropLayoutId));
  }, [cropLayoutId, currentPage?.id, isCropModalOpen]);

  

 
  const cropTargetSlot =
    cropTargetSlotIndex !== null ? currentPageSlots[cropTargetSlotIndex] : undefined;
  const assignedCropImage = cropTargetSlot ? getAssignedPhoto(cropTargetSlot, photos) : null;
  const cropImageUrl = cropTargetSlot?.croppedImage?.url ?? assignedCropImage?.url ?? null;
  const slotLabelIndex = cropTargetSlotIndex ?? 0;
  const targetSlotLabel =
    layoutSlotInfo[cropLayoutId]?.labels?.[slotLabelIndex] ?? `Slot ${slotLabelIndex + 1}`;
  const targetRatios = layoutSlotInfo[cropLayoutId]?.defaultRatios ?? [];
  const hasCropImageTargets = Boolean(cropImageUrl);
  const activeSlotState =
    slotCropStates[cropTargetSlotIndex ?? 0] ?? buildDefaultSlotCropState(cropLayoutId, cropTargetSlotIndex ?? 0);
 
    ASPECT_RATIO_OPTIONS.find((option) => option.value === activeSlotState.aspectRatio)?.label ??
    `${activeSlotState.aspectRatio.toFixed(2)}:1`;

  const handleCropChange = (index: number, nextCrop: { x: number; y: number }) => {
    setSlotCropStates((previous) => {
      const baseline = previous[index] ?? buildDefaultSlotCropState(cropLayoutId, index);
      return {
        ...previous,
        [index]: {
          ...baseline,
          crop: nextCrop,
        },
      };
    });
  };

  const handleZoomChangeForSlot = (index: number, nextZoom: number) => {
    setSlotCropStates((previous) => {
      const baseline = previous[index] ?? buildDefaultSlotCropState(cropLayoutId, index);
      return {
        ...previous,
        [index]: {
          ...baseline,
          zoom: clampCropZoom(nextZoom),
        },
      };
    });
  };

  const handleCropComplete = (index: number, _crop: Area, croppedAreaPixels: Area) => {
    setSlotCropStates((previous) => {
      const baseline = previous[index] ?? buildDefaultSlotCropState(cropLayoutId, index);
      return {
        ...previous,
        [index]: {
          ...baseline,
          croppedAreaPixels,
        },
      };
    });
  };

  const openCropModal = (slotIndex: number, slotId: string, layoutId: LayoutTemplateId) => {
    setCropTargetSlotIndex(slotIndex);
    setCropTargetSlotId(slotId);
    setCropLayoutId(layoutId);
    setIsCropModalOpen(true);
  };

  const closeCropModal = () => {
    setIsCropModalOpen(false);
    setIsApplyingCrop(false);
    setCropTargetSlotIndex(null);
    setCropTargetSlotId(null);
  };

  const handleApplyCrop = async () => {
    if (!currentPage || cropTargetSlotIndex === null || !cropTargetSlotId) {
      return;
    }
    if (!hasCropImageTargets) {
      closeCropModal();
      return;
    }
    setIsApplyingCrop(true);
    try {
      const state = slotCropStates[cropTargetSlotIndex] ?? buildDefaultSlotCropState(cropLayoutId, cropTargetSlotIndex);
      const data = await getCroppedImageData(cropImageUrl!, state.croppedAreaPixels);
      onApplyLayoutCrop({
        layoutId: cropLayoutId,
        slotCrops: [
          {
            slotId: cropTargetSlotId,
            index: cropTargetSlotIndex,
            data,
          },
        ],
      });
    } catch {
      // ignore individual crop failures
    } finally {
      setIsApplyingCrop(false);
      closeCropModal();
    }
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

  const renderSlot = (page: AlbumPage, slot: AlbumSlot, slotIndex: number) => {
    const isSelected = slot.id === selectedSlotId;
    const assignedImage = getAssignedPhoto(slot, photos);
    const displaySource = getSlotDisplaySource(slot, assignedImage);
    const template = getLayoutTemplate(page.layoutId);
    const templateSlotClass = template.slotClassNames?.[slotIndex] ?? '';
    const fallbackHeight = templateSlotClass ? '' : 'min-h-0 h-full w-full';
    const rotation = slot.rotation ?? 0;
    const isSwapSource = swapSource?.pageId === page.id && swapSource.slotId === slot.id;
    const offsetX = slot.offsetX ?? 0;
    const offsetY = slot.offsetY ?? 0;
    const objectPositionX = Math.max(0, Math.min(100, 50 + offsetX * 100));
    const objectPositionY = Math.max(0, Math.min(100, 50 + offsetY * 100));
    const slotClasses = [
      'relative group flex items-center justify-center rounded-1xl border-2 bg-white/80  text-sm text-gray-500 transition overflow-hidden',
      isSwapSource
        ? 'border-orange-500 ring-2 ring-orange-200'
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
    };

    const handleRotate = (delta: number) => {
      onRotateSlot(page.id, slot.id, delta);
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
        {displaySource.url ? (
          <>
            <div className="relative h-full w-full rounded-lg overflow-hidden">
              <img
                src={displaySource.url}
                alt={displaySource.alt}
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
                onClick={(event) => {
                  event.stopPropagation();
                  openCropModal(slotIndex, slot.id, page.layoutId);
                }}
                className="inline-flex items-center gap-1 rounded-full px-2 py-1 text-xs font-semibold text-gray-600 hover:bg-gray-100"
                title="Image Crop"
              >
                <Crop className="w-3.5 h-3.5" />
                <span>Image Crop</span>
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
      <BackCoverPreviewCanvas
        backgroundColor={backgroundColor}
        width={PAGE_PREVIEW_SIZE.width}
        height={PAGE_PREVIEW_SIZE.height}
      />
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
      </div>

      {nextPage && (
        <div className="mt-5 md:hidden w-full">
            <div className="flex justify-center">
              <div style={{ transform: `scale(${zoom})`, transformOrigin: 'center top' }}>{renderPage(nextPage, secondaryIndex ?? 0)}</div>
            </div>
          </div>
      )}

      {isCropModalOpen && currentPage && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center overflow-auto bg-black/40 px-3 py-6 sm:px-4 sm:py-8"
          onClick={closeCropModal}
        >
          <div
            role="dialog"
            aria-modal="true"
            className="w-full max-w-[min(96vw,64rem)] rounded-2xl bg-white p-4 sm:p-6 shadow-2xl border border-gray-100 max-h-[92vh] overflow-y-auto"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-start justify-between">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">Image Crop</p>
                <h2 className="text-xl font-semibold text-gray-900">Layout-aware cropping</h2>
              </div>
              <button
                type="button"
                onClick={closeCropModal}
                className="text-sm font-semibold text-gray-500 hover:text-gray-700"
              >
                Close
              </button>
            </div>

            <section className="mt-6 space-y-4">
              <div className="flex flex-col gap-2">
               
              </div>
                
            </section>

            <section className="mt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-semibold text-gray-900">{targetSlotLabel}</p>
                  <p className="text-xs text-gray-500">Crop preview</p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={(event) => {
                      event.stopPropagation();
                      if (cropTargetSlotIndex !== null) {
                        handleZoomChangeForSlot(cropTargetSlotIndex, activeSlotState.zoom - 0.2);
                      }
                    }}
                    className="rounded-full border border-gray-200 p-1 text-gray-600 hover:border-gray-400"
                  >
                    <ZoomOut className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={(event) => {
                      event.stopPropagation();
                      if (cropTargetSlotIndex !== null) {
                        handleZoomChangeForSlot(cropTargetSlotIndex, activeSlotState.zoom + 0.2);
                      }
                    }}
                    className="rounded-full border border-gray-200 p-1 text-gray-600 hover:border-gray-400"
                  >
                    <ZoomIn className="w-4 h-4" />
                  </button>
                </div>
              </div>
              <div className="relative mt-4 h-64 w-full overflow-hidden rounded-2xl bg-gray-100">
                {cropImageUrl ? (
                  <Cropper
                    image={cropImageUrl}
                    crop={activeSlotState.crop}
                    zoom={activeSlotState.zoom}
                    aspect={activeSlotState.aspectRatio}
                    onCropChange={(nextCrop) =>
                      cropTargetSlotIndex !== null && handleCropChange(cropTargetSlotIndex, nextCrop)
                    }
                    onCropComplete={(_, pixels) =>
                      cropTargetSlotIndex !== null && handleCropComplete(cropTargetSlotIndex, _, pixels)
                    }
                    onZoomChange={(nextZoom) =>
                      cropTargetSlotIndex !== null && handleZoomChangeForSlot(cropTargetSlotIndex, nextZoom)
                    }
                    showGrid={false}
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center text-xs uppercase tracking-wide text-gray-500">
                    Assign image to this slot to crop
                  </div>
                )}
              </div>
              <div className="mt-3 flex flex-wrap gap-2 text-xs text-gray-500">
                {Array.from(new Set(targetRatios)).map((ratio, index) => (
                  <span
                    key={`${ratio}-${index}`}
                    className="rounded-full border border-gray-200 px-2 py-1 text-[10px] uppercase tracking-wide text-gray-600"
                  >
                    {ASPECT_RATIO_OPTIONS.find((option) => option.value === ratio)?.label ??
                      `${ratio.toFixed(2)}:1`}
                  </span>
                ))}
              </div>
            </section>

            <footer className="mt-6 flex flex-wrap items-center justify-end gap-3 border-t border-gray-100 pt-4">
              <button
                type="button"
                onClick={closeCropModal}
                className="rounded-full border border-gray-200 px-4 py-2 text-sm font-semibold text-gray-700 transition hover:border-gray-300"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleApplyCrop}
                disabled={!hasCropImageTargets || isApplyingCrop}
                className={`inline-flex items-center gap-2 rounded-full px-5 py-2 text-sm font-semibold text-white transition ${
                  isApplyingCrop
                    ? 'cursor-wait bg-blue-500/70'
                    : hasCropImageTargets
                    ? 'bg-blue-600 hover:bg-blue-700'
                    : 'bg-blue-500/50 cursor-not-allowed'
                }`}
              >
                {isApplyingCrop ? 'Applying...' : 'Apply Crop'}
              </button>
            </footer>
          </div>
        </div>
      )}
    </div>
  );
}
