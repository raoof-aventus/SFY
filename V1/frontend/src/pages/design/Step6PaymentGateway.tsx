import { ChangeEvent, FormEvent, useMemo, useState } from 'react';
import { ArrowLeft, CreditCard, Lock } from 'lucide-react';
import { BuilderState } from './layouts';
import { useDesignAlbum } from '../../context/DesignAlbumContext';
import { CartItem, CheckoutFormData } from './types';
import { calculateAlbumPrice } from './pricing';

type Step6PaymentGatewayProps = {
  builderState: BuilderState;
  cartItems: CartItem[];
  discountValue?: number;
  onBackToCart: () => void;
  onPlaceOrder: (form: CheckoutFormData) => void;
};

const formatCurrency = (value: number) =>
  new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(value);

export default function Step6PaymentGateway({ builderState, cartItems, discountValue = 0, onBackToCart, onPlaceOrder }: Step6PaymentGatewayProps) {
  const { coverInfo } = useDesignAlbum();

  const hydratedItems = useMemo<CartItem[]>(() => {
    if (cartItems.length) {
      return cartItems;
    }
    return [
      {
        id: builderState.activePageId ?? 'album',
        title: coverInfo.albumTitle || 'Best Dad | Timeless',
        subtitle: 'Medium Photobook',
        color: coverInfo.coverColor,
        size: coverInfo.selectedPages || '20 Pages',
        format: 'Square',
        price: calculateAlbumPrice(builderState.pages.length),
        quantity: 1,
        image: coverInfo.coverPhoto,
      },
    ];
  }, [
    cartItems,
    builderState.activePageId,
    coverInfo.albumTitle,
    coverInfo.coverColor,
    coverInfo.coverPhoto,
    coverInfo.selectedPages,
  ]);

  const [form, setForm] = useState<CheckoutFormData>({
    email: '',
    subscribeEmail: true,
    country: 'India',
    firstName: '',
    lastName: '',
    address: '',
    apartment: '',
    city: '',
    state: '',
    postalCode: '',
    phone: '',
    saveForNextTime: false,
    textUpdates: false,
    paymentMethod: 'card',
    cardNumber: '',
    cardExpiry: '',
    cardCvv: '',
    cardName: '',
    billingMatchesShipping: true,
    discountCode: '',
  });

  const [discountStatus, setDiscountStatus] = useState<string | null>(null);

  const subtotal = useMemo(() => hydratedItems.reduce((sum, item) => sum + item.price * item.quantity, 0), [hydratedItems]);
  const effectiveDiscount = Math.min(Math.max(0, discountValue), subtotal);
  const discountedSubtotal = subtotal - effectiveDiscount;
  const taxes = discountedSubtotal * 0.12;
  const total = discountedSubtotal + taxes;
  const hasCartDiscount = effectiveDiscount > 0;

  const handleFieldChange = (field: keyof CheckoutFormData) => (event: ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const value = event.target.type === 'checkbox' ? (event.target as HTMLInputElement).checked : event.target.value;
    setForm((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  const handleDiscountApply = () => {
    if (!form.discountCode?.trim()) {
      setDiscountStatus('Enter a code to apply savings');
      return;
    }
    setDiscountStatus(`Discount code "${form.discountCode.trim()}" applied`);
  };

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    onPlaceOrder(form);
  };

  return (
    <main className="min-h-screen bg-[#f5f1e8] py-10 px-4 sm:px-6">
      <div className="mx-auto max-w-6xl space-y-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-xs uppercase tracking-[0.3em] text-[#6b7f7a]">Step 6 of 6</p>
            <h1 className="mt-2 text-3xl font-serif text-[#1a4d3a]">Secure checkout</h1>
            <p className="text-sm text-[#6b7f7a]">Enter contact, delivery, and payment information to finalize your order.</p>
          </div>
          <button
            type="button"
            onClick={onBackToCart}
            className="inline-flex items-center gap-2 rounded-full border border-[#d7e3db] px-4 py-2 text-sm font-semibold text-[#1a4d3a] transition hover:-translate-y-0.5 hover:border-[#1a4d3a]"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to cart
          </button>
        </div>

        <form onSubmit={handleSubmit} className="grid gap-8 lg:grid-cols-[3fr_2fr]">
          <div className="space-y-6">
            <section className="rounded-3xl border border-[#e0eadf] bg-white p-6 shadow space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-lg font-semibold text-[#1a4d3a]">Contact</h2>
                  <p className="text-sm text-[#6b7f7a]">We&apos;ll send digital proofs &amp; shipping updates.</p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    window.location.href = '/login';
                  }}
                  className="text-sm font-semibold text-[#1a4d3a] underline decoration-dotted"
                >
                  Sign in/Login
                </button>
              </div>
              <label className="text-xs uppercase text-[#6b7f7a] font-semibold">Email</label>
              <input
                type="email"
                value={form.email}
                onChange={handleFieldChange('email')}
                required
                className="w-full rounded-2xl border border-[#d7e3db] px-4 py-3 text-sm outline-none focus:border-[#1a4d3a]"
                placeholder="you@example.com"
              />
              <label className="inline-flex items-center gap-2 text-sm text-[#1a4d3a]">
                <input type="checkbox" checked={form.subscribeEmail} onChange={handleFieldChange('subscribeEmail')} className="rounded border-[#d7e3db]" />
                Subscribe for upcoming offers
              </label>
            </section>

            <section className="rounded-3xl border border-[#e0eadf] bg-white p-6 shadow space-y-4">
              <h2 className="text-lg font-semibold text-[#1a4d3a]">Delivery</h2>
              <label className="text-xs uppercase text-[#6b7f7a] font-semibold">Country/Region</label>
              <select
                value={form.country}
                onChange={handleFieldChange('country')}
                className="w-full rounded-2xl border border-[#d7e3db] px-4 py-3 text-sm outline-none focus:border-[#1a4d3a]"
              >
                <option value="India">India</option>
                {/* <option value="United States">United States</option>
                <option value="United Kingdom">United Kingdom</option>
                <option value="Australia">Australia</option> */}
              </select>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="text-xs uppercase text-[#6b7f7a] font-semibold">First name</label>
                  <input
                    type="text"
                    value={form.firstName}
                    onChange={handleFieldChange('firstName')}
                    className="mt-1 w-full rounded-2xl border border-[#d7e3db] px-4 py-3 text-sm outline-none focus:border-[#1a4d3a]"
                    required
                  />
                </div>
                <div>
                  <label className="text-xs uppercase text-[#6b7f7a] font-semibold">Last name</label>
                  <input
                    type="text"
                    value={form.lastName}
                    onChange={handleFieldChange('lastName')}
                    className="mt-1 w-full rounded-2xl border border-[#d7e3db] px-4 py-3 text-sm outline-none focus:border-[#1a4d3a]"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="text-xs uppercase text-[#6b7f7a] font-semibold">Address</label>
                <input
                  type="text"
                  value={form.address}
                  onChange={handleFieldChange('address')}
                  className="mt-1 w-full rounded-2xl border border-[#d7e3db] px-4 py-3 text-sm outline-none focus:border-[#1a4d3a]"
                  required
                />
              </div>

              <div>
                <label className="text-xs uppercase text-[#6b7f7a] font-semibold">Apartment, suite, etc.</label>
                <input
                  type="text"
                  value={form.apartment}
                  onChange={handleFieldChange('apartment')}
                  className="mt-1 w-full rounded-2xl border border-[#d7e3db] px-4 py-3 text-sm outline-none focus:border-[#1a4d3a]"
                  placeholder="Optional"
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-3">
                <div>
                  <label className="text-xs uppercase text-[#6b7f7a] font-semibold">City</label>
                  <input
                    type="text"
                    value={form.city}
                    onChange={handleFieldChange('city')}
                    className="mt-1 w-full rounded-2xl border border-[#d7e3db] px-4 py-3 text-sm outline-none focus:border-[#1a4d3a]"
                    required
                  />
                </div>
                <div>
                  <label className="text-xs uppercase text-[#6b7f7a] font-semibold">State</label>
                  <input
                    type="text"
                    value={form.state}
                    onChange={handleFieldChange('state')}
                    className="mt-1 w-full rounded-2xl border border-[#d7e3db] px-4 py-3 text-sm outline-none focus:border-[#1a4d3a]"
                    required
                  />
                </div>
                <div>
                  <label className="text-xs uppercase text-[#6b7f7a] font-semibold">PIN code</label>
                  <input
                    type="text"
                    value={form.postalCode}
                    onChange={handleFieldChange('postalCode')}
                    className="mt-1 w-full rounded-2xl border border-[#d7e3db] px-4 py-3 text-sm outline-none focus:border-[#1a4d3a]"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="text-xs uppercase text-[#6b7f7a] font-semibold">Phone</label>
                <input
                  type="tel"
                  value={form.phone}
                  onChange={handleFieldChange('phone')}
                  className="mt-1 w-full rounded-2xl border border-[#d7e3db] px-4 py-3 text-sm outline-none focus:border-[#1a4d3a]"
                  required
                />
              </div>

              <label className="inline-flex items-center gap-2 text-sm text-[#1a4d3a]">
                <input type="checkbox" checked={form.saveForNextTime} onChange={handleFieldChange('saveForNextTime')} className="rounded border-[#d7e3db]" />
                Save this information for next time
              </label>
              <label className="inline-flex items-center gap-2 text-sm text-[#1a4d3a]">
                <input type="checkbox" checked={form.textUpdates} onChange={handleFieldChange('textUpdates')} className="rounded border-[#d7e3db]" />
                Text me with news and offers
              </label>
            </section>

            {/* <section className="rounded-3xl border border-[#e0eadf] bg-white p-6 shadow space-y-4">
              <h2 className="text-lg font-semibold text-[#1a4d3a]">Shipping method</h2>
              <div className="rounded-2xl border border-dashed border-[#d7e3db] bg-[#f8f5ed] p-4 text-sm text-[#6b7f7a]">
                Enter your shipping address to view available shipping methods.
              </div>
            </section> */}

            <section className="rounded-3xl border border-[#e0eadf] bg-white p-6 shadow space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-lg font-semibold text-[#1a4d3a]">Payment</h2>
                  <p className="text-sm text-[#6b7f7a]">All transactions are secure and encrypted.</p>
                </div>
                <Lock className="w-5 h-5 text-[#6b7f7a]" />
              </div>

              <div className="space-y-3">
                <label className="flex items-center justify-between rounded-2xl border px-4 py-3 text-sm font-semibold text-[#1a4d3a]">
                  <span className="flex items-center gap-2">
                    <input
                      type="radio"
                      name="payment"
                      value="card"
                      checked={form.paymentMethod === 'card'}
                      onChange={handleFieldChange('paymentMethod')}
                      className="accent-[#1a4d3a]"
                    />
                    <span>Credit card</span>
                    <span className="flex items-center gap-1 text-xs text-[#6b7f7a]">
                      <CreditCard className="w-4 h-4" />
                      VISA · MasterCard · AMEX
                    </span>
                  </span>
                </label>
                <label className="flex items-center justify-between rounded-2xl border px-4 py-3 text-sm font-semibold text-[#1a4d3a]">
                  <span className="flex items-center gap-2">
                    <input
                      type="radio"
                      name="payment"
                      value="cashfree"
                      checked={form.paymentMethod === 'cashfree'}
                      onChange={handleFieldChange('paymentMethod')}
                      className="accent-[#1a4d3a]"
                    />
                    <span>Cashfree Payments</span>
                  </span>
                  <span className="text-xs text-[#6b7f7a]">UPI · Cards · Wallets · NetBanking</span>
                </label>
              </div>


              {form.paymentMethod === 'card' && (
                <div className="space-y-3">
                  <div>
                    <label className="text-xs uppercase text-[#6b7f7a] font-semibold">Card number</label>
                    <input
                      type="text"
                      value={form.cardNumber}
                      onChange={handleFieldChange('cardNumber')}
                      className="mt-1 w-full rounded-2xl border border-[#d7e3db] px-4 py-3 text-sm outline-none focus:border-[#1a4d3a]"
                      placeholder="1234 5678 9012 3456"
                      required
                    />
                  </div>
                  <div className="grid gap-4 sm:grid-cols-3">
                    <div className="sm:col-span-1">
                      <label className="text-xs uppercase text-[#6b7f7a] font-semibold">Expiration date</label>
                      <input
                        type="text"
                        value={form.cardExpiry}
                        onChange={handleFieldChange('cardExpiry')}
                        className="mt-1 w-full rounded-2xl border border-[#d7e3db] px-4 py-3 text-sm outline-none focus:border-[#1a4d3a]"
                        placeholder="MM / YY"
                        required
                      />
                    </div>
                    <div className="sm:col-span-1">
                      <label className="text-xs uppercase text-[#6b7f7a] font-semibold">Security code</label>
                      <input
                        type="text"
                        value={form.cardCvv}
                        onChange={handleFieldChange('cardCvv')}
                        className="mt-1 w-full rounded-2xl border border-[#d7e3db] px-4 py-3 text-sm outline-none focus:border-[#1a4d3a]"
                        placeholder="CVV"
                        required
                      />
                    </div>
                    <div className="sm:col-span-1">
                      <label className="text-xs uppercase text-[#6b7f7a] font-semibold">Name on card</label>
                      <input
                        type="text"
                        value={form.cardName}
                        onChange={handleFieldChange('cardName')}
                        className="mt-1 w-full rounded-2xl border border-[#d7e3db] px-4 py-3 text-sm outline-none focus:border-[#1a4d3a]"
                        required
                      />
                    </div>
                  </div>

                  <label className="inline-flex items-center gap-2 text-sm text-[#1a4d3a]">
                    <input
                      type="checkbox"
                      checked={form.billingMatchesShipping}
                      onChange={handleFieldChange('billingMatchesShipping')}
                      className="rounded border-[#d7e3db]"
                    />
                    Use shipping address as billing address
                  </label>
                </div>
              )}

              {form.paymentMethod === 'cashfree' && (
                <div className="rounded-2xl border border-dashed border-[#d7e3db] bg-[#f8f5ed] p-4 text-sm text-[#1a4d3a]">
                  You&apos;ll be redirected to Cashfree to complete UPI, wallet, or netbanking payment.
                </div>
              )}
            </section>

            <button
              type="submit"
              className="w-full rounded-full bg-[#0f3b2c] px-6 py-3 text-sm font-semibold text-white shadow transition hover:-translate-y-0.5"
            >
              Pay now
            </button>
          </div>

          <aside className="space-y-4">
            <div className="rounded-3xl border border-[#e0eadf] bg-white p-6 shadow space-y-4">
              {hydratedItems.map((item) => (
                <div key={item.id} className="flex items-start gap-4">
                  <div className="relative">
                    <img src={item.image || coverInfo.coverPhoto} alt={item.title} className="h-20 w-20 rounded-2xl border border-[#e0eadf] object-cover" />
                    <span className="absolute -top-2 -right-2 inline-flex h-6 w-6 items-center justify-center rounded-full bg-[#1a4d3a] text-xs font-semibold text-white">
                      {item.quantity}
                    </span>
                  </div>
                  <div className="flex-1">
                    <p className="text-sm font-semibold text-[#1a4d3a]">{item.title}</p>
                    <p className="text-xs text-[#6b7f7a]">{item.subtitle}</p>
                    <p className="mt-1 text-xs text-[#6b7f7a]">
                      Color: {item.color} · Size: {item.size}
                    </p>
                  </div>
                  <div className="text-sm font-semibold text-[#1a4d3a]">{formatCurrency(item.price * item.quantity)}</div>
                </div>
              ))}

              <div className="rounded-2xl border border-dashed border-[#d7e3db] bg-[#f8f5ed] p-3 space-y-2">
                <label className="text-xs font-semibold uppercase text-[#6b7f7a]">Discount code or gift card</label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={form.discountCode}
                    onChange={handleFieldChange('discountCode')}
                    className="flex-1 rounded-full border border-[#d7e3db] px-4 py-2 text-sm outline-none focus:border-[#1a4d3a]"
                    placeholder="THANKYOU"
                    disabled={hasCartDiscount}
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (hasCartDiscount) {
                        setDiscountStatus('Discount already applied in cart. Return to cart to edit.');
                        return;
                      }
                      handleDiscountApply();
                    }}
                    className="rounded-full bg-[#1a4d3a] px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
                    disabled={hasCartDiscount}
                  >
                    Apply
                  </button>
                </div>
                {hasCartDiscount ? (
                  <p className="text-xs text-[#1a4d3a]">Cart discount applied: -{formatCurrency(effectiveDiscount)}</p>
                ) : (
                  discountStatus && <p className="text-xs text-[#1a4d3a]">{discountStatus}</p>
                )}
              </div>

              <dl className="space-y-3 text-sm text-[#1a4d3a]">
                <div className="flex items-center justify-between">
                  <dt>Subtotal ({hydratedItems.length} item{hydratedItems.length === 1 ? '' : 's'})</dt>
                  <dd className="font-semibold">{formatCurrency(subtotal)}</dd>
                </div>
                {hasCartDiscount && (
                  <div className="flex items-center justify-between text-[#1a4d3a]">
                    <dt>Discount</dt>
                    <dd>-{formatCurrency(effectiveDiscount)}</dd>
                  </div>
                )}
                <div className="flex items-center justify-between text-[#6b7f7a] text-xs">
                  <dt>Shipping</dt>
                  <dd>Enter shipping address</dd>
                </div>
                <div className="flex items-center justify-between text-[#6b7f7a] text-xs">
                  <dt>Estimated taxes</dt>
                  <dd>{formatCurrency(taxes)}</dd>
                </div>
                <div className="border-t border-dashed border-[#e0eadf] pt-3 flex items-center justify-between text-base font-semibold">
                  <dt>Total</dt>
                  <dd>{formatCurrency(total)}</dd>
                </div>
              </dl>
              <p className="text-xs text-[#6b7f7a]">Including ₹{taxes.toFixed(2)} in taxes.</p>
            </div>
          </aside>
        </form>
      </div>
    </main>
  );
}
