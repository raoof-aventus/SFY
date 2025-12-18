import { memo, useMemo } from 'react';
import { AlertTriangle, ChevronLeft, ChevronRight, LayoutGrid } from 'lucide-react';
import { AlbumPage, AlbumSlot, getLayoutTemplate } from './layouts';
import { SelectedPhoto } from '../../context/DesignAlbumContext';
import type { FrontCoverPreviewContent } from './FrontCoverPreview';

type PageNavigationProps = {
  pages: AlbumPage[];
  photos: SelectedPhoto[];
  frontCoverPreview: FrontCoverPreviewContent;
  currentIndex: number;
  onPageChange: (index: number) => void;
  onOrganizePages: () => void;
};

const getPageLabel = (index: number) => {
  if (index === 0) return 'Back Cover';
  if (index === 1) return 'Front Cover';
  return `Page ${index - 1}`;
};

const renderSlotPreview = (
  slot: AlbumSlot,
  slotIndex: number,
  previewSlotClassNames: string[] | undefined,
  photoMap: Map<string, SelectedPhoto>
) => {
  const baseClass = previewSlotClassNames?.[slotIndex] ?? '';
  const placeholderClasses = `flex flex-col items-center justify-center gap-1 rounded-sm border border-dashed text-[8px] uppercase tracking-wide ${baseClass}`;

  if (!slot.imageId) {
    return (
      <div key={slot.id ?? `slot-${slotIndex}`} className={`${placeholderClasses} bg-gray-50 border-gray-300 text-gray-400`}>
        <AlertTriangle className="w-3 h-3 text-gray-400" />
        <span>Empty</span>
      </div>
    );
  }

  const photo = photoMap.get(slot.imageId);
  if (!photo) {
    return (
      <div key={slot.id ?? `slot-${slotIndex}`} className={`${placeholderClasses} bg-amber-50 border-amber-300 text-amber-600`}>
        <AlertTriangle className="w-3 h-3 text-amber-500" />
        <span>Missing</span>
      </div>
    );
  }

  return (
    <div key={slot.id ?? `slot-${slotIndex}`} className={`rounded-sm overflow-hidden ${baseClass}`}>
      <img src={photo.url} alt={photo.originalFileName || photo.file?.name || 'Uploaded photo'} className="w-full h-full object-cover" />
    </div>
  );
};

type PagePreviewProps = {
  page: AlbumPage;
  photoMap: Map<string, SelectedPhoto>;
  frontCoverPreview: FrontCoverPreviewContent;
};

const PagePreview = memo(
  ({ page, photoMap, frontCoverPreview }: PagePreviewProps) => {
    if (page.id === 'front-cover') {
      const previewImage = frontCoverPreview.coverPhoto || '/placeholder.jpg';
      return (
        <div className="w-full h-full rounded-lg overflow-hidden border border-gray-200 bg-white flex flex-col">
          <div className="h-1/2 w-full overflow-hidden">
            <img src={previewImage} alt="Front cover preview" className="w-full h-full object-cover" />
          </div>
          <div
            className="flex-1 px-2 py-1 flex flex-col items-center justify-center text-center"
            style={{
              backgroundColor: frontCoverPreview.coverColor,
              fontFamily: frontCoverPreview.fontOption?.fontFamily || 'serif',
            }}
          >
            <p className="text-[10px] font-semibold text-white italic truncate">
              {frontCoverPreview.albumTitle || 'Stories For You'}
            </p>
            <p className="text-[9px] text-white/90 truncate">{frontCoverPreview.albumSubtitle || '2025 Edition'}</p>
            <p className="text-[7px] text-white/80 tracking-wide uppercase mt-1">Storiesforyou</p>
          </div>
        </div>
      );
    }

    if (page.id === 'back-cover') {
      return (
        <div className="w-full h-full rounded-lg border border-dashed border-gray-300 bg-white flex flex-col items-center justify-center text-center px-2">
          <p className="text-[10px] font-semibold text-gray-600">Back Cover</p>
          <p className="text-[8px] text-gray-500">Reserved</p>
        </div>
      );
    }

    const template = getLayoutTemplate(page.layoutId);
    return (
      <div className="w-full h-full flex flex-col" style={{ backgroundColor: page.background }}>
        <div className={`flex-1 grid ${template.previewClass}`}>
          {page.slots.length > 0
            ? page.slots.map((slot, index) => renderSlotPreview(slot, index, template.previewSlotClassNames, photoMap))
            : Array.from({ length: template.slotCount }).map((_, index) => (
                <div
                  key={`${page.id}-fallback-${index}`}
                  className={`bg-gray-200 rounded-sm ${template.previewSlotClassNames?.[index] ?? ''}`}
                />
              ))}
        </div>
        {page.text && <div className="text-center text-[6px] px-1 pb-1 truncate text-gray-600">{page.text}</div>}
      </div>
    );
  },
  (previous, next) =>
    previous.page === next.page &&
    previous.photoMap === next.photoMap &&
    previous.frontCoverPreview === next.frontCoverPreview
);

