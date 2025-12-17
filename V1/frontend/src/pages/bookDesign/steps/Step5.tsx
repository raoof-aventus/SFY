import { useState } from 'react';
import { OrderData } from '../types';

type Step5Props = {
  orderData: OrderData;
  onNext: () => void;
  onBack: () => void;
};

const capitalizeWord = (input: string) => {
  if (!input) {
    return input;
  }
  const lowered = input.toLowerCase();
  return `${lowered.charAt(0).toUpperCase()}${lowered.slice(1)}`;
};

const shouldCapitalize = (label: string, value: string) => {
  if (label === 'Recipient Type' || label === 'Image Type') {
    return capitalizeWord(value);
  }
  return value;
};

export function Step5({ orderData, onNext, onBack }: Step5Props) {
  const [confirmed, setConfirmed] = useState(false);

  return (
    <section className="bg-white reviewiSection rounded-1xl shadow-xl p-6 sm:p-8 max-w-3xl w-full">
      <h2 className="mb-3 akuStep1Title" style={{fontSize:"26px" ,}}
      >
        Step 5: Review &amp; Confirm
      </h2>

      <div
  className="bg-gray-50 rounded-xl p-6 mb-6 space-y-3 reviewiContentSection max-h-96 overflow-y-auto"
  style={{
    fontSize: "18px",
    fontFamily: "'Caveat', cursive",
  }}
>
        {[
          { label: 'Recipient Type', value: orderData.recipientType || '—' },
          { label: 'Image Type', value: orderData.imageType || '—' },
          { label: 'Age Group', value: orderData.ageGroup ? orderData.ageGroup.toString() : '—' },
          { label: 'Name', value: orderData.recipientName || '—' },
          {
            label: 'Notebook Size',
            value: orderData.bookSize ? (orderData.bookSize === '8x8' ? '8" x 8"' : '10" x 10"') : '—',
          },
          { label: 'Pages', value: orderData.pages ?? '—' },
          { label: 'Colour', value: orderData.coverColor || '—' },
          { label: 'Font', value: orderData.font || '—' },
        ].map(({ label, value }) => {
          const stringValue = String(value);
          const displayValue = shouldCapitalize(label, stringValue);
          return (
            <div key={label} className='reviewContentList'>
              <span className="font-semibold" style={{ fontFamily: 'caveat,cursive', textTransform: 'capitalize', fontSize: '20px', color:'#000' }}>
                {label}:{' '}
              </span>
              <span style={{ fontFamily: 'caveat, cursive', fontSize: '20px', color:'#757F95' }}>{displayValue}</span>
            </div>
          );
        })}
        <div className='reviewContentList'>
          <span className="font-semibold" style={{ fontFamily: 'caveat, cursive', fontSize: '20px', color:'#000' }}>
            Special Note:
          </span>
          <p className="mt-1 text-gray-700 break-words whitespace-normal reviewContentList" style={{ fontFamily: 'caveat, cursive', fontSize: '20px', color: '#757F95' }}>
            {orderData.storyDescription || '—'}
          </p>
        </div>
        {(orderData.customTitle || orderData.customSubtitle) && (
          <div>
            <span className="font-semibold" style={{ fontFamily: 'caveat, cursive', fontSize: '20px', color:'#000' }}>
              Custom Title/Subtitle:{' '}
            </span>
            <div style={{ fontFamily: 'caveat, cursive', fontSize: '20px',  }}>
              {orderData.customTitle && <p className="mb-1"style={{ fontFamily: 'caveat, cursive', fontSize: '20px',  color:'#757F95'}}>{orderData.customTitle}</p>}
              {orderData.customSubtitle && <p className="text-sm text-gray-600"style={{ fontFamily: 'caveat, cursive', fontSize: '20px', color:'#757F95' }}>{orderData.customSubtitle}</p>}
            </div>
          </div>
        )}
      </div>

      <div className="mb-6">
        <label className="flex items-center gap-3 cursor-pointer">
          <input
            type="checkbox"
            checked={confirmed}
            onChange={(event) => setConfirmed(event.target.checked)}
            className="w-5 h-5 accent-[#1a4d3f]"
          />
          <span style={{ fontFamily: 'caveat,cursive', fontSize: '20px', color:'#000'}}>I confirm the above details are correct</span>
        </label>
      </div>

      <div className="flex flex-col sm:flex-row justify-between gap-4 mt-8">
        <button
          type="button"
          onClick={onBack}
          className="px-6 sm:px-8 py-3 bg-gray-400 text-white rounded-full hover:bg-gray-500 transition-colors"
          style={{ fontFamily: 'caveat, cursive', fontSize: '16px' }}
        >
          Back
        </button>
        <button
          type="button"
          onClick={onNext}
          disabled={!confirmed}
          className="px-6 sm:px-8 py-3 bg-[#1a4d3f] text-white rounded-full hover:bg-[#2a5d4f] transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          style={{ fontFamily: 'Caveat, cursive', fontSize: '16px' }}
        >
          Proceed
        </button>
      </div>
    </section>
  );
}

export default Step5;
