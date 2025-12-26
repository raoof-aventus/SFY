import { useEffect, useMemo, useState, type SVGProps } from 'react';
import { ArrowLeft, BadgePercent, Edit3, Minus, Plus, ShoppingCart, Trash2 } from 'lucide-react';
import { BuilderState } from './layouts';
import { useDesignAlbum } from '../../context/DesignAlbumContext';
import { CartItem } from './types';
import { ALBUM_ADDITIONAL_PAGE_PRICE, calculateAlbumPrice } from './pricing';
import { getCoverPreviewTextColor, type FrontCoverPreviewContent } from './FrontCoverPreview';
import { validateCoupon } from '../../api/marketing';
import { loadUserSession } from '../../utils/userSession';

export type AppliedCoupon = {
  id: number | string;
  code: string;
};

type Step5AddToCartProps = {
  builderState: BuilderState;
  initialCart?: CartItem[] | null;
  initialDiscount?: number;
  onBackToPreview: () => void;
  onEditDesign: () => void;
  onProceedToCheckout: (cart: CartItem[], discount: number, appliedCoupon: AppliedCoupon | null) => void;
  logActivity?: (action: string, metadata?: Record<string, unknown>) => void;
};

type PaymentIcon = (props: SVGProps<SVGSVGElement>) => JSX.Element;

const formatCurrency = (value: number) =>
  new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(value);

const paymentLogos: { name: string; Icon: PaymentIcon }[] = [
  {
    name: 'AMEX',
    Icon: (props) => (
      <svg
        viewBox="0 0 72 40"
        role="presentation"
        aria-hidden="true"
        focusable="false"
        {...props}
      >
        <rect width="72" height="40" rx="10" fill="#0f4ba4" />
        <text
          x="36"
          y="24"
          textAnchor="middle"
          dominantBaseline="middle"
          fill="#ffffff"
          fontSize="16"
          fontWeight="700"
          fontFamily="Inter, system-ui, sans-serif"
        >
          AMEX
        </text>
      </svg>
    ),
  },
  {
    name: 'Discover',
    Icon: (props) => (
      <svg
        viewBox="0 0 80 40"
        role="presentation"
        aria-hidden="true"
        focusable="false"
        {...props}
      >
        <rect width="80" height="40" rx="10" fill="#fdf1e6" />
        <circle cx="32" cy="20" r="12" fill="#f15a24" />
        <circle cx="42" cy="20" r="12" fill="#fbb13c" opacity="0.9" />
        <text
          x="51"
          y="22"
          fill="#f15a24"
          fontSize="12"
          fontWeight="600"
          fontFamily="Inter, system-ui, sans-serif"
          letterSpacing="0.05em"
        >
          Discover
        </text>
      </svg>
    ),
  },
  {
    name: 'Maestro',
    Icon: (props) => (
      <svg
        viewBox="0 0 80 40"
        role="presentation"
        aria-hidden="true"
        focusable="false"
        {...props}
      >
        <rect width="80" height="40" rx="10" fill="#f7f7f5" />
        <circle cx="34" cy="20" r="12" fill="#e31b23" />
        <circle cx="46" cy="20" r="12" fill="#003087" />
        <path d="M37 20c2 0 4 0 6 0" stroke="#ffffff" strokeWidth="1.5" />
        <text
          x="58"
          y="24"
          fill="#1e1e1e"
          fontSize="12"
          fontWeight="600"
          fontFamily="Inter, system-ui, sans-serif"
        >
          Maestro
        </text>
      </svg>
    ),
  },
  {
    name: 'RuPay',
    Icon: (props) => (
      <svg
        viewBox="0 0 80 40"
        role="presentation"
        aria-hidden="true"
        focusable="false"
        {...props}
      >
        <rect width="80" height="40" rx="10" fill="#112550" />
        <rect x="10" y="10" width="26" height="20" rx="6" fill="#f5bf3f" />
        <path d="M18 14h10v12h-6l-4 6" stroke="#112550" strokeWidth="2" fill="none" />
        <text
          x="46"
          y="23"
          fill="#fff"
          fontSize="12"
          fontWeight="700"
          fontFamily="Inter, system-ui, sans-serif"
        >
          RuPay
        </text>
      </svg>
    ),
  },
  
  {
    name: 'VISA',
    Icon: (props) => (
      <svg
        viewBox="0 0 72 40"
        role="presentation"
        aria-hidden="true"
        focusable="false"
        {...props}
      >
        <rect width="72" height="40" rx="10" fill="#1a1f71" />
        <text
          x="36"
          y="24"
          textAnchor="middle"
          dominantBaseline="middle"
          fill="#f8b21c"
          fontSize="16"
          fontWeight="700"
          fontFamily="Inter, system-ui, sans-serif"
        >
          VISA
        </text>
      </svg>
    ),
  },
];
const FIRST_ORDER_PROMO_CODE = 'FIRSTUSER10';

