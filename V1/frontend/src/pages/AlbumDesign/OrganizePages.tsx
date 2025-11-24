import { memo, useMemo, useState } from 'react';
import { AlertTriangle, GripVertical, Plus, Trash2, X } from 'lucide-react';
import { AlbumPage, AlbumSlot, getLayoutTemplate } from './layouts';
import { SelectedPhoto } from '../../context/DesignAlbumContext';

type OrganizePagesProps = {
  pages: AlbumPage[];
  photos: SelectedPhoto[];
  onClose: () => void;
  onReorder: (next: AlbumPage[]) => void;
  onAddPage: () => void;
  onDeletePage: (pageId: string) => void;
  maxPages: number;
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
  const placeholderClasses = `flex flex-col items-center justify-center gap-1 rounded-sm border border-dashed text-[10px] uppercase tracking-wide ${baseClass}`;

  if (!slot.imageId) {
    return (
      <div
        key={slot.id ?? `slot-${slotIndex}`}
        className={`${placeholderClasses} bg-gray-50 border-gray-300 text-gray-400`}
      >
        <AlertTriangle className="w-3.5 h-3.5 text-gray-400" />
        <span>Empty</span>
      </div>
    );
  }
  const photo = photoMap.get(slot.imageId);
  if (!photo) {
    return (
      <div
        key={slot.id ?? `slot-${slotIndex}`}
        className={`${placeholderClasses} bg-amber-50 border-amber-300 text-amber-600`}
      >
        <AlertTriangle className="w-3.5 h-3.5 text-amber-500" />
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
};

const PagePreview = memo(
  ({ page, photoMap }: PagePreviewProps) => {
    if (page.id === 'back-cover') {
      return (
        <div
          className="w-full h-full flex items-center justify-center rounded-lg text-center text-white text-[10px] font-semibold shadow-inner"
          style={{ backgroundColor: page.background }}
        >
          Back Cover
        </div>
      );
    }

    const template = getLayoutTemplate(page.layoutId);
    return (
      <div className="w-full h-full flex flex-col" style={{ backgroundColor: page.background }}>
        <div className={`flex-1 grid place-content-end ${template.previewClass}`}>
          {page.slots.length > 0
            ? page.slots.map((slot, index) => renderSlotPreview(slot, index, template.previewSlotClassNames, photoMap))
            : Array.from({ length: template.slotCount }).map((_, index) => (
                <div
                  key={`${page.id}-fallback-${index}`}
                  className={`bg-gray-200 rounded-sm ${template.previewSlotClassNames?.[index] ?? ''}`}
                />
              ))}
        </div>
        {page.text && <div className="text-center text-[6px] px-1 pb-1 truncate">{page.text}</div>}
      </div>
    );
  },
  (previous, next) => previous.page === next.page && previous.photoMap === next.photoMap
);

export default function OrganizePages({ pages, photos, onClose, onReorder, onAddPage, onDeletePage, maxPages }: OrganizePagesProps) {
  const [draggedIndex, setDraggedIndex] = useState<number | null>(null);
  const photoMap = useMemo(() => new Map(photos.map((photo) => [photo.id, photo])), [photos]);
  const totalPages = pages.length;
  const canAddPage = totalPages < maxPages;
  const remainingSlots = Math.max(0, maxPages - totalPages);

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
            {pages.map((page, index) => (
              <div
                key={page.id}
                draggable={index > 1}
                onDragStart={() => handleDragStart(index)}
                onDragOver={(event) => handleDragOver(event, index)}
                onDragEnd={handleDragEnd}
                className={`relative group ${index > 1 ? 'cursor-move' : 'cursor-default'} ${
                  draggedIndex === index ? 'opacity-50' : ''
                }`}
              >
                <div className="w-40 h-56 bg-white border-2 border-gray-300 rounded-lg overflow-hidden shadow-md hover:shadow-lg transition-shadow flex flex-col">
                  <PagePreview page={page} photoMap={photoMap} />
                </div>
                <div className="mt-2 text-center">
                  <p className="text-sm font-medium">{getPageLabel(index)}</p>
                </div>
                {index > 1 && (
                  <div className="absolute top-2 left-2 opacity-0 group-hover:opacity-100 transition-opacity">
                    <div className="bg-white rounded p-1 shadow-md">
                      <GripVertical className="w-4 h-4 text-gray-600" />
                    </div>
                  </div>
                )}
                {index > 1 && (
                  <button
                    type="button"
                    onClick={() => onDeletePage(page.id)}
                    className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity bg-red-500 text-white p-1.5 rounded-lg hover:bg-red-600"
                    title="Delete Page"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            ))}

            <div className="flex flex-col items-center gap-1">
              <button
                type="button"
                onClick={onAddPage}
                disabled={!canAddPage}
                title={canAddPage ? undefined : `You selected a ${maxPages}-page album`}
                className={`w-40 h-56 border-2 border-dashed rounded-lg flex flex-col items-center justify-center transition-colors group ${
                  canAddPage
                    ? 'border-gray-400 hover:border-blue-500 hover:bg-blue-50'
                    : 'border-gray-300 bg-gray-50 cursor-not-allowed opacity-60'
                }`}
              >
                <Plus
                  className={`w-8 h-8 mb-2 ${canAddPage ? 'text-gray-400 group-hover:text-blue-500' : 'text-gray-300'}`}
                />
                <span
                  className={`text-sm font-medium ${
                    canAddPage ? 'text-gray-600 group-hover:text-blue-600' : 'text-gray-400'
                  }`}
                >
                  {canAddPage ? `Add Page${remainingSlots ? ` (${remainingSlots} left)` : ''}` : 'Page Limit Reached'}
                </span>
              </button>
              {!canAddPage && (
                <p className="w-40 text-center text-xs text-gray-500">
                  Remove a page to stay within the {maxPages}-page selection.
                </p>
              )}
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

