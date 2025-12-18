import { ArrowLeft, Eye, Menu, Redo2, Save, ShoppingCart, Undo2, X, ZoomIn, ZoomOut } from 'lucide-react';
import { useState } from 'react';

const clampZoom = (value: number) => Math.min(1, Math.max(0.5, Number(value.toFixed(2))));

type Step3HeaderProps = {
  projectName: string;
  zoom: number;
  onProjectNameChange: (name: string) => void;
  onSave: () => void;
  onPreview: () => void;
  onAddToCart: () => void;
  onExit: () => void;
  onBack?: () => void;
  onNavigateHome?: () => void;
  onZoomChange: (zoom: number) => void;
  onUndo: () => void;
  onRedo: () => void;
  canUndo: boolean;
  canRedo: boolean;
};

export default function Step3Header({
  projectName,
  zoom,
  onProjectNameChange,
  onSave,
  onPreview,
  onAddToCart,
  onExit,
  onBack,
  onNavigateHome,
  onZoomChange,
  onUndo,
  onRedo,
  canUndo,
  canRedo,
}: Step3HeaderProps) {
  const [isOpen, setIsOpen] = useState<boolean>(false);
  
  return (
    <>
      {/* Overlay */}
      <div
        onClick={() => setIsOpen(false)}
        className={`fixed inset-0 z-40 bg-black/40 transition-opacity duration-300 ${
          isOpen ? 'opacity-100 visible' : 'opacity-0 invisible'
        }`}
      />    
      {/* Drawer */}
      <aside
        className={`fixed top-0 left-0 z-[100] h-full pt-16 w-72 bg-white shadow-xl
        transform transition-transform duration-300 ease-in-out
        ${isOpen ? 'translate-x-0' : '-translate-x-full'}`}
      >
        {/* Title and Close button */}
        <div className='flex items-center justify-between px-4 pl-5'>
          {onNavigateHome ? (
            <button
              type="button"
              onClick={onNavigateHome}
              className="text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#133a27] rounded-md"
            >
              <h1 className="text-xl font-bold" style={{ fontFamily: 'cursive' }}>
                Stories For You
              </h1>
            </button>
          ) : (
            <h1 className="text-xl font-bold" style={{ fontFamily: 'cursive' }}>
              Stories For You
            </h1>
          )}
          <button
            onClick={() => setIsOpen(false)}
            className="pt-1 text-[16px] font-bold"
          >
            ✕
          </button>
        </div>        
        {/* Save, Preview, Add to Cart, Undo and Zoom */}
        <div className="flex flex-col flex-wrap items-start justify-start mt-2 gap-4 px-5 py-4 space-y-3">        
          {/* Preview */}
          <button onClick={onPreview} className="hover:bg-gray-100 flex items-center gap-2 rounded-lg transition-colors" title="Preview" type="button">
            <Eye className="w-5 h-5" /> <span>Preview</span>
          </button>
          {/* Undo */}
          <button
            type="button"
            onClick={onUndo}
            disabled={!canUndo}
            className="hover:bg-gray-100 flex items-center gap-2 rounded transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
            title="Undo"
          >
            <Undo2 className="w-5 h-5" /><span>Undo</span>
          </button>
          {/* Redo */}
          <button
            type="button"
            onClick={onRedo}
            disabled={!canRedo}
            className="hover:bg-gray-100 flex items-center gap-2 rounded transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
            title="Redo"
          >
            <Redo2 className="w-5 h-5" /><span>Redo</span>
          </button>          
          {/* Zoom */}
          <div className="hidden items-center justify-between sm:justify-end gap-3">
            <button
              type="button"
              onClick={() => onZoomChange(clampZoom(zoom - 0.1))}
              className="hover:bg-gray-100 rounded transition-colors"
              title="Zoom Out"
            >
              <ZoomOut className="w-5 h-5" />
            </button>
            <span className="text-sm font-medium">{Math.round(zoom * 100)}%</span>
            <button
              type="button"
              onClick={() => onZoomChange(clampZoom(zoom + 0.1))}
              className="hover:bg-gray-100 rounded transition-colors"
              title="Zoom In"
            >
              <ZoomIn className="w-5 h-5" />
            </button>
          </div>          
          {/* EXIT */}
          <button
            onClick={onExit}
            className="hover:bg-gray-100 flex items-center gap-2 rounded-lg transition-colors 2xl:hidden"
            title="Exit"
            type="button"
          >
            <X className="w-5 h-5" /> <span>Exit</span>
          </button>
        </div>
      </aside>
      <header className="bg-white border-b border-gray-200 px-4 sm:px-6 py-3">
        {/* Header above >= 1280px */}
        <div className="hidden 2xl:flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              {onBack && (
                <button
                  onClick={onBack}
                  className="hidden lg:inline-flex items-center gap-2 rounded-full border border-gray-300 px-3 py-2 text-sm font-medium text-gray-700 hover:border-gray-400 hover:bg-gray-100 transition-colors"
                  type="button"
                >
                  <ArrowLeft className="w-4 h-4" />
                  Back
                </button>
              )}
              {onNavigateHome ? (
                <button
                  type="button"
                  onClick={onNavigateHome}
                  className="text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#133a27] rounded-md"
                >
                  <h1 className="text-2xl font-bold" style={{ fontFamily: 'cursive' }}>
                    Stories For You
                  </h1>
                </button>
              ) : (
                <h1 className="text-2xl font-bold" style={{ fontFamily: 'cursive' }}>
                  Stories For You
                </h1>
              )}
            </div>
            <button
              onClick={onExit}
              className="p-2 hover:bg-gray-100 rounded-lg transition-colors lg:hidden"
              title="Exit"
              type="button"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="flex items-center justify-between gap-4">
            <input type="text"
              value={projectName ?? ''}
              onChange={(event) => onProjectNameChange(event.target.value)}
              placeholder="Project name"
              className="text-lg font-medium truncate bg-transparent border-b border-transparent focus:border-gray-400 focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap items-center justify-end gap-3">
            <button onClick={onSave} className="p-2 hover:bg-gray-100 rounded-lg transition-colors" title="Save" type="button">
              <Save className="w-5 h-5" />
            </button>

            <button onClick={onPreview} className="p-2 hover:bg-gray-100 rounded-lg transition-colors" title="Preview" type="button">
              <Eye className="w-5 h-5" />
            </button>

            <button
              onClick={onAddToCart}
              className="bg-black text-white px-4 sm:px-6 py-2 rounded-lg hover:bg-gray-800 transition-colors flex items-center gap-2"
              type="button"
            >
              <ShoppingCart className="w-4 h-4" />
              <span className="text-sm font-semibold">Save / Add to cart</span>
            </button>

            <button
              onClick={onExit}
              className="hidden lg:inline-flex p-2 hover:bg-gray-100 rounded-lg transition-colors"
              title="Exit"
              type="button"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>
        {/* Header below < 1280px */}
        <div className='2xl:hidden flex flex-col gap-4'>
          {/* Project name */}
          <div className="flex items-center justify-between gap-4">
            <input type="text"
              value={projectName ?? ''}
              onChange={(event) => onProjectNameChange(event.target.value)}
              placeholder="Project name"
              className="text-lg font-medium truncate bg-transparent border-b border-transparent focus:border-gray-400 focus:outline-none"
            />
            <div className="flex flex-wrap items-center justify-end gap-3">
              <button onClick={onSave} className="sm:block hidden p-2 hover:bg-gray-100 rounded-lg transition-colors" title="Save" type="button">
                <Save className="w-5 h-5" />
              </button>
              <button
                onClick={onAddToCart}
                className="sm:flex hidden bg-black text-white px-4 sm:px-6 py-2 rounded-lg hover:bg-gray-800 transition-colors  items-center gap-2"
                type="button"
              >
                <ShoppingCart className="w-4 h-4" />
                <span className="text-sm font-semibold">Save / Add to cart</span>
              </button>
              <Menu onClick={() => setIsOpen(true)}/>
            </div>          
          </div>
           <div className="flex flex-wrap items-center justify-end gap-3">
              <button onClick={onSave} className="sm:hidden flex p-2 hover:bg-gray-100 rounded-lg transition-colors" title="Save" type="button">
                <Save className="w-5 h-5" />
              </button>
              <button
                onClick={onAddToCart}
                className="sm:hidden flex bg-black text-white px-4 sm:px-6 py-2 rounded-lg hover:bg-gray-800 transition-colors  items-center gap-2"
                type="button"
              >
                <ShoppingCart className="w-4 h-4" />
                <span className="text-sm font-semibold">Save / Add to cart</span>
              </button>
            </div>
        </div>
      </header>
    </>
  );
}
