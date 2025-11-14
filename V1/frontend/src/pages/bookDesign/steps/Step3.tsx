import { OrderData, UpdateOrderDataFn } from '../types';

type Step3Props = {
  orderData: OrderData;
  updateOrderData: UpdateOrderDataFn;
  onNext: () => void;
  onBack: () => void;
};

const colors = [
  '#ffffff',
  '#f5e6d3',
  '#ffc0cb',
  '#ff9baa',
  '#b19cd9',
  '#a8d5a1',
  '#d4a5a5',
  '#1e7b8f',
  '#d63384',
  '#6c7897',
  '#ffd700',
  '#8b5a3c',
  '#1e7b7b',
  '#ff8c00',
  '#1a4d3f',
  '#8b0000',
  '#1e3a8a',
];

export function Step3({ orderData, updateOrderData, onNext, onBack }: Step3Props) {
  const canProceed = Boolean(orderData.coverColor);

  return (
    <section className="bg-white rounded-2xl shadow-xl p-6 sm:p-8 max-w-3xl w-full">
      <h2 className="text-3xl sm:text-4xl mb-8" style={{ fontFamily: 'cursive' }}>
        Step 3: Choose Colour
      </h2>

      <div className="mb-8">
        <label className="block text-lg mb-3 text-gray-700" style={{ fontFamily: 'cursive' }}>
          Select Cover Colour*
        </label>
        <div className="grid grid-cols-4 sm:grid-cols-8 gap-3">
          {colors.map((color) => (
            <button
              key={color}
              type="button"
              onClick={() => updateOrderData({ coverColor: color })}
              className={`w-12 h-12 rounded-full border-2 transition-all ${
                orderData.coverColor === color
                  ? 'border-[#1a4d3f] ring-4 ring-[#1a4d3f] ring-offset-2 scale-110'
                  : 'border-[#d7e3db] hover:border-[#1a4d3f] hover:scale-105'
              }`}
              style={{ backgroundColor: color }}
              title={color}
            />
          ))}
        </div>
        {orderData.coverColor && (
          <p className="mt-4 text-sm text-gray-600" style={{ fontFamily: 'cursive' }}>
            Selected colour: {orderData.coverColor}
          </p>
        )}
      </div>

      <div className="flex flex-col sm:flex-row justify-between gap-4 mt-8">
        <button
          type="button"
          onClick={onBack}
          className="px-6 sm:px-8 py-3 bg-gray-800 text-white rounded-full hover:bg-gray-900 transition-colors"
          style={{ fontFamily: 'cursive' }}
        >
          Back
        </button>
        <button
          type="button"
          onClick={onNext}
          disabled={!canProceed}
          className="px-6 sm:px-8 py-3 bg-[#1a4d3f] text-white rounded-full hover:bg-[#2a5d4f] transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          style={{ fontFamily: 'cursive' }}
        >
          Next Step
        </button>
      </div>
    </section>
  );
}

export default Step3;
