import { OrderData, UpdateOrderDataFn } from '../types';

type Step3Props = {
  orderData: OrderData;
  updateOrderData: UpdateOrderDataFn;
  onNext: () => void;
  onBack: () => void;
};

const colors = [
  
  '#ffffff',
  '#f2efeb',
  '#fcc0c5',
  '#edb8cf',
  '#d5e597',
  '#c8d9ee', 
  '#b99cc8',
  '#7564ab',
  '#c8713c',
  '#1848a0',
  
];
export const lightCoverFontColors = ['#b99cc8', '#7564ab', '#c8713c', '#1848a0'];
export const darkCoverFontColors = ['#ffffff', '#f2efeb', '#fcc0c5', '#edb8cf', '#d5e597', '#c8d9ee',];
export function Step3({ orderData, updateOrderData, onNext, onBack }: Step3Props) {
  const canProceed = Boolean(orderData.coverColor);

  return (
    <section className="bg-white rounded-2xl shadow-xl p-6 sm:p-8 max-w-3xl w-full">
      <h2 className="text-3xl sm:text-4xl mb-3 akuStep1Title" style={{fontSize:"26px"}}
      >
        Step 3: Choose Color
      </h2>

      <div className="mb-3">
        <label className="block mb-3 text-gray-700 akuStep1subTitle" style={{fontSize:"22px"}}
        >
          Select Cover Color*
        </label>
        <div className="flex gap-3 flex-wrap max-sm:gap-2 max-sm:justify-start" style={{ display:'flex', gap:"0.5rem" }}>
  {colors.map((color) => (
    <button
      key={color}
      type="button"
      onClick={() => updateOrderData({ coverColor: color })}
      className={`w-12 h-12 max-sm:w-10 max-sm:h-10 rounded-full border-2 transition-all ${
        orderData.coverColor === color
          ? 'border-[#1a4d3f] ring-1 ring-[#1a4d3f] ring-offset-2 scale-110'
          : 'border-[#d7e3db] hover:border-[#1a4d3f] hover:scale-105'
      }`}
      style={{ backgroundColor: color }}
      title={color}
    />
  ))}
</div>

        {/* {orderData.coverColor && (
          // <p className="mt-4 text-sm text-gray-600" style={{ fontFamily: 'cursive' }}>
          //   Selected colour: {orderData.coverColor}
          // </p>
        )} */}
      </div>

      <div className="flex flex-col sm:flex-row justify-between gap-4 mt-8">
        <button
          type="button"
          onClick={onBack}
          className="px-6 sm:px-8 py-3 bg-gray-400 text-white rounded-full hover:bg-gray-500 transition-colors"
          style={{ fontFamily: "'Caveat', cursive", fontSize: "16px" }}
        >
          Back
        </button>
        <button
          type="button"
          onClick={onNext}
          disabled={!canProceed}
          className="px-6 sm:px-8 py-3 bg-[#1a4d3f] text-white rounded-full hover:bg-[#2a5d4f] transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          style={{ fontFamily: "'Caveat', cursive", fontSize: "16px"}}
        >
          Next Step
        </button>
      </div>
    </section>
  );
}

export default Step3;
