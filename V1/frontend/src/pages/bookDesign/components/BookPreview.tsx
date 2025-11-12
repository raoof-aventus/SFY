import { OrderData } from '../types';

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

export function BookPreview({ orderData }: BookPreviewProps) {
  const coverColor = orderData.coverColor || '#e8dcc4';
  const displayTitle = orderData.customTitle || 'Title Here';

  return (
    <aside className="w-full rounded-3xl bg-white/70 p-6 shadow-lg shadow-[#1a4d3f]/10 backdrop-blur">
      <h2 className="text-lg font-semibold text-[#1a4d3f] mb-4" style={{ fontFamily: 'cursive' }}>
        Live Preview
      </h2>
      <div className="flex flex-col items-center gap-6">
        <div
          className="w-72 sm:w-80 h-96 rounded-2xl shadow-2xl flex flex-col items-center justify-center p-8 transition-all duration-300"
          style={{ backgroundColor: coverColor }}
        >
          <h3
            className="text-3xl text-white text-center mb-6 leading-snug drop-shadow-md"
            style={{ fontFamily: getFontFamily(orderData.font) }}
          >
            {displayTitle}
          </h3>
          <p className="text-white text-lg tracking-wide drop-shadow-sm" style={{ fontFamily: 'cursive' }}>
            Storiesforyou
          </p>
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
              {orderData.recipientType ? ` (${orderData.recipientType})` : ''}
            </span>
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
