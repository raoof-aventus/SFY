import { ImageType, OrderData, RecipientType } from '../types';
import adultAnim from '../../../assets/design-your-story/Adultanim.png';
import adultOriginal from '../../../assets/design-your-story/Adult.png';
import childAnim from '../../../assets/design-your-story/Childanim.png';
import childOriginal from '../../../assets/design-your-story/Child.png';

type BookPreviewProps = {
  orderData: OrderData;
  currentStep: number;
};

const bookFontFamilyMap: Record<string, string> = {
  Canyon: "'Buffalo', cursive",
  Moon: "'Luna', cursive",
  Rova: "'Rumba', cursive",
  Ember: "'Candal', cursive",
};

const getFontFamily = (font: string) => bookFontFamilyMap[font] ?? 'cursive';

const getPreviewImage = (recipientType: RecipientType, imageType: ImageType) => {
  if (recipientType === 'CHILD') {
    return imageType === 'ANIME' ? childAnim : childOriginal;
  }

  if (recipientType === 'ADULT') {
    return imageType === 'ANIME' ? adultAnim : adultOriginal;
  }

  return undefined;
};

export function BookPreview({ orderData, currentStep }: BookPreviewProps) {
  const displayRecipientPreview = currentStep === 1;
  const coverColor = orderData.coverColor || '#0d3b2e';
  const displayTitle = orderData.customTitle || 'Stories For Your';
  const displaySubtitle = orderData.customSubtitle || '2025';
  const recipientLabel =
    orderData.recipientType === 'CHILD'
      ? 'Child'
      : orderData.recipientType === 'ADULT'
      ? 'Adult'
      : '';
  const imageStyleLabel =
    orderData.imageType === 'ANIME' ? 'Anime' : orderData.imageType === 'ORIGINAL' ? 'Original' : '';
  // const bookSizeLabel =
  //   orderData.bookSize === '10x10' ? '10" x 10"' : orderData.bookSize === '8x8' ? '8" x 8"' : '';
  const previewImage =
    orderData.recipientType && orderData.imageType
      ? getPreviewImage(orderData.recipientType, orderData.imageType)
      : undefined;
  const previewWidthRem =
    orderData.bookSize === '10x10'
      ? 22
      : orderData.bookSize === '8x8'
      ? 20
      : 20;
  const previewHeightRem = (previewWidthRem * 9) / 16;

  return (
    <aside
      className="w-full rounded-1xl bg-white/50 p-2 shadow-lg shadow-[#1a4d3f]/5 backdrop-blur"
      style={{ height: '34rem' }}
    >
      <h2 className="text-lg font-semibold text-[#1a4d3f] mb-4" style={{ fontFamily: 'cursive' }}>
        Live Preview
      </h2>
      <div className="flex flex-col items-center gap-6">
        <div
          className="relative overflow-hidden rounded-1xl shadow-2xl border border-black/5 transition-all duration-300 "
          style={{ backgroundColor: coverColor, width: `${previewWidthRem}rem`, borderRadius: "2px 25px 25px 2px" }}
        >
          <div style={{ height: `${previewHeightRem}rem`, width: '65%', margin: '2px auto' }}>
            {displayRecipientPreview && previewImage ? (
              <img
                src={previewImage}
                alt={`${recipientLabel} ${imageStyleLabel} preview`}
                className="h-[116%] w-full object-cover"
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center text-[11px] text-white/80">
                Cover preview
              </div>
            )}
          </div>
          <div className="px-6 py-6 text-center text-white" style={{ fontFamily: 'cursive' }}>
            <p
              className="text-2xl italic font-semibold drop-shadow-md"
              style={{ fontFamily: getFontFamily(orderData.font) }}
            >
              {displayTitle}
            </p>
            <p className="text-sm mt-1 drop-shadow-sm">{displaySubtitle}</p>
            <p
              className="text-xs mt-3 opacity-90"
              style={{ fontFamily: "Sarabun, sans-serif !important", fontSize: "14px"  }}
            >
              Storiesforyou
            </p>
          </div>
        </div>
        <div className="text-center text-gray-600 text-sm max-w-md px-1">
          <p style={{ fontFamily: 'cursive' }}>
            Disclaimer: The image above is a conceptual preview. Your storybook will be fully customised according to
            the details you share once the order is confirmed.
          </p>
        </div>
        
      </div>
    </aside>
  );
}

export default BookPreview;
