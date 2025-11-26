import { ArrowLeft, Eye, Save, ShoppingCart, X } from 'lucide-react';

type Step3HeaderProps = {
  projectName: string;
  onProjectNameChange: (name: string) => void;
  onSave: () => void;
  onPreview: () => void;
  onAddToCart: () => void;
  onExit: () => void;
  onBack?: () => void;
  onNavigateHome?: () => void;
};

export default function Step3Header({
  projectName,
  onProjectNameChange,
  onSave,
  onPreview,
  onAddToCart,
  onExit,
  onBack,
  onNavigateHome,
}: Step3HeaderProps) {
  return (
    <header className="bg-white border-b border-gray-200 px-4 sm:px-6 py-3">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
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
    </header>
  );
}