export default function Step5AddToCart({
  builderState,
  initialCart,
  initialDiscount,
  onBackToPreview,
  onEditDesign,
  onProceedToCheckout,
  logActivity,
}: Step5AddToCartProps) {
  const { coverInfo } = useDesignAlbum();

  const defaultItem = useMemo<CartItem>(
    () => ({
      id: builderState.activePageId ?? 'album',
      title: coverInfo.albumTitle || 'Best | Timeless',
      subtitle: 'Photobook',
      color: coverInfo.coverColor,
      size: coverInfo.selectedPages || '20',
      format: 'Square',
      price: calculateAlbumPrice(builderState.pages.length),
      
      quantity: 1,
      image: coverInfo.coverPhoto,
      personalization: coverInfo.specialNotes ? 'Personalised' : 'Custom',
    }),
    [
      builderState.activePageId,
      builderState.pages.length,
      coverInfo.albumTitle,
      coverInfo.coverColor,
      coverInfo.coverPhoto,
      coverInfo.selectedPages,
      coverInfo.specialNotes,
    ]
  );

  const frontCoverPreview = useMemo<FrontCoverPreviewContent>(
    () => ({
      coverPhoto: coverInfo.coverPhoto,
      albumTitle: coverInfo.albumTitle || 'Stories For You',
      albumSubtitle: coverInfo.albumSubtitle || '2025 Edition',
      coverColor: coverInfo.coverColor,
      fontOption: coverInfo.selectedFont,
    }),
    [coverInfo.albumTitle, coverInfo.albumSubtitle, coverInfo.coverColor, coverInfo.coverPhoto, coverInfo.selectedFont]
  );
  const previewImage = frontCoverPreview.coverPhoto || '/placeholder.jpg';
  const frontCoverTextColor = useMemo(
    () => getCoverPreviewTextColor(frontCoverPreview.coverColor),
    [frontCoverPreview.coverColor]
  );
  const [cartItems, setCartItems] = useState<CartItem[]>(
    () => (initialCart?.length ? initialCart.map((item) => ({ ...item })) : [defaultItem])
  );

  const [discountCode, setDiscountCode] = useState('');
  const [discountMessage, setDiscountMessage] = useState<string | null>(null);
  const [discountValue, setDiscountValue] = useState(initialDiscount ?? 0);
  const [isApplyingDiscount, setIsApplyingDiscount] = useState(false);
  const [appliedCoupon, setAppliedCoupon] = useState<AppliedCoupon | null>(null);

  useEffect(() => {
    if (initialCart?.length) {
      setCartItems(initialCart.map((item) => ({ ...item })));
    } else {
      setCartItems([defaultItem]);
    }
  }, [initialCart, defaultItem]);

  useEffect(() => {
    setDiscountValue(initialDiscount ?? 0);
  }, [initialDiscount]);

  const subtotal = useMemo(() => cartItems.reduce((total, item) => total + item.price * item.quantity, 0), [cartItems]);
  const discount = discountValue;
  const shippingNote = 'Shipping & taxes calculated at checkout';
  const total = subtotal - discount;

  const handleQuantityChange = (itemId: string, delta: number) => {
    setCartItems((items) =>
      items.map((item) =>
        item.id === itemId
          ? {
              ...item,
              quantity: Math.max(1, item.quantity + delta),
            }
          : item
      )
    );
  };

  const handleRemove = (itemId: string) => {
    setCartItems((items) => {
      const filtered = items.filter((item) => item.id !== itemId);
      return filtered.length ? filtered : [defaultItem];
    });
  };

  const handleApplyDiscount = async () => {
    const code = discountCode.trim().toUpperCase();
    logActivity?.('discount_attempted', { code: code || null });
    if (!code) {
      logActivity?.('discount_failed', { reason: 'empty_code' });
      setDiscountMessage(`Enter promo code ${FIRST_ORDER_PROMO_CODE} to unlock 10% off your first album order.`);
      setDiscountValue(0);
      setAppliedCoupon(null);
      return;
    }

    const session = loadUserSession();
    if (!session?.id) {
      logActivity?.('discount_failed', { reason: 'missing_session', code });
      setDiscountMessage('Log in to apply promo codes.');
      setDiscountValue(0);
      setAppliedCoupon(null);
      return;
    }

    setIsApplyingDiscount(true);
    try {
      const coupon = await validateCoupon({ code, userId: Number(session.id) });
      const rawValue =
        coupon.discount_type === 'percentage'
          ? Math.round(subtotal * (coupon.discount_value / 100))
          : Number(coupon.discount_value || 0);
      if (rawValue <= 0) {
        logActivity?.('discount_failed', { reason: 'invalid_discount_value', code });
        setDiscountMessage('This promo cannot be applied to your current cart.');
        setDiscountValue(0);
        setAppliedCoupon(null);
        return;
      }

      const savings = Math.min(rawValue, subtotal);
      setDiscountValue(savings);
      setAppliedCoupon({ id: coupon.id, code: coupon.code });
      setDiscountMessage(`Promo code "${coupon.code}" applied: ${formatCurrency(savings)} savings on this order.`);
      logActivity?.('discount_applied', { code: coupon.code, savings });
    } catch (error) {
      setAppliedCoupon(null);
      setDiscountValue(0);
      const errorMessage = error instanceof Error ? error.message : '';
      if (errorMessage.toLowerCase().includes('already used')) {
        setDiscountMessage('Promo code already used for your account.');
        logActivity?.('discount_failed', { reason: 'already_used', code });
      } else {
        logActivity?.('discount_failed', { reason: 'coupon_service_error', code, error: errorMessage });
        setDiscountMessage(`Promo not valid. Use ${FIRST_ORDER_PROMO_CODE} for 10% off your first order.`);
      }
    } finally {
      setIsApplyingDiscount(false);
    }
  };

  const handleProceed = () => {
    logActivity?.('cart_checkout_initiated', {
      cartItems: cartItems.length,
      subtotal,
      discount: discountValue,
    });
    onProceedToCheckout(
      cartItems.map((item) => ({ ...item })),
      discountValue,
      appliedCoupon
    );
  };

  return (
    <main className="min-h-screen bg-[#f4efdc] py-10 px-4 sm:px-6">
      <div className="mx-auto max-w-6xl space-y-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-xs uppercase tracking-[0.3em] text-[#6b7f7a]">Step 5 of 6</p>
            <h1 className="mt-2 text-3xl font-serif text-[#133a27]">Review your cart</h1>
            <p className="text-sm text-[#6b7f7a]">Confirm quantities, personalize notes, and get ready for secure checkout.</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={onBackToPreview}
              className="inline-flex items-center gap-2 rounded-full border border-[#d7e3db] px-4 py-2 text-sm font-semibold text-[#133a27] transition hover:-translate-y-0.5 hover:border-[#133a27]"
            >
              <ArrowLeft className="w-4 h-4" />
              Back to preview
            </button>
            <button
              type="button"
              onClick={onEditDesign}
              className="inline-flex items-center gap-2 rounded-full border border-[#133a27] px-4 py-2 text-sm font-semibold text-white bg-[#133a27] transition hover:-translate-y-0.5"
            >
              <Edit3 className="w-4 h-4" />
              Edit design
            </button>
          </div>
        </div>

        <section className="grid gap-8 lg:grid-cols-[2fr_1fr]">
          <div className="space-y-6">
            <div className="rounded-3xl border border-[#d7e3db] bg-[#eef6f2] p-6 text-[#133a27]">
              <h2 className="text-lg font-semibold">Our products are made to order</h2>
              <p className="mt-2 text-sm text-[#4f6b61]">
                We print on demand which means we don&apos;t carry stock &mdash; less waste and designs that are one of a kind.
              </p>
              
            </div>

            <div className="space-y-6">
              {cartItems.map((item) => (
                <article key={item.id} className="rounded-3xl border border-[#e0eadf] bg-white p-4 sm:p-6 shadow-sm">
                  <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
                    <div className="flex-shrink-0">
                      <div className="step5-cover-thumbnail overflow-hidden rounded-1xl border border-[#e0eadf] bg-white shadow-sm">
                        <div
                          className="step5-cover-image-shell"
                          style={{ backgroundColor: frontCoverPreview.coverColor || '#0d3b2e' }}
                        >
                          <img src={previewImage} alt="Front cover preview" className="step5-cover-image" />
                        </div>
                        <div
                          className="step5-cover-text flex flex-col items-center justify-center px-2 text-center"
                          style={{
                            backgroundColor: frontCoverPreview.coverColor || '#0d3b2e',
                            fontFamily: frontCoverPreview.fontOption?.fontFamily || 'serif',
                            color: frontCoverTextColor,
                          }}
                        >
                          <p className="text-[10px] font-semibold uppercase tracking-[0.1em]" style={{ color: frontCoverTextColor }}>
                            {frontCoverPreview.albumTitle}
                          </p>
                          <p
                            className="text-[9px] font-semibold uppercase tracking-[0.1em] opacity-90"
                            style={{ color: frontCoverTextColor }}
                          >
                            {frontCoverPreview.albumSubtitle || 'Storiesforyou'}
                          </p>
                          <p
                            className="text-[7px] font-semibold uppercase tracking-[0.1em]"
                            style={{
                              fontFamily: 'Sarabun, sans-serif',
                              fontSize: '7px',
                              color: frontCoverTextColor,
                            }}
                          >
                            Storiesforyou
                          </p>
                        </div>
                      </div>
                    </div>
                    <div className="flex-1 space-y-3">
                      <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
                        <div>
                          <h3 className="text-lg font-semibold text-[#133a27]">{item.title}</h3>
                          <p className="text-sm text-[#6b7f7a]">{item.subtitle}</p>
                        </div>
                        <div className="text-right">
                          <div className="text-lg font-semibold text-[#133a27]">{formatCurrency(item.price)}</div>
                          {item.compareAtPrice && (
                            <div className="text-xs text-[#a5b6b0] line-through">{formatCurrency(item.compareAtPrice)}</div>
                          )}
                        </div>
                      </div>
                      {item.personalization && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-[#ffe867] px-3 py-1 text-xs font-semibold uppercase tracking-wide text-[#5b4500]">
                          ✨ {item.personalization}
                        </span>
                      )}
                      <dl className="grid gap-3 text-sm text-[#133a27] sm:grid-cols-2">
                        <div>
                          <dt className="text-xs uppercase text-[#6b7f7a]">Color</dt>
                          <dd className="mt-1 flex items-center gap-2 font-semibold">
                            <span className="inline-flex h-4 w-4 rounded-full border border-[#d7e3db]" style={{ backgroundColor: item.color }} />
                            {item.color}
                          </dd>
                        </div>
                        <div>
                          <dt className="text-xs uppercase text-[#6b7f7a]">Size</dt>
                          <dd className="mt-1 font-semibold">{item.size}</dd>
                        </div>
                        <div>
                          <dt className="text-xs uppercase text-[#6b7f7a]">Format</dt>
                          <dd className="mt-1 font-semibold">{item.format}</dd>
                        </div>
                        <div>
                          <dt className="text-xs uppercase text-[#6b7f7a]">Pages</dt>
                          <dd className="mt-1 font-semibold">{builderState.pages.length} pages</dd>
                        </div>
                      </dl>

                      <div className="flex flex-wrap items-center gap-4">
                        <div className="flex items-center rounded-full border border-[#d7e3db]">
                          <button
                            type="button"
                            onClick={() => handleQuantityChange(item.id, -1)}
                            className="p-2 text-[#133a27] disabled:opacity-40"
                            disabled={item.quantity <= 1}
                          >
                            <Minus className="w-4 h-4" />
                          </button>
                          <span className="min-w-[3rem] text-center text-sm font-semibold text-[#133a27]">Qty: {item.quantity}</span>
                          <button type="button" onClick={() => handleQuantityChange(item.id, 1)} className="p-2 text-[#133a27]">
                            <Plus className="w-4 h-4" />
                          </button>
                        </div>
                        <button type="button" onClick={onEditDesign} className="text-sm font-semibold text-[#133a27] underline decoration-dashed">
                          Edit
                        </button>
                        <button type="button" onClick={() => handleRemove(item.id)} className="text-sm font-semibold text-[#a94442] inline-flex items-center gap-1">
                          <Trash2 className="w-4 h-4" />
                          Remove
                        </button>
                      </div>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </div>

          <aside className="space-y-4">
            <div className="rounded-3xl border border-[#e0eadf] bg-white p-6 shadow flex flex-col gap-4">
              <div>
                <h3 className="text-lg font-semibold text-[#133a27]">Order summary</h3>
                <p className="text-xs text-[#6b7f7a]">{cartItems.length} item{cartItems.length === 1 ? '' : 's'}</p>
              </div>

              <div className="rounded-2xl border border-dashed border-[#d7e3db] bg-[#f8f5ed] p-3 space-y-2">
                <label className="text-xs font-semibold uppercase text-[#6b7f7a]">
                  Discount code (FIRSTUSER10 = 10% off first order)
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={discountCode}
                    onChange={(event) => {
                      setDiscountCode(event.target.value);
                      setDiscountValue(0);
                      setDiscountMessage(null);
                      setAppliedCoupon(null);
                    }}
                    className="flex-1 rounded-full border border-[#d7e3db] px-4 py-2 text-sm outline-none focus:border-[#133a27]"
                    placeholder="FIRSTUSER10"
                  />
                  <button
                    type="button"
                    onClick={handleApplyDiscount}
                    disabled={isApplyingDiscount}
                    className={`rounded-full px-4 py-2 text-sm font-semibold text-white ${
                      isApplyingDiscount ? 'cursor-not-allowed bg-[#0f1f11]/70' : 'bg-[#133a27] hover:bg-[#0f1f11]'
                    }`}
                  >
                    {isApplyingDiscount ? 'Applying...' : 'Apply'}
                  </button>
                </div>
                {discountMessage && <p className="text-xs text-[#133a27]">{discountMessage}</p>}
              </div>

              <dl className="space-y-3 text-sm text-[#133a27]">
                <div className="flex items-center justify-between">
                  <dt>Subtotal</dt>
                  <dd className="font-semibold">{formatCurrency(subtotal)}</dd>
                </div>
                <div className="flex items-center justify-between text-[#6b7f7a]">
                  <dt>Shipping</dt>
                  <dd className="text-right text-xs">{shippingNote}</dd>
                </div>
                {discount > 0 && (
                  <div className="flex items-center justify-between text-[#133a27]">
                    <dt className="inline-flex items-center gap-1">
                      <BadgePercent className="w-4 h-4" />
                      Discount
                    </dt>
                    <dd>-{formatCurrency(discount)}</dd>
                  </div>
                )}
                <div className="border-t border-dashed border-[#e0eadf] pt-3 flex items-center justify-between text-base font-semibold">
                  <dt>Total</dt>
                  <dd>{formatCurrency(total)}</dd>
                </div>
              </dl>

              <button
                type="button"
                onClick={handleProceed}
                className="mt-2 inline-flex items-center justify-center gap-2 rounded-full bg-[#0f3b2c] px-6 py-3 text-sm font-semibold text-white shadow transition hover:-translate-y-0.5"
              >
                <ShoppingCart className="w-4 h-4" />
                Proceed to checkout
              </button>
              <div className="rounded-3xl border border-[#e0eadf] bg-white p-6 text-center shadow space-y-3">
               <p className="text-xs uppercase tracking-[0.3em] text-[#6b7f7a]">We accept</p>
              <div className="flex flex-wrap justify-center gap-3">
                {paymentLogos.map(({ name, Icon }) => (
                  <span
                    key={name}
                    className="flex items-center gap-1 rounded-2xl border border-[#d7e3db] bg-[#f8f5ed] px-3 py-2"
                  >
                    <Icon className="h-7 w-auto" />
                    <span className="sr-only">{name}</span>
                  </span>
                ))}
              </div>
            </div>

            
             
            </div>
          </aside>
        </section>
      </div>
      <style>{`
        .step5-cover-thumbnail {
          width: 250px;
          height: 250px;
        }
        .step5-cover-image-shell {
          position: relative;
          display: flex;
          justify-content: center;
          align-items: center;
          padding: 10px;
          width: 100%;
          Height: 82%;
        }
        .step5-cover-image {
          width: 100%;
          height: auto;
          max-width: 95%;
          object-fit: cover;
        }
      `}</style>
    </main>
  );
}
