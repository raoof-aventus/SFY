import { useCallback, useMemo, useState } from 'react';
import type { CSSProperties } from 'react';
import { ChevronLeft, ChevronRight, Image as ImageIcon, LayoutGrid, ShoppingCart, Type as TypeIcon, ZoomIn, ZoomOut } from 'lucide-react';
import { BuilderState, AlbumPage, AlbumSlot, getLayoutTemplate } from './layouts';
import { useDesignAlbum } from '../../context/DesignAlbumContext';
import { calculateAlbumPrice } from './pricing';
import { FrontCoverPreviewCanvas, FRONT_COVER_CANVAS_HEIGHT, FRONT_COVER_CANVAS_WIDTH } from './FrontCoverPreview';
import type { FrontCoverPreviewContent } from './FrontCoverPreview';
import './Step4Preview.css';

type EditMode = 'layout' | 'image' | 'text';

type PreviewDimensionsStyle = CSSProperties & {
  '--preview-width': string;
  '--preview-height': string;
  '--preview-ratio': string;
};

type Step4PreviewProps = {
  builderState: BuilderState;
  onBackToBuilder: () => void;
  onEditPage: (pageId: string, mode: EditMode) => void;
  onProceedToCart: () => void;
};

const clampZoom = (value: number) => Math.min(2, Math.max(0.6, Number(value.toFixed(2))));
const PAGE_PREVIEW_WIDTH = 400;
const PAGE_PREVIEW_HEIGHT = 350;

const getPageLabel = (index: number) => {
  if (index === 0) return 'Back Cover';
  if (index === 1) return 'Front Cover';
  return `Page ${index - 1}`;
};

