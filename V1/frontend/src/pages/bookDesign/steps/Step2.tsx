import { OrderData, UpdateOrderDataFn } from '../types';

type Step2Props = {
  orderData: OrderData;
  updateOrderData: UpdateOrderDataFn;
  onNext: () => void;
  onBack: () => void;
};

export function Step2({ orderData, updateOrderData, onNext, onBack }: Step2Props) {
  const canProceed = Boolean(orderData.bookSize) && typeof orderData.pages === 'number';

  return (
    <section className="bg-white rounded-1xl shadow-xl p-6 sm:p-8 max-w-3xl w-full" >
      <h2 className="text-3xl sm:text-4xl font-bold mb-8" style={{ fontFamily: "'Caveat', cursive" }}>
        Step 2: Select Size &amp; Pages
      </h2>

      <div className="mb-8">
        <label className="text-3xl sm:text-4xl font-bold mb-8" style={{ fontFamily: "'Caveat', cursive", fontSize:"26px" }}>
          Book Size*
        </label>
        <div className=""style={{display: 'flex', gap:'20px' }}>
          {[
            { size: '8x8' as const, label: '(8" x 8")', heightClass: 'h-20', },
            // { size: '10x10' as const, label: '(10" x 10")', heightClass: 'h-24', },
          ].map(({ size, label, heightClass }) => (
            <button
              key={size}
              type="button"
              onClick={() => updateOrderData({ bookSize: size })}
              className={`border-2 rounded-xl p-4 sm:p-6 transition-all  ${
                orderData.bookSize === size ? 'border-[#1a4d3f] bg-[#1a4d3f]/5' : 'border-gray-300 hover:border-gray-400'
              }`}style={{maxWidth:'150px'}}
            >
                <div className={`w-full ${heightClass} bg-[#ecebd5] rounded-lg mb-3`} />
                <p className="text-center" style={{ fontFamily: 'cursive' }}>
                  {label}
                </p>
              </button>
            ))}
        </div>
      </div>

      <div className="mb-6">
        <label className="block text-lg mb-3 semibold text-gray-700" style={{fontFamily: "'Caveat', cursive", fontSize:"26px" }}>
          Select number of pages*
        </label>
        <div className=""style={{ display: 'flex', gap:'20px' }}>
          {[20, 25, 30].map((count) => (
            <button
              key={count}
              type="button"
              onClick={() => updateOrderData({ pages: count })}
              className={`flex-1 border-2 rounded-xl px-6 py-4 transition-all ${
                orderData.pages === count ? 'border-[#1a4d3f] bg-[#1a4d3f]/5' : 'border-gray-300 hover:border-gray-400'
              }`}style={{maxWidth:'150px'}}
            >
              <p className="text-center" style={{fontFamily: "'Caveat', cursive" }}>
                {count} pages
              </p>
            </button>
          ))}
        </div>
      </div>

      <div className="flex flex-col sm:flex-row justify-between gap-4 mt-8">
        <button
          type="button"
          onClick={onBack}
          className="px-6 sm:px-8 py-3 bg-gray-400 text-white rounded-full hover:bg-gray-500 transition-colors"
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

export default Step2;
