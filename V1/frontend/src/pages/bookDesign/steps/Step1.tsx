import { ImageType, OrderData, RecipientType, UpdateOrderDataFn } from '../types';
import { useEffect, useState } from 'react';
import adultOriginal from '../../../assets/design-your-story/Adult.png';
import childOriginal from '../../../assets/design-your-story/Child.png';
import { DESIGN_FLOWS_FORCE_ADULT, DESIGN_FLOW_STORAGE_KEY } from '../../../constants/designFlow';

const recipientOptions: Array<{ type: RecipientType; label: string; image: string }> = [
  {
    type: 'CHILD',
    image: childOriginal,
    label: 'Child',
  },
  {
    type: 'ADULT',
    image: adultOriginal,
    label: 'Adult',
  },
];

const imageTypeOptions: Array<{ type: ImageType; label: string }> = [
  { type: 'ORIGINAL', label: 'Original' },
  { type: 'ANIME', label: 'Anime' },
];

const childAgeGroupOptions = [
  { value: 2, label: '2-5' },
  { value: 6, label: '6-9' },
  { value: 10, label: '10-12' },
];

const adultAgeGroupOptions = [{ value: 13, label: '13+ (Adult)' }];
const ADULT_AGE_GROUP_DEFAULT = adultAgeGroupOptions[0]?.value ?? 13;

type Step1Props = {
  orderData: OrderData;
  updateOrderData: UpdateOrderDataFn;
  onNext: () => void;
  onBack: () => void;
};

