import { memo, useMemo, useState } from 'react';
import { AlertTriangle, GripVertical, Plus, Trash2, X } from 'lucide-react';
import { AlbumPage, AlbumSlot, getLayoutTemplate } from './layouts';
import { ALBUM_ADDITIONAL_PAGE_PRICE } from './pricing';
import type { FrontCoverPreviewContent } from './FrontCoverPreview';
import { SelectedPhoto } from '../../context/DesignAlbumContext';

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

const renderSlotPreview = (
  slot: AlbumSlot,
  slotIndex: number,
  previewSlotClassNames: string[] | undefined,
  photoMap: Map<string, SelectedPhoto>,
  fullScreen?: boolean
) => {
  const baseClass = previewSlotClassNames?.[slotIndex] ?? '';
  const sizingClass = fullScreen ? 'w-full h-full' : '';
  const placeholderClasses = `flex flex-col items-center justify-center gap-1 rounded-sm border border-dashed text-[10px] uppercase tracking-wide ${baseClass} ${sizingClass}`;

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
    <div key={slot.id ?? `slot-${slotIndex}`} className={`rounded-sm overflow-hidden ${baseClass} ${sizingClass}`}>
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
    const previewImage = frontCoverPreview.coverPhoto || '/placeholder.jpg';
    const coverTitle = frontCoverPreview.albumTitle || 'Stories For You';
    const coverSubtitle = frontCoverPreview.albumSubtitle || '2025 Edition';
    const coverBgColor = frontCoverPreview.coverColor;
    const coverFont = frontCoverPreview.fontOption?.fontFamily || 'serif';
    if (page.id === 'front-cover') {
      return (
        <div className="w-full h-full flex flex-col rounded-3xl border border-gray-200 bg-white shadow-sm overflow-hidden">
          <div className="h-[60%] w-full overflow-hidden bg-gray-100">
            <img src={previewImage} alt="Cover preview" className="w-full h-full object-cover" />
          </div>
          <div
            className="flex-1 px-2 py-1 flex flex-col items-center justify-center text-center"
            style={{ backgroundColor: coverBgColor, fontFamily: coverFont }}
          >
            <p className="text-[10px] font-semibold text-white italic truncate">{coverTitle}</p>
            <p className="text-[9px] text-white/90 truncate">{coverSubtitle}</p>
            <p className="text-[7px] text-white/80 tracking-[0.3em] uppercase mt-1">Storiesforyou</p>
          </div>
        </div>
      );
    }
    if (page.id === 'back-cover') {
      return (
        <div
          className="w-full h-full rounded-3xl border border-gray-200 shadow-inner flex items-end justify-center text-center px-6 pb-4"
          style={{ backgroundColor: page.background || '#d5e597' }}
        >
          <p
            className="text-base font-semibold text-[#1f1f1f] tracking-[0.25em]"
            style={{ fontFamily: 'Sarabun, sans-serif' }}
          >
            Storiesforyou
          </p>
        </div>
      );
    }

    const template = getLayoutTemplate(page.layoutId);
    return (
      <div className="w-full h-full flex flex-col" style={{ backgroundColor: page.background }}>
        <div className={`flex-1 grid items-stretch justify-stretch ${template.previewClass} gap-0 !p-0`}>
          {page.slots.length > 0
            ? page.slots.map((slot, index) =>
                renderSlotPreview(slot, index, template.previewSlotClassNames, photoMap, true)
              )
            : Array.from({ length: template.slotCount }).map((_, index) => (
                <div
                  key={`${page.id}-fallback-${index}`}
                  className={`bg-gray-200 rounded-sm ${template.previewSlotClassNames?.[index] ?? ''} w-full h-full`}
                />
              ))}
        </div>
        {page.text && <div className="text-center text-[6px] px-1 pb-1 truncate">{page.text}</div>}
      </div>
    );
  },
  (previous, next) =>
    previous.page === next.page &&
    previous.photoMap === next.photoMap &&
    previous.frontCoverPreview === next.frontCoverPreview
);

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
                {pages.map((page, index) => (
                  <div
                    key={page.id}
                    draggable={index > 1}
                    onDragStart={() => handleDragStart(index)}
                    onDragOver={(event) => handleDragOver(event, index)}
                    onDragEnd={handleDragEnd}
                    className={`relative group flex flex-col items-center gap-2 rounded-3xl transition ${index > 1 ? 'cursor-move' : 'cursor-default'} ${
                      draggedIndex === index ? 'opacity-50' : ''
                    }`}
                  >
                    <div className="w-[148px] min-w-[148px] h-[212px] rounded-3xl border border-gray-200 bg-white shadow-sm transition-shadow hover:shadow-lg overflow-hidden">
                      <PagePreview page={page} photoMap={photoMap} frontCoverPreview={frontCoverPreview} />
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
                    {index > 1 && (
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
                ))}

                <div className="flex flex-col items-center gap-1">
                  <div className="w-[148px] min-w-[148px] h-[212px] border-2 border-dashed border-gray-300 rounded-3xl bg-white/70 flex items-center justify-center transition-all hover:border-blue-500 hover:bg-blue-50">
                    <button
                      type="button"
                      onClick={onAddPage}
                      className="flex h-full w-full flex-col items-center justify-center gap-2 px-2 text-sm font-medium text-gray-500"
                    >
                      <Plus className="w-8 h-8 text-gray-400" />
                      Add 2 Pages for <span className="font-semibold text-gray-700">{formatCurrency(nextPairCost)}</span>
                    </button>
                  </div>
                  <p className="w-[148px] text-center text-xs text-gray-500">
                    Extra pages sell at {formatCurrency(ALBUM_ADDITIONAL_PAGE_PRICE)} each, added in pairs. You currently have {extraPages} extra page
                    {extraPages === 1 ? '' : 's'} ({formatCurrency(extraCost)} total).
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

