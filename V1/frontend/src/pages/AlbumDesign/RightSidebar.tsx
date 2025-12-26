import { CSSProperties, useState } from 'react';
import {
  LayoutGrid,
  Palette,
  Smile,
  Type,
  X,
  ZoomIn,
  ZoomOut,
  Minimize2,
  Settings,
  type LucideIcon,
} from 'lucide-react';
import { AlbumPage, CaptionPosition, LayoutTemplateId, layoutTemplates } from './layouts';
import { coverColors } from './constants';

/* -------------------------
   Types & constants
--------------------------*/
type RightSidebarProps = {
  page: AlbumPage | null;
  selectedSlotId: string | null;
  onSlotZoomChange: (slotId: string, zoom: number) => void;
  onTextChange: (value: string) => void;
  onCaptionPositionChange: (position: CaptionPosition) => void;
  onLayoutChange: (layoutId: LayoutTemplateId) => void;
  onBackgroundChange: (color: string) => void;
  className?: string;
  style?: CSSProperties;
  isLocked?: boolean;
  lockedCopy?: {
    title: string;
    message: string;
  } | null;
};

type MobileNavItem = {
  id: string;
  label: string;
  Icon: LucideIcon;
};

const DEFAULT_MOBILE_NAV_ITEMS: MobileNavItem[] = [
  { id: 'rs-caption', label: 'Add caption', Icon: Type },
  { id: 'rs-caption-emoji', label: 'Emoji', Icon: Smile },
  { id: 'rs-layout', label: 'Layouts', Icon: LayoutGrid },
  { id: 'rs-zoom', label: 'Image zoom', Icon: ZoomIn },
  { id: 'rs-bg', label: 'Background color', Icon: Palette },
];

const EMOJI_PALETTE = ['😊', '❤️', '🎉', '✨', '📷', '🌟', '🥳', '💖', '😍', '🤍'];

const CAPTION_POSITION_OPTIONS: { value: CaptionPosition; label: string }[] = [
  { value: 'top', label: 'Top' },
  { value: 'bottom', label: 'Bottom' },
];