export function Step1({ orderData, updateOrderData, onNext, onBack }: Step1Props) {
  const canProceed =
    orderData.recipientType !== '' &&
    orderData.imageType !== '' &&
    orderData.ageGroup > 0 &&
    orderData.recipientName.trim().length > 0;

  const [lockedRecipientType, setLockedRecipientType] = useState<RecipientType | null>(null);
  const [hasAppliedRecipientLock, setHasAppliedRecipientLock] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') {
      return;
    }
    const flow = window.localStorage.getItem(DESIGN_FLOW_STORAGE_KEY);
    if (flow && DESIGN_FLOWS_FORCE_ADULT.includes(flow)) {
      setLockedRecipientType('ADULT');
      window.localStorage.removeItem(DESIGN_FLOW_STORAGE_KEY);
    }
  }, []);

  useEffect(() => {
    if (!lockedRecipientType || hasAppliedRecipientLock) {
      return;
    }
    updateOrderData((previous) => ({
      recipientType: lockedRecipientType,
      ageGroup:
        lockedRecipientType === 'ADULT'
          ? previous.ageGroup || ADULT_AGE_GROUP_DEFAULT
          : previous.ageGroup,
      imageType: previous.imageType || 'ORIGINAL',
    }));
    setHasAppliedRecipientLock(true);
  }, [lockedRecipientType, hasAppliedRecipientLock, updateOrderData]);

  const ageGroupOptions =
    orderData.recipientType === 'CHILD'
      ? childAgeGroupOptions
      : orderData.recipientType === 'ADULT'
      ? adultAgeGroupOptions
      : [];

  return (
    <section className="bg-white rounded-1xl shadow-xl p-6 sm:p-8 max-w-3xl w-full">
      <h2 className="text-3xl sm:text-4xl mb-8" style={{
  fontFamily: "'Caveat', cursive",
  fontWeight: 700,
  fontSize: "26px",
}}>
        Step 1: Recipient Details
      </h2>

      <div className="mb-6">
        <label className="block text-lg mb-3 text-gray-700" style={{
  fontFamily: "'Caveat', cursive",
  fontWeight: 700,
  marginBottom: "0.5rem",
  marginTop: "10px",
  fontSize: "22px",
}}>

          Recipient Type*
        </label>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4"style={{ width: "20rem" }}>
          {recipientOptions.map(({ type, image, label }) => {
            const isTypeLocked = Boolean(lockedRecipientType && lockedRecipientType !== type);
            return (
              <button
                key={type}
                type="button"
                onClick={() =>
                  updateOrderData((previous) => ({
                    recipientType: type,
                    ageGroup: previous.recipientType === type ? previous.ageGroup : 0,
                    imageType: previous.imageType || 'ORIGINAL',
                  }))
                }
                disabled={isTypeLocked}
                className={`border-2 rounded-1xl p-1 sm:p-6 transition-all text-left ${
                  orderData.recipientType === type ? 'border-[#1a4d3f] bg-[#1a4d3f]/5' : 'border-gray-300 hover:border-gray-400'
                } ${isTypeLocked ? 'cursor-not-allowed opacity-60' : ''}`}style={{  padding: "0.5rem"}}
              >
                <div className="w-full h-28 sm:h-32 bg-gray-100 rounded-lg mb-3 overflow-hidden">
                  <img src={image} alt={label} className="w-full h-full object-cover" />
                </div>
                <p className="text-center font-bold" style={{ fontFamily: "'Caveat', cursive" }}>
                  {label}
                </p>
              </button>
            );
          })}
        </div>
      </div>

      <div className="mb-6">
        <label className="block text-lg mb-3 text-gray-700" style={{
  fontFamily: "'Caveat', cursive",
  fontWeight: 700,
  marginBottom: "0.5rem",
  marginTop: "10px",
  fontSize: "22px",
}}>
          Image Type*
        </label>
        <div className="flex flex-col sm:flex-row gap-4"style={{ width: "20rem" }}>
          {imageTypeOptions.map(({ type, label }) => (
            <button
              key={type}
              type="button"
              onClick={() => updateOrderData({ imageType: type })}
              className={`flex-1 border-2 rounded-1xl px-6 py-4 transition-all ${
                orderData.imageType === type ? 'border-[#1a4d3f] bg-[#1a4d3f]/5' : 'border-gray-300 hover:border-gray-400'
              }`}
            >
              <p className="text-center font-bold" style={{ fontFamily: "'Caveat', cursive " }}>
                {label}
              </p>
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-6"style={{ width: "44rem" }}>
        <div>
          <label className="block text-lg mb-3 text-gray-700" style={{
  fontFamily: "'Caveat', cursive",
  fontWeight: 700,
  marginBottom: "0.5rem",
  marginTop: "10px",
  fontSize: "22px",
}}>
            Age Group*
          </label>
          <select
            value={orderData.ageGroup || ''}
            onChange={(event) => updateOrderData({ ageGroup: Number(event.target.value) })}
            disabled={!orderData.recipientType}
            className="w-full border-2 border-gray-300 rounded-xl px-0 py-2 focus:border-[#1a4d3f] focus:outline-none disabled:cursor-not-allowed disabled:bg-gray-100"
            style={{
  fontFamily: "'Caveat', cursive",
  fontWeight: 700,
  marginBottom: "0.5rem",
  marginTop: "10px",
  fontSize: "22px",
}}>
            <option value="" disabled>
              {orderData.recipientType ? 'Select' : 'Choose recipient type first'}
            </option>
            {ageGroupOptions.map(({ value, label }) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-lg mb-3 text-gray-700" style={{
  fontFamily: "'Caveat', cursive",
  fontWeight: 700,
  marginBottom: "0.5rem",
  marginTop: "10px",
  fontSize: "22px",
}}>
            Recipient Name*
          </label>
          <input
            type="text"
            value={orderData.recipientName}
            onChange={(event) => updateOrderData({ recipientName: event.target.value })}
            className="w-full border-2 border-gray-300 rounded-xl px-4 py-2 focus:border-[#1a4d3f] focus:outline-none"
            style={{
  fontFamily: "'Caveat', cursive",
  fontWeight: 700,
  marginBottom: "0.5rem",
  marginTop: "10px",
  fontSize: "22px",
}}/>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row justify-between gap-4 mt-8">
        <button
          type="button"
          onClick={onBack}
          className="px-6 sm:px-8 py-3 bg-gray-400 text-white font-semibold rounded-full hover:bg-gray-500 transition-colors"
          style={{ fontFamily: "'Caveat', cursive" }}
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