export default function Step4Preview({ builderState, onBackToBuilder, onEditPage, onProceedToCart }: Step4PreviewProps) {
  const { coverInfo, photos } = useDesignAlbum();

  const frontCoverPreview = useMemo<FrontCoverPreviewContent>(
    () => ({
      coverPhoto: coverInfo.coverPhoto,
      albumTitle: coverInfo.albumTitle || 'Stories For You',
      albumSubtitle: coverInfo.albumSubtitle || '-',
      coverColor: coverInfo.coverColor,
      fontOption: coverInfo.selectedFont,
    }),
    [coverInfo.albumTitle, coverInfo.albumSubtitle, coverInfo.coverColor, coverInfo.coverPhoto, coverInfo.selectedFont]
  );

  const photoLookup = useMemo(() => {
    const map = new Map<string, string>();
    photos.forEach((photo) => {
      map.set(photo.id, photo.url);
    });
    return map;
  }, [photos]);

  const handleQuickEdit = useCallback(
    (pageId: string, mode: EditMode) => {
      onEditPage(pageId, mode);
    },
    [onEditPage]
  );

  const renderSheetPreview = useCallback(
    (page: AlbumPage, index: number) => {
      const template = getLayoutTemplate(page.layoutId);
      const slotsForPreview: (AlbumSlot | null)[] =
        page.slots.length > 0 ? page.slots : Array.from({ length: template.slotCount }, () => null);
      const isFrontCover = page.id === 'front-cover';
      const isBackCover = page.id === 'back-cover';
      const previewWidth = isFrontCover ? FRONT_COVER_CANVAS_WIDTH : PAGE_PREVIEW_WIDTH;
      const previewHeight = isFrontCover ? FRONT_COVER_CANVAS_HEIGHT : PAGE_PREVIEW_HEIGHT;
      const previewContainerClasses = [
        'relative rounded-2xl flex items-center justify-center',
        isFrontCover ? 'bg-transparent p-0' : 'border border-[#d7e3db] bg-white p-1',
      ]
        .filter(Boolean)
        .join(' ');
      const previewDimensions: PreviewDimensionsStyle = {
        '--preview-width': `${previewWidth}px`,
        '--preview-height': `${previewHeight}px`,
        '--preview-ratio': `${previewWidth} / ${previewHeight}`,
      };

      return (
        <div
          key={page.id}
          className="flex flex-col gap-3 rounded-2xl border border-[#e0eadf] bg-[#fcfaf4] p-4 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md step4-preview__page-card"
        >
          <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wide text-[#133a27]">
            <span>{getPageLabel(index)}</span>
            <span className="text-[10px] text-[#6b7f7a]">
              {template.slotCount} photo{template.slotCount === 1 ? '' : 's'}
            </span>
          </div>
          <div className="step4-preview__preview-shell">
            <div className={`${previewContainerClasses} step4-preview__preview-container`} style={previewDimensions}>
              {isFrontCover ? (
                <FrontCoverPreviewCanvas
                  albumTitle={frontCoverPreview.albumTitle}
                  albumSubtitle={frontCoverPreview.albumSubtitle}
                  coverColor={frontCoverPreview.coverColor}
                  coverPhoto={frontCoverPreview.coverPhoto}
                  fontOption={frontCoverPreview.fontOption}
                  width={FRONT_COVER_CANVAS_WIDTH}
                  height={FRONT_COVER_CANVAS_HEIGHT}
                  className="step4-preview__cover-canvas"
                />
              ) : isBackCover ? (
                <div className="flex h-full w-full items-center justify-center rounded-2xl border-2 border-dashed border-[#d7e3db] bg-[#f9f6f0] text-center text-[11px] text-[#6b7f7a] px-4">
                  Back cover prints blank by design.
                </div>
              ) : (
                <div className={`grid h-full w-full ${template.canvasClass} max-w-[200px] max-h-[233px]`}>
                  {slotsForPreview.map((slot, slotIndex) => {
                    const photoUrl = slot?.imageId ? photoLookup.get(slot.imageId) : undefined;
                    return (
                      <div
                        key={slot?.id ?? `${page.id}-thumb-${slotIndex}`}
                        className={`rounded-xl border ${photoUrl ? 'border-transparent overflow-hidden shadow-inner' : 'border-dashed border-[#d7e3db] text-[10px] text-[#6b7f7a] flex items-center justify-center bg-[#f9f6f0]'}`}
                      >
                        {photoUrl ? (
                          <img src={photoUrl} alt="Sheet preview" className="h-full w-full object-cover" />
                        ) : (
                          'Empty'
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
              {!isFrontCover && <div className="pointer-events-none absolute inset-1 rounded-2xl border border-black/5" />}
            </div>
          </div>
          {page.text && <p className="text-xs text-center text-[#133a27] line-clamp-2">{page.text}</p>}
          <div className="flex flex-wrap gap-2 text-[11px] font-semibold text-[#133a27] step4-preview__page-actions">
            <button
              type="button"
              onClick={() => handleQuickEdit(page.id, 'layout')}
              className="inline-flex items-center gap-1 rounded-full border border-[#d7e3db] px-3 py-1 transition hover:border-[#133a27]"
            >
              <LayoutGrid className="w-3.5 h-3.5" />
              Layout
            </button>
            <button
              type="button"
              onClick={() => handleQuickEdit(page.id, 'image')}
              className="inline-flex items-center gap-1 rounded-full border border-[#d7e3db] px-3 py-1 transition hover:border-[#133a27]"
            >
              <ImageIcon className="w-3.5 h-3.5" />
              Images
            </button>
            <button
              type="button"
              onClick={() => handleQuickEdit(page.id, 'text')}
              className="inline-flex items-center gap-1 rounded-full border border-[#d7e3db] px-3 py-1 transition hover:border-[#133a27]"
            >
              <TypeIcon className="w-3.5 h-3.5" />
              Text
            </button>
          </div>
        </div>
      );
    },
    [frontCoverPreview, handleQuickEdit, photoLookup]
  );

  const spreads = useMemo(() => {
    const result: AlbumPage[][] = [];
    for (let index = 0; index < builderState.pages.length; index += 2) {
      result.push(builderState.pages.slice(index, index + 2));
    }
    return result;
  }, [builderState.pages]);

  const [spreadIndex, setSpreadIndex] = useState(0);
  const [zoom, setZoom] = useState(1);

  const currentSpread = spreads[spreadIndex] ?? [];
  const totalPages = builderState.pages.length;
  const totalPrice = useMemo(() => calculateAlbumPrice(totalPages), [totalPages]);
  const formattedPrice = useMemo(
    () => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' }).format(totalPrice),
    [totalPrice]
  );

  const handlePrevious = () => {
    setSpreadIndex((current) => Math.max(0, current - 1));
  };

  const handleNext = () => {
    setSpreadIndex((current) => Math.min(spreads.length - 1, current + 1));
  };

  return (
    <main className="min-h-screen bg-[#f4efdc] py-10 px-4 sm:px-6 step4-preview">
      <div className="mx-auto max-w-7xl space-y-8 step4-preview__container">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between step4-preview__intro">
          <div>
            <h1 className="text-2xl sm:text-3xl font-serif text-[#133a27]">Preview & Final Adjustments</h1>
            <p className="text-sm text-[#6b7f7a] mt-1">Review every spread before you move to checkout.</p>
          </div>
          <button
            type="button"
            onClick={onBackToBuilder}
            className="inline-flex items-center gap-2 rounded-full border border-[#d7e3db] px-5 py-2 text-sm font-semibold text-[#133a27] transition hover:-translate-y-0.5 hover:border-[#133a27]"
          >
            Back to editor
          </button>
        </div>

        <section className="rounded-3xl border border-[#e0eadf] bg-white p-6 sm:p-8 shadow-lg shadow-[#133a27]/10 step4-preview__preview-panel">
          <header className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between step4-preview__toolbar">
            <div className="flex items-center gap-2 step4-preview__pager">
              <button
                type="button"
                onClick={handlePrevious}
                disabled={spreadIndex === 0}
                className="p-2 rounded-full border border-[#d7e3db] text-[#133a27] disabled:opacity-40 disabled:cursor-not-allowed hover:border-[#133a27] transition"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <span className="text-sm font-semibold text-[#133a27]">
                Spread {Math.min(spreadIndex + 1, spreads.length)} of {Math.max(spreads.length, 1)}
              </span>
              <button
                type="button"
                onClick={handleNext}
                disabled={spreadIndex >= spreads.length - 1}
                className="p-2 rounded-full border border-[#d7e3db] text-[#133a27] disabled:opacity-40 disabled:cursor-not-allowed hover:border-[#133a27] transition"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            </div>

            <div className="flex items-center gap-3 step4-preview__zoom">
              <button
                type="button"
                onClick={() => setZoom((value) => clampZoom(value - 0.1))}
                className="p-2 rounded-full border border-[#d7e3db] text-[#133a27] hover:border-[#133a27] transition"
              >
                <ZoomOut className="w-4 h-4" />
              </button>
              <span className="text-sm font-medium text-[#133a27]">{Math.round(zoom * 100)}%</span>
              <button
                type="button"
                onClick={() => setZoom((value) => clampZoom(value + 0.1))}
                className="p-2 rounded-full border border-[#d7e3db] text-[#133a27] hover:border-[#133a27] transition"
              >
                <ZoomIn className="w-4 h-4" />
              </button>
            </div>
          </header>

          <div className="mt-8 flex flex-col items-center gap-8 step4-preview__spread-wrapper">
            <div
              className="flex flex-col md:flex-row items-center gap-8 step4-preview__spread"
              style={{ transform: `scale(${zoom})`, transformOrigin: 'center' }}
            >
              {currentSpread.length > 0 ? (
                currentSpread.map((page, spreadOffset) => renderSheetPreview(page, spreadIndex * 2 + spreadOffset))
              ) : (
                <div className="rounded-2xl border border-[#d7e3db] bg-[#f9f6f0] px-6 py-8 text-sm text-[#6b7f7a]">
                  No pages available. Return to the editor to add spreads to your album.
                </div>
              )}
            </div>
          </div>
        </section>

        

        <section className="grid gap-6 lg:grid-cols-[2fr_1fr] step4-preview__summary-section">
          <div className="rounded-3xl border border-[#e0eadf] bg-white p-6 shadow">
            <h2 className="text-lg font-semibold text-[#133a27]">Project summary</h2>
            <dl className="mt-4 grid gap-4 sm:grid-cols-2 text-sm text-[#133a27] step4-preview__summary-grid">
              <div className="rounded-2xl border border-[#d7e3db] bg-[#f9f6f0] px-4 py-3 shadow-sm">
                <dt className="text-xs uppercase text-[#6b7f7a]">Title</dt>
                <dd className="mt-1 font-semibold">{coverInfo.albumTitle || 'Untitled project'}</dd>
              </div>
              <div className="rounded-2xl border border-[#d7e3db] bg-[#f9f6f0] px-4 py-3 shadow-sm">
                <dt className="text-xs uppercase text-[#6b7f7a]">Subtitle</dt>
                <dd className="mt-1 font-semibold">{coverInfo.albumSubtitle || '-'}</dd>
              </div>
              <div className="rounded-2xl border border-[#d7e3db] bg-[#f9f6f0] px-4 py-3 shadow-sm">
                <dt className="text-xs uppercase text-[#6b7f7a]">Cover color</dt>
                <dd className="mt-1 font-semibold flex items-center gap-2">
                  <span className="inline-flex h-4 w-4 rounded-full border border-[#d7e3db]" style={{ backgroundColor: coverInfo.coverColor }} />
                  {coverInfo.coverColor}
                </dd>
              </div>
              <div className="rounded-2xl border border-[#d7e3db] bg-[#f9f6f0] px-4 py-3 shadow-sm">
                <dt className="text-xs uppercase text-[#6b7f7a]">Font</dt>
                <dd className="mt-1 font-semibold">{coverInfo.selectedFont.label}</dd>
              </div>
              <div className="rounded-2xl border border-[#d7e3db] bg-[#f9f6f0] px-4 py-3 shadow-sm">
                <dt className="text-xs uppercase text-[#6b7f7a]">Pages</dt>
                <dd className="mt-1 font-semibold">{totalPages} pages</dd>
              </div>
              <div className="rounded-2xl border border-[#d7e3db] bg-[#f9f6f0] px-4 py-3 shadow-sm">
                <dt className="text-xs uppercase text-[#6b7f7a]">Estimated total</dt>
                <dd className="mt-1 font-semibold">{formattedPrice}</dd>
              </div>
            </dl>
          </div>

          <aside className="rounded-3xl border border-[#e0eadf] bg-white p-6 shadow flex flex-col gap-4 step4-preview__checkout-card">
            <h3 className="text-lg font-semibold text-[#133a27]">Ready to review your cart?</h3>
            <p className="text-sm text-[#6b7f7a]">
              This preview is a final checkpoint for layouts, captions, and cover styling. Continue when everything looks perfect to configure
              quantities and complete checkout. You can always jump back into the editor afterward.
            </p>
            <div className="mt-auto flex flex-col gap-3">
              <button
                type="button"
                onClick={onProceedToCart}
                className="inline-flex items-center justify-center gap-2 rounded-full bg-[#133a27] px-6 py-2 text-sm font-semibold text-white shadow transition hover:-translate-y-0.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#133a27]"
              >
                <ShoppingCart className="w-4 h-4" />
                Continue to cart
              </button>
              <button
                type="button"
                onClick={onBackToBuilder}
                className="inline-flex items-center justify-center gap-2 rounded-full border border-[#d7e3db] px-6 py-2 text-sm font-semibold text-[#133a27] shadow-sm transition hover:-translate-y-0.5 hover:border-[#133a27]"
              >
                Make more edits
              </button>
            </div>
          </aside>
        </section>
      </div>
    </main>
  );
}