export default function PageNavigation({
  pages,
  photos,
  frontCoverPreview,
  currentIndex,
  onPageChange,
  onOrganizePages,
}: PageNavigationProps) {
  const photoMap = useMemo(() => new Map(photos.map((photo) => [photo.id, photo])), [photos]);
  const canGoPrevious = currentIndex > 0;
  const canGoNext = currentIndex < Math.max(0, pages.length - 1);

  const handlePrevious = () => {
    if (canGoPrevious) {
      onPageChange(currentIndex - 1);
    }
  };

  const handleNext = () => {
    if (canGoNext) {
      onPageChange(currentIndex + 1);
    }
  };

  const renderThumbnails = () =>
    pages.map((page, index) => {
      const isActive = index === currentIndex;
      return (
        <button
          key={page.id}
          type="button"
          onClick={() => onPageChange(index)}
          className={`flex-shrink-0 rounded-xl border-2 transition-colors bg-white shadow-sm w-28 focus:outline-none ${
            isActive ? 'border-blue-500 shadow-md' : 'border-transparent hover:border-gray-300'
          }`}
        >
          <div className="p-2 flex flex-col items-center gap-2">
            <div className="w-full h-28 bg-gray-100 rounded-lg overflow-hidden border border-gray-200">
              <PagePreview page={page} photoMap={photoMap} frontCoverPreview={frontCoverPreview} />
            </div>
            <p className="text-xs font-medium text-gray-700 text-center">{getPageLabel(index)}</p>
          </div>
        </button>
      );
    });

  const renderPrevIcon = () =>(
    <button
      type="button"
      onClick={handlePrevious}
      disabled={!canGoPrevious}
      className="p-2 hover:bg-gray-100 rounded-lg transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
    >
      <ChevronLeft className="w-5 h-5" />
    </button>
  );

  const renderNextIcon = () =>(
    <button
      type="button"
      onClick={handleNext}
      disabled={!canGoNext}
      className="p-2 hover:bg-gray-100 rounded-lg transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
    >
      <ChevronRight className="w-5 h-5" />
    </button>
  );

  const renderOrganizePages = () =>(
    <button
      type="button"
      onClick={onOrganizePages}
      className="flex items-center gap-2 px-3 sm:px-4 py-2 bg-gray-100 hover:bg-gray-200 rounded-lg transition-colors"
    >
      <LayoutGrid className="w-4 h-4" />
      <span className="text-sm font-medium hidden sm:inline">Organize pages</span>
      <span className="text-sm font-medium sm:hidden">Organize</span>
    </button>
  );


  return (
    <div className="bg-white border-t border-gray-200 p-3 sm:px-4">
      <div className="hidden 2xl:flex flex-wrap items-center justify-center gap-3 sm:gap-4">
        {/* Previous icon */}
        {renderPrevIcon()}
        <div className="flex items-center gap-2 overflow-x-auto max-w-full sm:max-w-4xl">{renderThumbnails()}</div>
        {/* Next icon */}
        {renderNextIcon()}
        <div className="w-px h-8 bg-gray-300 mx-2 hidden sm:block" />
        {/* Organize pages */}
        {renderOrganizePages()}
      </div>
      <div className="2xl:hidden flex flex-wrap items-center justify-center gap-3 sm:gap-4">
        {/* Previous icon */}
        {renderPrevIcon()}
        {/* Next icon */}
        {renderNextIcon()}
        {/* Organize pages */}
        {renderOrganizePages()}
        <div className="flex items-center gap-2 overflow-x-auto max-w-full sm:max-w-4xl">{renderThumbnails()}</div>        
      </div>
    </div>
  );
}

