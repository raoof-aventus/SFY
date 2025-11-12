import { OrderData } from '../types';

type Step1Props = {
  orderData: OrderData;
  updateOrderData: (data: Partial<OrderData>) => void;
  onNext: () => void;
  onBack: () => void;
};

export function Step1({ orderData, updateOrderData, onNext, onBack }: Step1Props) {
  const canProceed =
    orderData.recipientType !== '' &&
    orderData.imageType !== '' &&
    orderData.ageGroup > 0 &&
    orderData.recipientName.trim().length > 0;

  return (
    <section className="bg-white rounded-2xl shadow-xl p-6 sm:p-8 max-w-3xl w-full">
      <h2 className="text-3xl sm:text-4xl mb-8" style={{ fontFamily: 'cursive' }}>
        Step 1: Recipient Details
      </h2>

      <div className="mb-6">
        <label className="block text-lg mb-3 text-gray-700" style={{ fontFamily: 'cursive' }}>
          Recipient Type*
        </label>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {[
            {
              type: 'CHILD' as const,
              image:
                'https://images.pexels.com/photos/1257110/pexels-photo-1257110.jpeg?auto=compress&cs=tinysrgb&w=300',
              label: 'Child',
            },
            {
              type: 'ADULT' as const,
              image:
                'https://images.pexels.com/photos/1024311/pexels-photo-1024311.jpeg?auto=compress&cs=tinysrgb&w=300',
              label: 'Adult',
            },
          ].map(({ type, image, label }) => (
            <button
              key={type}
              type="button"
              onClick={() => updateOrderData({ recipientType: type })}
              className={`border-2 rounded-xl p-4 sm:p-6 transition-all text-left ${
                orderData.recipientType === type ? 'border-[#1a4d3f] bg-[#1a4d3f]/5' : 'border-gray-300 hover:border-gray-400'
              }`}
            >
              <div className="w-full h-28 sm:h-32 bg-gray-100 rounded-lg mb-3 overflow-hidden">
                <img src={image} alt={label} className="w-full h-full object-cover" />
              </div>
              <p className="text-center font-medium" style={{ fontFamily: 'cursive' }}>
                {label}
              </p>
            </button>
          ))}
        </div>
      </div>

      <div className="mb-6">
        <label className="block text-lg mb-3 text-gray-700" style={{ fontFamily: 'cursive' }}>
          Image Type*
        </label>
        <div className="flex flex-col sm:flex-row gap-4">
          {[
            { type: 'ORIGINAL' as const, label: 'Original' },
            { type: 'ANIME' as const, label: 'Anime' },
          ].map(({ type, label }) => (
            <button
              key={type}
              type="button"
              onClick={() => updateOrderData({ imageType: type })}
              className={`flex-1 border-2 rounded-xl px-6 py-4 transition-all ${
                orderData.imageType === type ? 'border-[#1a4d3f] bg-[#1a4d3f]/5' : 'border-gray-300 hover:border-gray-400'
              }`}
            >
              <p className="text-center" style={{ fontFamily: 'cursive' }}>
                {label}
              </p>
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 mb-6">
        <div>
          <label className="block text-lg mb-3 text-gray-700" style={{ fontFamily: 'cursive' }}>
            Age Group*
          </label>
          <select
            value={orderData.ageGroup || ''}
            onChange={(event) => updateOrderData({ ageGroup: Number(event.target.value) })}
            className="w-full border-2 border-gray-300 rounded-xl px-4 py-3 focus:border-[#1a4d3f] focus:outline-none"
            style={{ fontFamily: 'cursive' }}
          >
            <option value="">Select</option>
            {Array.from({ length: 99 }, (_, index) => index + 1).map((age) => (
              <option key={age} value={age}>
                {age}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-lg mb-3 text-gray-700" style={{ fontFamily: 'cursive' }}>
            Recipient Name*
          </label>
          <input
            type="text"
            value={orderData.recipientName}
            onChange={(event) => updateOrderData({ recipientName: event.target.value })}
            className="w-full border-2 border-gray-300 rounded-xl px-4 py-3 focus:border-[#1a4d3f] focus:outline-none"
            style={{ fontFamily: 'cursive' }}
          />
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

export default Step1;
