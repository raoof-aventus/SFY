import { OrderData, UpdateOrderDataFn } from '../types';

type Step4Props = {
  orderData: OrderData;
  updateOrderData: UpdateOrderDataFn;
  onNext: () => void;
  onBack: () => void;
};

const fonts = ['Canyon', 'Moon',  'Ember'] as const;
type FontLabel = (typeof fonts)[number];

const fontFamilyMap: Record<FontLabel, string> = {
  Canyon: "'Buffalo', cursive",
  Moon: "'Luna', cursive",
  // Rova: "'Rumba', cursive",
  Ember: "'Candal', cursive",
};

const MIN_DESCRIPTION = 500;
const MAX_DESCRIPTION = 5000;
const TITLE_CHAR_LIMIT = 30;
const SUBTITLE_CHAR_LIMIT = 22;

export function Step4({ orderData, updateOrderData, onNext, onBack }: Step4Props) {
  const trimmedDescription = orderData.storyDescription.trim();
  // const charCount = orderData.storyDescription.length;
  const isDescriptionAtLeastMin = trimmedDescription.length >= MIN_DESCRIPTION;
  const canProceed = Boolean(orderData.font) && isDescriptionAtLeastMin;
  const titleCharCount = orderData.customTitle.length;
  const subtitleCharCount = orderData.customSubtitle.length;
  

  return (
    <section className="bg-white rounded-1xl shadow-xl p-6 sm:p-8 max-w-3xl w-full">
      <h2 className=" mb-2 akuStep1Title" style={{fontSize:"26px"}}
      >
        Step 4: Customisation
      </h2>

      <div className="mb-3">
        <label className="block mb-3 akuStep1subTitle text-gray-700" style={{fontSize:"22px"}}>
          Select a font*
        </label>
        <div className="flex flex-col sm:flex-row gap-3"style={{ display:'flex',flexWrap: 'wrap',flexDirection: 'row' }}>
            {fonts.map((font) => (
              <button
                key={font}
                type="button"
                onClick={() => updateOrderData({ font })}
                className={`flex-1 border-2 mobileBtn rounded-xl px-3 py-2 transition-all ${
                  orderData.font === font ? 'border-[#1a4d3f] bg-black text-white' : 'border-gray-300 bg-black text-white hover:border-gray-400'
                }`}
                style={{ fontFamily: fontFamilyMap[font] }}
              >
                {font}
              </button>
            ))}
        </div>
      </div>

      <div className="mb-3">
        <label className="block akuStep1subTitle mb-3 text-gray-700" style={{fontSize:"22px"}}
         >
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
          className="w-full border-2 border-gray-300 rounded-2xl px-4 py-3 focus:border-[#1a4d3f] focus:outline-none min-h-32" style={{fontFamily: "'Caveat', cursive", fontSize: "24px", textTransform: "capitalize" }}
          placeholder="Tell us about your story..."
          minLength={MIN_DESCRIPTION}
          maxLength={MAX_DESCRIPTION}
          required
        />
        <p className="text-sm text-black-600 mt-1" style={{fontFamily: 'caveat, cursive', fontWeight: '700', }}>
        
        </p>
        <p
          className={`text-sm mt-1 ${
            !isDescriptionAtLeastMin ? 'text-red-600' : 'text-gray-600'
          }`}style={{fontFamily: "'Caveat', cursive", fontSize: "16px", }}
        >
          Minimum {MIN_DESCRIPTION} characters required
        </p>
      </div>

      <div className="mb-3 space-y-4"style={{fontFamily: 'caveat, cursive', fontWeight: '700'}}>
        
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2"style={{ fontFamily: 'caveat, cursive', fontWeight: '700' }}>
          <div>
            <h3 className="akuStep1subTitle text-gray-500 mb-1" style={{fontSize:"22px"}}
            >
              Title
            </h3>
            <input
              type="text"
              value={orderData.customTitle}
              onChange={(event) =>
                updateOrderData({
                  customTitle: event.target.value.slice(0, TITLE_CHAR_LIMIT),
                })
              }
              className="w-full border-2 border-gray-300 rounded-1xl px-4 py-3 focus:border-[#1a4d3f] focus:outline-none"
              maxLength={TITLE_CHAR_LIMIT}
            />
            <p className="text-xs text-gray-500 mt-1">{titleCharCount} / {TITLE_CHAR_LIMIT}</p>
          </div>
          <div>
            <h3 className="akuStep1subTitle text-gray-500 mb-1" style={{fontSize:"22px"}}
            >
              Subtitle (optional)
            </h3>
            <input
              type="text"
              value={orderData.customSubtitle}
              onChange={(event) =>
                updateOrderData({
                  customSubtitle: event.target.value.slice(0, SUBTITLE_CHAR_LIMIT),
                })
              }
              className="w-full border-2 border-gray-300 rounded-1xl px-4 py-3 focus:border-[#1a4d3f] focus:outline-none"
              maxLength={SUBTITLE_CHAR_LIMIT}
            />
            <p className="text-xs text-gray-500 mt-1">{subtitleCharCount} / {SUBTITLE_CHAR_LIMIT}</p>
          </div>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row justify-between gap-4 mt-3">
        <button
          type="button"
          onClick={onBack}
          className="px-6 sm:px-8 py-3 bg-gray-400 text-white rounded-full hover:bg-gray-500 transition-colors" style={{fontFamily: "'Caveat', cursive", fontSize: "16px"}}
       
        >
          Back
        </button>
        <button
          type="button"
          onClick={onNext}
          disabled={!canProceed}
        className="px-6 sm:px-8 py-3 bg-[#1a4d3f] text-white rounded-full hover:bg-[#2a5d4f] transition-colors disabled:opacity-50 disabled:cursor-not-allowed"style={{fontFamily: "'Caveat', cursive", fontSize: "16px"}}
        
        >
          Next Step
        </button>
      </div>
    </section>
  );
}

export default Step4;
