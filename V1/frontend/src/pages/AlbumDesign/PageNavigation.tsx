import { useMemo } from 'react';
import { ChevronLeft, ChevronRight, LayoutGrid } from 'lucide-react';
import { AlbumPage } from './layouts';
import { SelectedPhoto } from '../../context/DesignAlbumContext';
import type { FrontCoverPreviewContent } from './FrontCoverPreview';
import { PAGE_PREVIEW_DIMENSION, SharedPagePreview } from './PagePreviewTile';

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
      const isTripleLayout = page.layoutId === 'triple';
      return (
        <button
          key={page.id}
          type="button"
          onClick={() => onPageChange(index)}
          className={`flex-shrink-0 rounded-2xl border-2 transition-colors bg-white shadow-sm focus:outline-none ${
            isActive ? 'border-blue-500 shadow-md' : 'border-transparent hover:border-gray-300'
          }`}
          style={{
            width: `min(${PAGE_PREVIEW_DIMENSION + 12}px, 45vw)`,
          }}
        >
          <div className="flex flex-col items-center gap-2 px-2 py-2">
            <div
              className={isTripleLayout ? 'organize-triple-preview' : undefined}
              style={{ width: PAGE_PREVIEW_DIMENSION, height: PAGE_PREVIEW_DIMENSION }}
            >
              <SharedPagePreview page={page} photoMap={photoMap} frontCoverPreview={frontCoverPreview} />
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