const MOBILE_SECTION_ORDER = ['rs-caption', 'rs-caption-emoji', 'rs-layout', 'rs-zoom', 'rs-bg'] as const;
type MobileSectionId = (typeof MOBILE_SECTION_ORDER)[number];
const MOBILE_SECTION_IDS = MOBILE_SECTION_ORDER as readonly string[];
const isMobileSectionId = (id: string): id is MobileSectionId => MOBILE_SECTION_IDS.includes(id);
/* -------------------------
   Component
--------------------------*/
export default function RightSidebar({
  page,
  selectedSlotId,
  onSlotZoomChange,
  onTextChange,
  onCaptionPositionChange,
  onLayoutChange,
  onBackgroundChange,
  className,
  style,
  isLocked = false,
  lockedCopy,
}: RightSidebarProps) {
  /* -------------------------
     Mobile nav state (user-editable)
  --------------------------*/
  const mobileNavItems = DEFAULT_MOBILE_NAV_ITEMS;
  const [activeMobileSectionId, setActiveMobileSectionId] = useState<MobileSectionId>(() => MOBILE_SECTION_ORDER[0]);
  const [isMobileSliderVisible, setMobileSliderVisible] = useState(false);
  const [isNavMinimized, setNavMinimized] = useState(false);

  const handleMobileNavSelect = (id: string) => {
    const sectionId = isMobileSectionId(id) ? id : MOBILE_SECTION_ORDER[0];
    if (sectionId === activeMobileSectionId && isMobileSliderVisible) {
      setMobileSliderVisible(false);
      return;
    }

    setActiveMobileSectionId(sectionId);
    setMobileSliderVisible(true);
  };

  const handleCloseMobileSlider = () => {
    setMobileSliderVisible(false);
  };

  /* -------------------------
     Existing guard rails (unchanged)
  --------------------------*/
  if (!page) {
    return (
      <div
        className={`bg-white flex items-center justify-center text-sm text-gray-500 ${className ?? 'w-80 border-l border-gray-200'}`}
        style={style}
      >
        Select a page to edit its settings.
      </div>
    );
  }

  if (isLocked) {
    return (
      <div className={`bg-white hidden 2xl:flex flex-col h-full ${className ?? 'w-80 border-l border-gray-200'}`} style={style}>
        <div className="p-2 space-y-3">
          <p className="text-base font-semibold text-gray-800">{lockedCopy?.title ?? 'Editing locked'}</p>
          <p className="text-sm text-gray-600">
            {lockedCopy?.message ?? 'This page cannot be edited in the builder.'}
          </p>
        </div>
      </div>
    );
  }

  const selectedSlot = page.slots.find((slot) => slot.id === selectedSlotId) ?? null;
  const slotZoom = selectedSlot?.zoom ?? 1;

  const renderCaptionSection = (includeId = false, showQuickEmoji = true) => {
    const captionPosition = page.captionPosition ?? 'bottom';
    return (
      <div id={includeId ? 'rs-caption' : undefined} className="p-1 space-y-3 ">
        <div className="flex items-center gap-2 ">
          <h3 className="text-sm font-semibold flex items-center gap-1">
            <Type className="w-4 h-4" />
            Caption
          </h3>
        </div>
        <textarea
          value={page.text}
          onChange={(event) => onTextChange(event.target.value)}
          placeholder="Add caption text..."
          rows={3}
          className="w-full px-2 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
        />
        <div className="space-y-1">
          <p className="text-[10px] font-semibold uppercase tracking-wide text-gray-500">Position</p>
          <div className="flex gap-2">
            {CAPTION_POSITION_OPTIONS.map((option) => {
              const isActive = captionPosition === option.value;
              return (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => onCaptionPositionChange(option.value)}
                  className={`flex-1 rounded-2xl border px-3 py-2 text-[11px] font-semibold uppercase tracking-wide transition ${
                    isActive
                      ? 'border-blue-500 bg-blue-50 text-blue-700'
                      : 'border-gray-200 bg-white text-gray-600 hover:border-gray-300'
                  }`}
                  aria-pressed={isActive}
                >
                  {option.label}
                </button>
              );
            })}
          </div>
        </div>
        {showQuickEmoji && (
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold text-gray-500 uppercase tracking-wide flex items-center gap-1">
              <Smile className="w-3 h-3" />
              Quick emoji
            </span>
            <div className="flex flex-wrap gap-1">
              {EMOJI_PALETTE.map((emoji) => (
                <button
                  key={emoji}
                  type="button"
                  onClick={() => onTextChange(`${page.text}${emoji}`)}
                  className="px-2 py-1 rounded-full border border-gray-200 text-sm hover:border-blue-400 hover:text-blue-600 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-1"
                  title={`Insert ${emoji}`}
                >
                  {emoji}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  };

  const renderEmojiOnlySection = () => (
    <div id="rs-caption-emoji" className="p-1 space-y-3">
      <div className="flex items-center gap-2">
        <h3 className="text-sm font-semibold flex items-center gap-1">
          <Smile className="w-4 h-4" />
          Emoji
        </h3>
      </div>
      <div className="flex flex-wrap gap-1">
        {EMOJI_PALETTE.map((emoji) => (
          <button
            key={emoji}
            type="button"
            onClick={() => onTextChange(`${page.text}${emoji}`)}
            className="px-2 py-1 rounded-full border border-gray-200 text-sm hover:border-blue-400 hover:text-blue-600 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-1"
            title={`Insert ${emoji}`}
          >
            {emoji}
          </button>
        ))}
      </div>
    </div>
  );

  const renderLayoutSection = (includeId = false) => (
    <div id={includeId ? 'rs-layout' : undefined} className="p-1">
      <h3 className="text-sm font-semibold mb-3 flex items-center gap-1">
        <LayoutGrid className="w-4 h-4" />
        Layout
      </h3>
      <div className="grid grid-cols-2 gap-2 md:gap-1 auto-rows-[minmax(90px,1fr)] max-h-64 overflow-y-auto pr-1 ">
        {layoutTemplates.map((template) => {
          const isSelected = page.layoutId === template.id;
          return (
            <button
              key={template.id}
              type="button"
              onClick={() => onLayoutChange(template.id)}
              aria-label={template.label}
              title={template.label}
              className={`group relative flex h-full w-full items-center justify-center rounded-2xl border-2 bg-white transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400 ${
                isSelected ? 'border-blue-500 bg-blue-50 shadow-sm' : 'border-gray-200 bg-white hover:border-gray-300'
              }`}
            >
              <span className="sr-only">{template.label}</span>
              <div className="pointer-events-none flex h-full w-full items-center justify-center p-1">
                <div
                  className={`flex h-full w-full items-center justify-center rounded-2xl border ${
                    isSelected ? 'border-blue-200 bg-white' : 'border-gray-200 bg-gray-50'
                  }`}
                >
                  <div className="w-full h-full rounded-xl p-1">
                    <div className={`grid h-full w-full ${template.previewClass}`}>
                      {Array.from({ length: template.slotCount }).map((_, index) => (
                        <div
                          key={`${template.id}-slot-${index}`}
                          className={`rounded-md border ${
                            isSelected ? 'border-blue-300 bg-blue-50' : 'border-gray-300 bg-white'
                          } ${template.previewSlotClassNames?.[index] ?? ''}`}
                        />
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );

  const renderZoomSection = (includeId = false) => (
    <div id={includeId ? 'rs-zoom' : undefined} className="p-1">
      <h3 className="text-sm font-semibold mb-3 flex items-center gap-1">
        <ZoomIn className="w-4 h-4" />
        Image zoom
      </h3>
      {selectedSlot ? (
        <div className="space-y-3">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => onSlotZoomChange(selectedSlot.id, Math.max(0.5, slotZoom - 0.1))}
              className="p-1 bg-gray-100 hover:bg-gray-200 rounded transition-colors"
            >
              <ZoomOut className="w-2 h-2" />
            </button>
            <input
              type="range"
              min={0.5}
              max={2}
              step={0.05}
              value={slotZoom}
              onChange={(event) => onSlotZoomChange(selectedSlot.id, parseFloat(event.target.value))}
              className="flex-1"
            />
            <button
              type="button"
              onClick={() => onSlotZoomChange(selectedSlot.id, Math.min(2, slotZoom + 0.1))}
              className="p-1 bg-gray-100 hover:bg-gray-200 rounded transition-colors"
            >
              <ZoomIn className="w-2 h-2" />
            </button>
          </div>
        </div>
      ) : (
        <p className="text-sm text-gray-500">Select an image slot to adjust zoom.</p>
      )}
    </div>
  );

  const renderBackgroundSection = (includeId = false) => (
    <div id={includeId ? 'rs-bg' : undefined} className="p-1">
      <h3 className="text-sm font-semibold mb-3 flex items-center gap-1">
        <Palette className="w-4 h-4" />
        Background
      </h3>
      <div className="space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center gap-1">
          <input
            type="color"
            value={page.background}
            onChange={(event) => onBackgroundChange(event.target.value)}
            className="w-10 h-10 min-w-5 min-h-5 2xl:min-w-10 2xl:min-h-10 border border-gray-300 rounded cursor-pointer"
          />
          <input
            type="text"
            value={page.background}
            onChange={(event) => onBackgroundChange(event.target.value)}
            className="flex-1 px-2 py-1.5 border border-gray-300 rounded text-sm focus:ring-2 focus:ring-blue-500"
          />
        </div>
        <div className="grid grid-cols-6 gap-1">
          {coverColors.map((color) => (
            <button
              key={color}
              type="button"
              onClick={() => onBackgroundChange(color)}
              className={`w-full aspect-square rounded border-2 transition-all ${
                page.background === color ? 'border-blue-500 scale-110' : 'border-gray-300'
              }`}
              style={{ backgroundColor: color }}
              title={color}
            />
          ))}
        </div>
      </div>
    </div>
  );

  const renderSectionById = (sectionId: MobileSectionId, includeId: boolean, forMobile = false) => {
    switch (sectionId) {
      case 'rs-caption':
        return renderCaptionSection(includeId, !forMobile);
      case 'rs-caption-emoji':
        return renderEmojiOnlySection();
      case 'rs-layout':
        return renderLayoutSection(includeId);
      case 'rs-zoom':
        return renderZoomSection(includeId);
      case 'rs-bg':
        return renderBackgroundSection(includeId);
      default:
        return null;
    }
  };

  const renderActiveMobileSection = () => (
    <div key={activeMobileSectionId} className="mobile-section-panel">
      {renderSectionById(activeMobileSectionId, false, true)}
    </div>
  );

  /* -------------------------
     Render
  --------------------------*/
  return (
    <>
      <div
        className={`bg-white p-3 pl-2 flex flex-col h-full min-h-0 overflow-y-auto right-sidebar-wrapper ${className ?? 'w-80 border-l border-gray-200'}`}
        style={style}
      >
        {renderCaptionSection(true)}
        {renderLayoutSection(true)}
        {renderZoomSection(true)}
        {renderBackgroundSection(true)}
      </div>

      {/* ============================
            MOBILE: sticky nav (editable)
         ============================ */}
      <div className="mob-sticky-nav">
 
        {isNavMinimized ? (
          <button
            type="button"
            onClick={() => setNavMinimized(false)}
            className="fixed right-4 bottom-24 z-[100] w-12 h-12 bg-white rounded-full shadow-[0_4px_12px_rgba(0,0,0,0.15)] flex items-center justify-center text-gray-700 border border-gray-100 transition-transform hover:scale-105 active:scale-95"
            aria-label="Open controls"
          >
            <Settings className="w-6 h-6" />
          </button>
        ) : (
          <>
            <div
              className={`mobile-section-slider-wrapper ${
                isMobileSliderVisible ? 'mobile-section-slider-visible' : ''
              }`}
              aria-hidden={!isMobileSliderVisible}
            >
              <div className="mobile-section-slider" role="dialog" aria-label="Mobile editor panel">
                <button
                  type="button"
                  onClick={handleCloseMobileSlider}
                  className="mobile-section-close-btn"
                  aria-label="Close panel"
                >
                  <X className="w-4 h-4" />
                </button>
                {renderActiveMobileSection()}
              </div>
            </div>
            <div className="mobile-nav-bar group">
              {/* Minimize Button */}
              <button
                type="button"
                onClick={() => setNavMinimized(true)}
                className="absolute right-0 -top-10 mr-2 bg-white/90 backdrop-blur-sm p-2 rounded-full shadow-sm border border-gray-200 text-gray-600 hover:text-gray-900 transition-all z-50 flex items-center justify-center"
                aria-label="Minimize controls"
                title="Minimize"
              >
                <Minimize2 className="w-4 h-4" />
              </button>
              
              <div className="mobile-nav-items">
                {mobileNavItems.map((item) => {
                  const Icon = item.Icon;
                  const isActive = activeMobileSectionId === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleMobileNavSelect(item.id)}
                      className={`mobile-nav-button ${isActive ? 'text-blue-600 font-semibold' : 'text-gray-700'}`}
                      aria-pressed={isActive}
                    >
                      <Icon className="w-5 h-5" />
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </>
        )}
      </div>
    </>
  );
}
