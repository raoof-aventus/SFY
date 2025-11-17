import { ImageType, OrderData, RecipientType } from '../types';
import adultAnim from '../../../assets/design-your-story/Adultanim.png';
import adultOriginal from '../../../assets/design-your-story/Adult.png';
import childAnim from '../../../assets/design-your-story/Childanim.png';
import childOriginal from '../../../assets/design-your-story/Child.png';

type BookPreviewProps = {
  orderData: OrderData;
};

const getFontFamily = (font: string) => {
  switch (font) {
    case 'Regant':
      return 'serif';
    case 'MOON':
      return 'fantasy';
    case 'BREEZE':
      return 'sans-serif';
    case 'Cursive':
    default:
      return 'cursive';
  }
};

const getPreviewImage = (recipientType: RecipientType, imageType: ImageType) => {
  if (recipientType === 'CHILD') {
    return imageType === 'ANIME' ? childAnim : childOriginal;
  }

  if (recipientType === 'ADULT') {
    return imageType === 'ANIME' ? adultAnim : adultOriginal;
  }

  return undefined;
};

export function BookPreview({ orderData }: BookPreviewProps) {
  const coverColor = orderData.coverColor || '#e8dcc4';
  const displayTitle = orderData.customTitle || 'Title Here';
  const displaySubtitle = orderData.customSubtitle || '';
  const recipientLabel =
    orderData.recipientType === 'CHILD'
      ? 'Child'
      : orderData.recipientType === 'ADULT'
      ? 'Adult'
      : '';
  const imageStyleLabel =
    orderData.imageType === 'ANIME' ? 'Anime' : orderData.imageType === 'ORIGINAL' ? 'Original' : '';
  const bookSizeLabel =
    orderData.bookSize === '10x10' ? '10" x 10"' : orderData.bookSize === '8x8' ? '8" x 8"' : '';
  const previewImage =
    orderData.recipientType && orderData.imageType
      ? getPreviewImage(orderData.recipientType, orderData.imageType)
      : undefined;
  const previewSizeStyles =
    orderData.bookSize === '10x10'
      ? { width: '20rem', height: '26rem' }
      : orderData.bookSize === '8x8'
      ? { width: '18rem', height: '22rem' }
      : { width: '18rem', height: '22rem' };

  return (
    <aside className="w-full rounded-3xl bg-white/70 p-6 shadow-lg shadow-[#1a4d3f]/10 backdrop-blur">
      <h2 className="text-lg font-semibold text-[#1a4d3f] mb-4" style={{ fontFamily: 'cursive' }}>
        Live Preview
      </h2>
      <div className="flex flex-col items-center gap-6">
        <div
          className="relative overflow-hidden rounded-2xl shadow-2xl transition-all duration-300"
          style={{ backgroundColor: coverColor, ...previewSizeStyles }}
        >
          {previewImage && (
            <>
              <img
                src={previewImage}
                alt={`${recipientLabel} ${imageStyleLabel} preview`}
                className="absolute inset-0 h-full w-full object-cover opacity-80"
              />
              <div className="absolute inset-0 bg-gradient-to-b from-transparent via-black/20 to-black/70" />
            </>
          )}
          <div className="relative z-10 flex h-full flex-col items-center justify-center gap-3 p-8">
            <h3
              className="text-3xl text-white text-center mb-6 leading-snug drop-shadow-md"
              style={{ fontFamily: getFontFamily(orderData.font) }}
            >
              {displayTitle}
            </h3>
            <p className="text-white text-lg tracking-wide drop-shadow-sm" style={{ fontFamily: 'cursive' }}>
              {displaySubtitle || 'Storiesforyou'}
            </p>
            {/* {imageStyleLabel && (
              <span className="text-xs uppercase tracking-wide text-white/80">{imageStyleLabel}</span>
            )} */}
            {/* {bookSizeLabel && (
              <span className="text-xs uppercase tracking-wide text-white/80">{bookSizeLabel}</span>
            )} */}
          </div>
        </div>
        <div className="text-center text-gray-600 text-sm max-w-md px-2">
          <p style={{ fontFamily: 'cursive' }}>
            Disclaimer: The image above is a conceptual preview. Your storybook will be fully customised according to
            the details you share once the order is confirmed.
          </p>
        </div>
        <div className="w-full rounded-2xl border border-[#d7e3db] bg-white p-4 text-sm text-[#1a4d3f] space-y-2">
          <p className="flex justify-between" style={{ fontFamily: 'cursive' }}>
            <span>Recipient:</span>
            <span className="font-semibold text-[#0f2a20]">
              {orderData.recipientName || '—'}
              {recipientLabel ? ` (${recipientLabel})` : ''}
            </span>
          </p>
          <p className="flex justify-between" style={{ fontFamily: 'cursive' }}>
            <span>Image Style:</span>
            <span className="font-semibold text-[#0f2a20]">{imageStyleLabel || '—'}</span>
          </p>
          <p className="flex justify-between" style={{ fontFamily: 'cursive' }}>
            <span>Subtitle:</span>
            <span className="font-semibold text-[#0f2a20]">{displaySubtitle || '—'}</span>
          </p>
          <p className="flex justify-between" style={{ fontFamily: 'cursive' }}>
            <span>Book Size:</span>
            <span className="font-semibold text-[#0f2a20]">
              {orderData.bookSize ? (orderData.bookSize === '8x8' ? '8" x 8"' : '10" x 10"') : '—'}
            </span>
          </p>
          <p className="flex justify-between" style={{ fontFamily: 'cursive' }}>
            <span>Pages:</span>
            <span className="font-semibold text-[#0f2a20]">{orderData.pages ?? '—'}</span>
          </p>
          <p className="flex justify-between" style={{ fontFamily: 'cursive' }}>
            <span>Font:</span>
            <span className="font-semibold text-[#0f2a20]">{orderData.font || '—'}</span>
          </p>
        </div>
      </div>
    </aside>
  );
}

export default BookPreview;
