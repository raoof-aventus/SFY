import { OrderData, UpdateOrderDataFn } from '../types';

type Step4Props = {
  orderData: OrderData;
  updateOrderData: UpdateOrderDataFn;
  onNext: () => void;
  onBack: () => void;
};

const fonts = ['Canyon', 'Moon', 'Rova', 'Ember'] as const;
type FontLabel = (typeof fonts)[number];

const fontFamilyMap: Record<FontLabel, string> = {
  Canyon: "'Buffalo', cursive",
  Moon: "'Luna', cursive",
  Rova: "'Rumba', cursive",
  Ember: "'Candal', cursive",
};

const MIN_DESCRIPTION = 500;
const MAX_DESCRIPTION = 501;

export function Step4({ orderData, updateOrderData, onNext, onBack }: Step4Props) {
  const trimmedDescription = orderData.storyDescription.trim();
  const charCount = orderData.storyDescription.length;
  const isDescriptionAtLeastMin = trimmedDescription.length >= MIN_DESCRIPTION;
  const canProceed = Boolean(orderData.font) && isDescriptionAtLeastMin;
  

  return (
    <section className="bg-white rounded-1xl shadow-xl p-6 sm:p-8 max-w-3xl w-full">
      <h2 className="text-3xl sm:text-4xl mb-8" style={{ fontFamily: 'caveat, cursive', fontWeight: '700' }}>
        Step 4: Customisation
      </h2>

      <div className="mb-6">
        <label className="block text-lg mb-3 text-gray-700" style={{ fontFamily: 'caveat, cursive', fontWeight: '700' }} >
          Select a font*
        </label>
        <div className="flex flex-col sm:flex-row gap-3"style={{ display:'flex',flexWrap: 'wrap',flexDirection: 'row' }}>
            {fonts.map((font) => (
              <button
                key={font}
                type="button"
                onClick={() => updateOrderData({ font })}
                className={`flex-1 border-2 rounded-xl px-6 py-4 transition-all ${
                  orderData.font === font ? 'border-[#1a4d3f] bg-black text-white' : 'border-gray-300 bg-black text-white hover:border-gray-400'
                }`}
                style={{ fontFamily: fontFamilyMap[font] }}
              >
                {font}
              </button>
            ))}
        </div>
      </div>

      <div className="mb-6">
        <label className="block text-lg mb-3 text-gray-700" style={{ fontFamily: 'caveat, cursive', fontWeight: '700' }} >
          Describe Your Story*
        </label>
        <textarea
          value={orderData.storyDescription}
          onChange={(event) => {
            const { value } = event.target;
            if (value.length <= MAX_DESCRIPTION) {
              updateOrderData({ storyDescription: value });
            }
          }}
          className="w-full border-2 border-gray-300 rounded-xl px-4 py-3 focus:border-[#1a4d3f] focus:outline-none min-h-32"
          placeholder="Tell us about your story..."
          minLength={MIN_DESCRIPTION}
          maxLength={MAX_DESCRIPTION}
          required
        />
        <p className="text-sm text-gray-600 mt-1" style={{fontFamily: 'caveat, cursive', fontWeight: '700'}}>
          {charCount} / {MAX_DESCRIPTION}
        </p>
        <p
          className={`text-sm mt-1 ${
            !isDescriptionAtLeastMin ? 'text-red-600' : 'text-gray-600'
          }`}
        >
          Minimum {MIN_DESCRIPTION} characters required
        </p>
      </div>

      <div className="mb-6 space-y-4"style={{fontFamily: 'caveat, cursive', fontWeight: '700'}}>
        
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2"style={{ fontFamily: 'caveat, cursive', fontWeight: '700' }}>
          <div>
            <h3 className="text-sm text-gray-500 mb-1" style={{fontFamily: 'caveat, cursive', fontWeight: '700'}} >
              Title
            </h3>
            <input
              type="text"
              value={orderData.customTitle}
              onChange={(event) => updateOrderData({ customTitle: event.target.value })}
              className="w-full border-2 border-gray-300 rounded-xl px-4 py-3 focus:border-[#1a4d3f] focus:outline-none"
             
            />
          </div>
          <div>
            <h3 className="text-sm text-gray-500 mb-1" style={{fontFamily: 'caveat, cursive', fontWeight: '700'}}>
              Subtitle (optional)
            </h3>
            <input
              type="text"
              value={orderData.customSubtitle}
              onChange={(event) => updateOrderData({ customSubtitle: event.target.value })}
              className="w-full border-2 border-gray-300 rounded-xl px-4 py-3 focus:border-[#1a4d3f] focus:outline-none"
              
            />
          </div>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row justify-between gap-4 mt-8">
        <button
          type="button"
          onClick={onBack}
          className="px-6 sm:px-8 py-3 bg-gray-400 text-white rounded-full hover:bg-gray-500 transition-colors"
       
        >
          Back
        </button>
        <button
          type="button"
          onClick={onNext}
          disabled={!canProceed}
          className="px-6 sm:px-8 py-3 bg-[#1a4d3f] text-white rounded-full hover:bg-[#2a5d4f] transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
        
        >
          Next Step
        </button>
      </div>
    </section>
  );
}

export default Step4;
