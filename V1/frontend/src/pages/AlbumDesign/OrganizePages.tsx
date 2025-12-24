import { useMemo, useState } from 'react';
import { GripVertical, Plus, Trash2, X } from 'lucide-react';
import { AlbumPage } from './layouts';
import { ALBUM_ADDITIONAL_PAGE_PRICE } from './pricing';
import { PAGE_PREVIEW_DIMENSION, SharedPagePreview } from './PagePreviewTile';
import type { FrontCoverPreviewContent } from './FrontCoverPreview';
import { SelectedPhoto } from '../../context/DesignAlbumContext';
import './OrganizePages.css';

type OrganizePagesProps = {
  pages: AlbumPage[];
  photos: SelectedPhoto[];
  onClose: () => void;
  onReorder: (next: AlbumPage[]) => void;
  onAddPage: () => void;
  onDeletePage: (pageId: string) => void;
  packagePages: number;
  frontCoverPreview: FrontCoverPreviewContent;
};

const getPageLabel = (index: number) => {
  if (index === 0) return 'Back Cover';
  if (index === 1) return 'Front Cover';
  return `Page ${index - 1}`;
};

const formatCurrency = (value: number) =>
  new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(value);

export default function OrganizePages({
  pages,
  photos,
  onClose,
  onReorder,
  onAddPage,
  onDeletePage,
  packagePages,
  frontCoverPreview,
}: OrganizePagesProps) {
  const [draggedIndex, setDraggedIndex] = useState<number | null>(null);
  const photoMap = useMemo(() => new Map(photos.map((photo) => [photo.id, photo])), [photos]);
  const totalPages = pages.length;
  const extraPages = Math.max(0, totalPages - packagePages);
  const extraCost = extraPages * ALBUM_ADDITIONAL_PAGE_PRICE;
  const nextPairCost = ALBUM_ADDITIONAL_PAGE_PRICE * 2;

  const handleDragStart = (index: number) => {
    if (index <= 1) {
      return;
    }
    setDraggedIndex(index);
  };

  const handleDragOver = (event: React.DragEvent, index: number) => {
    event.preventDefault();
    if (draggedIndex === null || draggedIndex === index || index <= 1) {
      return;
    }
    const next = [...pages];
    const [moved] = next.splice(draggedIndex, 1);
    next.splice(index, 0, moved);
    onReorder(next);
    setDraggedIndex(index);
  };

  const handleDragEnd = () => {
    setDraggedIndex(null);
  };

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-start md:items-center justify-center p-4 sm:p-6 md:p-8 overflow-y-auto">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-6xl flex flex-col md:max-h-[calc(100vh-4rem)]">
        <div className="p-4 sm:p-6 border-b border-gray-200 flex items-center justify-between">
          <h2 className="text-2xl font-semibold">Organize Pages</h2>
          <button type="button" onClick={onClose} className="p-2 hover:bg-gray-100 rounded-lg transition-colors">
            <X className="w-6 h-6" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto">
          <div className="p-4 sm:p-6 md:p-8">
            <div className="overflow-x-auto pb-4">
              <div className="flex gap-4 items-stretch min-w-max">
                {pages.map((page, index) => {
                  const isExtraPage = index >= packagePages;
                  const isTripleLayout = page.layoutId === 'triple';
                  return (
                    <div
                      key={page.id}
                      draggable={index > 1}
                      onDragStart={() => handleDragStart(index)}
                      onDragOver={(event) => handleDragOver(event, index)}
                      onDragEnd={handleDragEnd}
                      className={`relative group flex flex-col items-center gap-2 rounded-1xl transition ${index > 1 ? 'cursor-move' : 'cursor-default'} ${
                        draggedIndex === index ? 'opacity-50' : ''
                      }`}
                    >
                      <div
                        className={`overflow-hidden transition-shadow hover:shadow-lg ${
                          isTripleLayout ? 'organize-triple-preview' : ''
                        }`}
                        style={{ width: PAGE_PREVIEW_DIMENSION, height: PAGE_PREVIEW_DIMENSION }}
                      >
                        <SharedPagePreview
                          page={page}
                          photoMap={photoMap}
                          frontCoverPreview={frontCoverPreview}
                          className={page.id === 'front-cover' ? 'organize-front-cover-preview' : undefined}
                        />
                      </div>
                      <div className="text-center">
                        <p className="text-sm font-semibold text-[#1b2f2b]">{getPageLabel(index)}</p>
                      </div>
                      {index > 1 && (
                        <div className="absolute top-2 left-2 opacity-0 group-hover:opacity-100 transition-opacity">
                          <div className="rounded-full bg-white p-1 shadow">
                            <GripVertical className="w-4 h-4 text-gray-600" />
                          </div>
                        </div>
                      )}
                      {index > 1 && isExtraPage && (
                        <button
                          type="button"
                          onClick={() => onDeletePage(page.id)}
                          className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity bg-red-500 text-white p-1.5 rounded-full hover:bg-red-600"
                          title="Delete Page"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  );
                })}

                <div className="flex flex-col items-center gap-1">
                  <div
                    className="border-2 border-dashed border-gray-300 rounded-1xl bg-white/70 flex items-center justify-center transition-all hover:border-blue-500 hover:bg-blue-50"
                    style={{ width: PAGE_PREVIEW_DIMENSION, height: PAGE_PREVIEW_DIMENSION }}
                  >
                    <button
                      type="button"
                      onClick={onAddPage}
                      className="flex h-full w-full flex-col items-center justify-center gap-2 px-2 text-sm font-medium text-gray-500"
                    >
                      <Plus className="w-8 h-8 text-gray-400" />
                      Add 2 Pages & Images 
                    </button>
                  </div>
                  <p style={{ width: PAGE_PREVIEW_DIMENSION }} className="text-center text-xs text-gray-500">
                   Add More Page & Images
                  </p>
                  <p className="text-center text-[11px] text-gray-400" style={{ width: PAGE_PREVIEW_DIMENSION }}>
                    {extraPages > 0
                      ? `${extraPages} extra page${extraPages > 1 ? 's' : ''}: ${formatCurrency(extraCost)}`
                      : `Add 2 pages for ${formatCurrency(nextPairCost)}`}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="p-4 sm:p-6 border-t border-gray-200 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
