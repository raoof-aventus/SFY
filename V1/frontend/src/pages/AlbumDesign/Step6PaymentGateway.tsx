import { ChangeEvent, FormEvent, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Lock } from 'lucide-react';
import { BuilderState } from './layouts';
import { serializeSelectedPhotos, useDesignAlbum } from '../../context/DesignAlbumContext';
import { CartItem, CheckoutFormData } from './types';
import type { AppliedCoupon } from './Step5AddToCart';
import { calculateAlbumPrice } from './pricing';
import { resolveApiUrl } from '../../utils/apiBase';
import { loadUserSession, type StoredUserSession } from '../../utils/userSession';
import { appendOrderReceipt } from '../../utils/orderReceipt';
import type { RazorpaySuccessResponse } from '../../types/razorpay';
import { userProfileBaseUrl } from '../dashboardHelpers';


type Step6PaymentGatewayProps = {
  builderState: BuilderState;
  cartItems: CartItem[];
  discountValue?: number;
  appliedCoupon?: AppliedCoupon | null;
  onBackToCart: () => void;
  onPlaceOrder: (form: CheckoutFormData) => void;
  logActivity?: (action: string, metadata?: Record<string, unknown>) => void;
};

const formatCurrency = (value: number) =>
  new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(value);

const RAZORPAY_SCRIPT_ID = 'razorpay-checkout-js';
const RAZORPAY_SCRIPT_SRC = 'https://checkout.razorpay.com/v1/checkout.js';

const paymentsApiBase = resolveApiUrl(import.meta.env.VITE_PAYMENTS_BASE_URL || '/api/payments');
const razorpayKeyId = import.meta.env.VITE_RAZORPAY_KEY_ID;
const ordersApiBase = resolveApiUrl('/api/orders', import.meta.env.VITE_ORDERS_BASE_URL);
export default function Step6PaymentGateway({
  builderState,
  cartItems,
  discountValue = 0,
  appliedCoupon,
  onBackToCart,
  onPlaceOrder,
  logActivity,
}: Step6PaymentGatewayProps) {
  const { coverInfo, photos } = useDesignAlbum();
  const session = useMemo(() => loadUserSession(), []);
  const isLoggedIn = Boolean(session?.id);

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
    builderState.pages.length,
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
    discountCode: '',
  });

  const [isPaymentProcessing, setIsPaymentProcessing] = useState(false);
  const [paymentError, setPaymentError] = useState<string | null>(null);
  const [orderPlaced, setOrderPlaced] = useState(false);
  const [createdOrderNumber, setCreatedOrderNumber] = useState<string | null>(null);

  const [discountStatus, setDiscountStatus] = useState<string | null>(null);

  useEffect(() => {
    if (!session?.id || !userProfileBaseUrl) {
      return undefined;
    }
    const controller = new AbortController();
    const hydrateProfile = async () => {
      try {
        const userId = Number(session.id);
        if (Number.isNaN(userId)) {
          return;
        }
        const response = await fetch(`${userProfileBaseUrl}/${userId}`, {
          headers: { Accept: 'application/json' },
          signal: controller.signal,
        });
        if (!response.ok) {
          return;
        }
        const profile = (await response.json()) as StoredUserSession;
        if (controller.signal.aborted) {
          return;
        }
        const normalizedName = profile.name?.trim() ?? '';
        const [firstName, ...restOfName] = normalizedName.split(/\s+/);
        const lastName = restOfName.join(' ');
        setForm((previous) => ({
          ...previous,
          email: profile.email_id ?? previous.email,
          firstName: firstName || previous.firstName,
          lastName: lastName || previous.lastName,
          address: profile.address ?? previous.address,
          city: profile.city ?? previous.city,
          postalCode: profile.pincode ?? previous.postalCode,
          phone: profile.mobile_no ?? previous.phone,
        }));
      } catch (error) {
        if (controller.signal.aborted) {
          return;
        }
        console.warn('Unable to load saved profile for checkout', error);
      }
    };
    hydrateProfile();
    return () => controller.abort();
  }, [session?.id, userProfileBaseUrl]);

  const subtotal = useMemo(() => hydratedItems.reduce((sum, item) => sum + item.price * item.quantity, 0), [hydratedItems]);
  const effectiveDiscount = Math.min(Math.max(0, discountValue), subtotal);
  const discountedSubtotal = subtotal - effectiveDiscount;
  const total = discountedSubtotal;
  const hasCartDiscount = effectiveDiscount > 0;
  const navigate = useNavigate();

  type BackendOrderMetadata = {
    orderNumber: string;
    shippingAddress: string;
    customerName: string;
    paymentId?: string;
    paymentOrderId?: string;
  };

  useEffect(() => {
    if (!orderPlaced) {
      return;
    }
    const timer = window.setTimeout(() => {
      navigate('/dashboard/orders');
    }, 1500);
    return () => window.clearTimeout(timer);
  }, [navigate, orderPlaced]);

  const persistOrderToBackend = async ({ orderNumber, shippingAddress, customerName, paymentId, paymentOrderId }: BackendOrderMetadata) => {
    if (!ordersApiBase) {
      return;
    }
    const currentSession = session ?? loadUserSession();
    if (!currentSession?.id) {
      return;
    }

    try {
      const fullName = customerName || [form.firstName, form.lastName].filter(Boolean).join(' ').trim() || form.email;
      const serializedPhotos = serializeSelectedPhotos(photos);
      const coverPhotoAsset = {
        id: 'cover-photo',
        url: coverInfo.coverPhoto,
        remoteUrl: coverInfo.coverPhotoRemoteUrl ?? null,
        originalFileName: coverInfo.coverPhotoName,
      };
      const snapshot = {
        cartItems: hydratedItems,
        builderState,
        photos: serializedPhotos,
        photosCount: serializedPhotos.length,
        coverPhoto: coverPhotoAsset,
        coverDetails: {
          albumTitle: coverInfo.albumTitle,
          albumSubtitle: coverInfo.albumSubtitle,
          coverColor: coverInfo.coverColor,
          selectedFont: coverInfo.selectedFont?.label ?? coverInfo.selectedFont?.fontFamily ?? '',
          selectedPages: coverInfo.selectedPages,
          specialNotes: coverInfo.specialNotes,
          coverPhotoUrl: coverPhotoAsset.remoteUrl || coverPhotoAsset.url,
        },
        discountApplied: discountValue,
        total,
        appliedCoupon: appliedCoupon
          ? { id: appliedCoupon.id, code: appliedCoupon.code }
          : null,
      };
      const itemsPayload = hydratedItems.map((item) => ({
        product_id: item.id ?? null,
        product_name: item.title,
        quantity: item.quantity,
        price: item.price,
        metadata: {
          subtitle: item.subtitle,
          color: item.color,
          size: item.size,
          format: item.format,
          image: item.image,
        },
      }));

      const payload = {
        userId: Number(currentSession.id),
        orderNumber,
        amount: total,
        currency: 'INR',
        paymentMethod: 'ONLINE',
        paymentId,
        paymentOrderId,
        items: itemsPayload,
        shippingAddress,
        billingAddress: shippingAddress,
        billingFullName: fullName,
        billingEmail: form.email,
        billingPhone: form.phone,
        shippingFullName: fullName,
        shippingEmail: form.email,
        shippingPhone: form.phone,
        shippingSameAsBilling: true,
        discountAmount: discountValue,
        taxAmount: 0,
        itemsJson: snapshot,
        notes: {
          paymentProvider: 'razorpay',
          paymentId,
          paymentOrderId,
          customerName: fullName,
          shippingAddress,
          discountValue,
          snapshot,
          couponCode: appliedCoupon?.code ?? null,
          couponId: appliedCoupon?.id ?? null,
        },
        metadata: {
          orderType: 'album',
          snapshot,
          coverDetails: {
            albumTitle: coverInfo.albumTitle,
            albumSubtitle: coverInfo.albumSubtitle,
            coverColor: coverInfo.coverColor,
            selectedPages: coverInfo.selectedPages,
          },
          coupon: appliedCoupon
            ? { couponId: appliedCoupon.id, code: appliedCoupon.code }
            : undefined,
        },
      };

      const response = await fetch(`${ordersApiBase}/checkout`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        const errorText = await response.text().catch(() => null);
        console.warn('Unable to persist album order to backend', { status: response.status, body: errorText });
        return null;
      }
      try {
        return await response.json();
      } catch (parseError) {
        console.warn('Unable to parse album order response', parseError);
        return null;
      }
    } catch (error) {
      console.error('Failed to persist album order to backend', error);
      return null;
    }
  };

  const handleFieldChange = (field: keyof CheckoutFormData) => (event: ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const value = event.target.type === 'checkbox' ? (event.target as HTMLInputElement).checked : event.target.value;
    setForm((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  const loadRazorpayCheckout = () => {
    return new Promise<void>((resolve, reject) => {
      if (typeof window === 'undefined' || typeof document === 'undefined') {
        reject(new Error('Razorpay checkout requires a browser'));
        return;
      }
      if (window.Razorpay) {
        resolve();
        return;
      }
      const existingScript = document.getElementById(RAZORPAY_SCRIPT_ID) as HTMLScriptElement | null;
      if (existingScript) {
        existingScript.addEventListener(
          'load',
          () => {
            resolve();
          },
          { once: true }
        );
        existingScript.addEventListener(
          'error',
          () => {
            reject(new Error('Unable to load Razorpay checkout'));
          },
          { once: true }
        );
        return;
      }
      const script = document.createElement('script');
      script.id = RAZORPAY_SCRIPT_ID;
      script.src = RAZORPAY_SCRIPT_SRC;
      script.async = true;
      script.onload = () => resolve();
      script.onerror = () => reject(new Error('Unable to load Razorpay checkout'));
      document.body.appendChild(script);
    });
  };

  const handlePayment = async () => {
    if (isPaymentProcessing) {
      return;
    }
    if (!razorpayKeyId) {
      setPaymentError('Razorpay key is not configured for this environment.');
      logActivity?.('payment_failed', { reason: 'missing_key' });
      return;
    }
    const amountPaise = Math.max(1, Math.round(total * 100));
    const shippingAddress = [form.address, form.apartment, form.city, form.state, form.postalCode]
      .filter(Boolean)
      .join(', ');
    const notes: Record<string, string> = {
      email: form.email,
      phone: form.phone,
      shippingAddress,
      orderSource: builderState.activePageId ?? 'album',
    };

    setPaymentError(null);
    setIsPaymentProcessing(true);
    logActivity?.('payment_attempt', { amount: total, discount: effectiveDiscount });

    try {
      const createOrderResponse = await fetch(`${paymentsApiBase}/razorpay/order`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          amount: amountPaise,
          currency: 'INR',
          receipt: `album-${Date.now()}`,
          notes,
        }),
      });
      if (!createOrderResponse.ok) {
        const errorBody = await createOrderResponse.json().catch(() => null);
        throw new Error(errorBody?.message || 'Unable to create Razorpay order.');
      }
      const order = await createOrderResponse.json();
      await loadRazorpayCheckout();
      if (typeof window === 'undefined' || !window.Razorpay) {
        throw new Error('Razorpay checkout could not be initialized.');
      }
      const fullName = [form.firstName, form.lastName].filter(Boolean).join(' ').trim();
      const razorpay = new window.Razorpay({
        key: razorpayKeyId,
        amount: order.amount,
        currency: order.currency ?? 'INR',
        order_id: order.id,
        name: 'Stories for You',
        description: 'Album order',
        prefill: {
          name: fullName,
          email: form.email,
          contact: form.phone,
        },
        notes,
        theme: { color: '#133a27' },
        handler: async (payload: RazorpaySuccessResponse) => {
          const updatedForm: CheckoutFormData = {
            ...form,
            paymentProvider: 'razorpay',
            paymentReferenceId: payload.razorpay_payment_id,
            paymentOrderId: payload.razorpay_order_id,
          };
          setForm(updatedForm);
          const designOrderSnapshot = {
            builderState,
            cartItems: hydratedItems,
            coverDetails: {
              albumTitle: coverInfo.albumTitle,
              albumSubtitle: coverInfo.albumSubtitle,
              coverColor: coverInfo.coverColor,
              selectedPages: coverInfo.selectedPages,
            },
            discountApplied: discountValue,
            total,
          };
          const persistedOrderNumber = payload.razorpay_order_id ?? order.id ?? `album-${Date.now()}`;
          const backendOrder = await persistOrderToBackend({
            orderNumber: persistedOrderNumber,
            shippingAddress: shippingAddress || form.address,
            customerName: fullName || form.email,
            paymentId: payload.razorpay_payment_id,
            paymentOrderId: payload.razorpay_order_id ?? order.id,
          });
          const confirmedOrderNumber =
            backendOrder?.orderNumber ??
            backendOrder?.order_number ??
            backendOrder?.id ??
            persistedOrderNumber;
          appendOrderReceipt({
            orderId: confirmedOrderNumber,
            amount: total,
            paymentMethod: 'ONLINE',
            transactionId: payload.razorpay_payment_id,
            paymentOrderId: payload.razorpay_order_id ?? order.id,
            customerName: fullName || form.email,
            mobile: form.phone,
            email: form.email,
            address: shippingAddress || form.address,
            createdAt: new Date().toISOString(),
            orders: designOrderSnapshot,
          });
          setCreatedOrderNumber(confirmedOrderNumber);
          logActivity?.('payment_success', {
            paymentId: payload.razorpay_payment_id,
            paymentOrderId: payload.razorpay_order_id ?? order.id,
            amount: total,
          });
          logActivity?.('order_completed', {
            orderId: confirmedOrderNumber,
            amount: total,
            paymentMethod: 'ONLINE',
            paymentOrderId: payload.razorpay_order_id ?? order.id,
          });
          onPlaceOrder(updatedForm);
          setOrderPlaced(true);
        },
      });
      razorpay.on('payment.failed', (failure) => {
        const failureDetails = failure as { error?: { description?: string } } | undefined;
        logActivity?.('payment_failed', { reason: failureDetails?.error?.description });
        setPaymentError(failureDetails?.error?.description || 'Payment failed. Please try again.');
      });
      razorpay.open();
    } catch (error) {
      logActivity?.('payment_failed', {
        reason: error instanceof Error ? error.message : 'unknown_error',
      });
      setPaymentError(error instanceof Error ? error.message : 'Unable to start Razorpay checkout.');
    } finally {
      setIsPaymentProcessing(false);
    }
  };

  const handleDiscountApply = () => {
    const normalizedCode = form.discountCode?.trim().toUpperCase() ?? '';
    logActivity?.('discount_attempted', { code: normalizedCode || null });
    if (!normalizedCode) {
      setDiscountStatus('Enter a code to apply savings');
      logActivity?.('discount_failed', { reason: 'missing_code' });
      return;
    }
    setDiscountStatus(`Discount code "${normalizedCode}" applied`);
    logActivity?.('discount_applied', { code: normalizedCode });
  };

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    logActivity?.('payment_form_submitted', { total, discount: effectiveDiscount });
    handlePayment();
  };  

  if (orderPlaced) {
    return (
      <main className="min-h-screen bg-[#f4efdc] px-4 py-10 sm:px-6">
        <div className="mx-auto flex max-w-3xl items-center justify-center">
          <section className="rounded-3xl border border-[#d7e3db] bg-white p-8 text-center shadow-xl sm:p-10">
            <h2 className="text-3xl font-semibold text-green-600 sm:text-4xl">Thank you for your order</h2>
            <p className="mt-4 text-sm text-[#6b7f7a]">
              We&apos;re emailing your order confirmation and sharing the Storybook layout with our team for approval before dispatching it.
            </p>
            <p className="mt-3 text-xs text-[#6b7f7a]">
              Order #{createdOrderNumber ?? 'processing…'}
            </p>
          </section>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#f4efdc] py-10 px-4 sm:px-6">
      <div className="mx-auto max-w-6xl space-y-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-xs uppercase tracking-[0.3em] text-[#6b7f7a]">Step 6 of 6</p>
            <h1 className="mt-2 text-3xl font-serif text-[#133a27]">Secure checkout</h1>
            <p className="text-sm text-[#6b7f7a]">Enter contact, delivery, and payment information to finalize your order.</p>
          </div>
          <button
            type="button"
            onClick={onBackToCart}
            className="inline-flex items-center gap-2 rounded-full border border-[#d7e3db] px-4 py-2 text-sm font-semibold text-[#133a27] transition hover:-translate-y-0.5 hover:border-[#133a27]"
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
                  <h2 className="text-lg font-semibold text-[#133a27]">Contact</h2>
                  <p className="text-sm text-[#6b7f7a]">We&apos;ll send digital proofs &amp; shipping updates.</p>
                </div>
                {!isLoggedIn && (
                  <button
                    type="button"
                    onClick={() => {
                      window.location.href = '/login';
                    }}
                    className="text-sm font-semibold text-[#133a27] underline decoration-dotted"
                  >
                    Sign in/Login
                  </button>
                )}
              </div>
              <label className="text-xs uppercase text-[#6b7f7a] font-semibold">Email</label>
              <input
                type="email"
                value={form.email}
                onChange={handleFieldChange('email')}
                required
                className="w-full rounded-2xl border border-[#d7e3db] px-4 py-3 text-sm outline-none focus:border-[#133a27]"
                placeholder="you@example.com"
              />
              <label className="inline-flex items-center gap-2 text-sm text-[#133a27]">
                <input type="checkbox" checked={form.subscribeEmail} onChange={handleFieldChange('subscribeEmail')} className="rounded border-[#d7e3db]" />
                Subscribe for upcoming offers
              </label>
            </section>

            <section className="rounded-3xl border border-[#e0eadf] bg-white p-6 shadow space-y-4">
              <h2 className="text-lg font-semibold text-[#133a27]">Delivery</h2>
              <label className="text-xs uppercase text-[#6b7f7a] font-semibold">Country/Region</label>
              <select
                value={form.country}
                onChange={handleFieldChange('country')}
                className="w-full rounded-2xl border border-[#d7e3db] px-4 py-3 text-sm outline-none focus:border-[#133a27]"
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
                    className="mt-1 w-full rounded-2xl border border-[#d7e3db] px-4 py-3 text-sm outline-none focus:border-[#133a27]"
                    required
                  />
                </div>
                <div>
                  <label className="text-xs uppercase text-[#6b7f7a] font-semibold">Last name</label>
                  <input
                    type="text"
                    value={form.lastName}
                    onChange={handleFieldChange('lastName')}
                    className="mt-1 w-full rounded-2xl border border-[#d7e3db] px-4 py-3 text-sm outline-none focus:border-[#133a27]"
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
                  className="mt-1 w-full rounded-2xl border border-[#d7e3db] px-4 py-3 text-sm outline-none focus:border-[#133a27]"
                  required
                />
              </div>

              <div>
                <label className="text-xs uppercase text-[#6b7f7a] font-semibold">Apartment, suite, etc.</label>
                <input
                  type="text"
                  value={form.apartment}
                  onChange={handleFieldChange('apartment')}
                  className="mt-1 w-full rounded-2xl border border-[#d7e3db] px-4 py-3 text-sm outline-none focus:border-[#133a27]"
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
                    className="mt-1 w-full rounded-2xl border border-[#d7e3db] px-4 py-3 text-sm outline-none focus:border-[#133a27]"
                    required
                  />
                </div>
                <div>
                  <label className="text-xs uppercase text-[#6b7f7a] font-semibold">State</label>
                  <input
                    type="text"
                    value={form.state}
                    onChange={handleFieldChange('state')}
                    className="mt-1 w-full rounded-2xl border border-[#d7e3db] px-4 py-3 text-sm outline-none focus:border-[#133a27]"
                    required
                  />
                </div>
                <div>
                  <label className="text-xs uppercase text-[#6b7f7a] font-semibold">PIN code</label>
                  <input
                    type="text"
                    value={form.postalCode}
                    onChange={handleFieldChange('postalCode')}
                    className="mt-1 w-full rounded-2xl border border-[#d7e3db] px-4 py-3 text-sm outline-none focus:border-[#133a27]"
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
                  className="mt-1 w-full rounded-2xl border border-[#d7e3db] px-4 py-3 text-sm outline-none focus:border-[#133a27]"
                  required
                />
              </div>
              <div className="flex gap-6 w-fit">
  <label className="inline-flex items-center gap-2 text-sm text-[#133a27]">
    <input
      type="checkbox"
      checked={form.saveForNextTime}
      onChange={handleFieldChange('saveForNextTime')}
      className="rounded border-[#d7e3db]"
    />
    Save this information for next time.
  </label>

  <label className="inline-flex items-center gap-2 text-sm text-[#133a27]">
    <input
      type="checkbox"
      checked={form.textUpdates}
      onChange={handleFieldChange('textUpdates')}
      className="rounded border-[#d7e3db]"
    />
    Text me with news and offers
  </label>
</div>

            </section>

            {/* <section className="rounded-3xl border border-[#e0eadf] bg-white p-6 shadow space-y-4">
              <h2 className="text-lg font-semibold text-[#133a27]">Shipping method</h2>
              <div className="rounded-2xl border border-dashed border-[#d7e3db] bg-[#f8f5ed] p-4 text-sm text-[#6b7f7a]">
                Enter your shipping address to view available shipping methods.
              </div>
            </section> */}

            <section className="rounded-3xl border border-[#e0eadf] bg-white p-6 shadow space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-lg font-semibold text-[#133a27]">Payment</h2>
                  <p className="text-sm text-[#6b7f7a]">All transactions are secure and encrypted.</p>
                </div>
                <Lock className="w-5 h-5 text-[#6b7f7a]" />
              </div>

              <p className="text-sm text-[#6b7f7a]">
                You&apos;ll be redirected to Razorpay to complete the payment securely. Please review your contact and delivery details before continuing.
              </p>

              {paymentError && (
                <p className="text-xs text-[#d32f2f]">Payment error: {paymentError}</p>
              )}

              <button
                type="submit"
                disabled={isPaymentProcessing}
                className="w-full rounded-full bg-[#0f3b2c] px-6 py-3 text-sm font-semibold text-white shadow transition hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {isPaymentProcessing ? 'Redirecting to Razorpay...' : `Pay ${formatCurrency(total)} via Razorpay`}
              </button>
            </section>
          </div>

          <aside className="space-y-4">
            <div className="rounded-3xl border border-[#e0eadf] bg-white p-6 shadow space-y-4">
           
                
                
              

              <div className="rounded-2xl border border-dashed border-[#d7e3db] bg-[#f8f5ed] p-3 space-y-2">
                <label className="text-xs font-semibold uppercase text-[#6b7f7a]">Discount code or gift card</label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={form.discountCode}
                    onChange={handleFieldChange('discountCode')}
                    className="flex-1 rounded-full border border-[#d7e3db] px-4 py-2 text-sm outline-none focus:border-[#133a27]"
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
                    className="rounded-full bg-[#133a27] px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
                    disabled={hasCartDiscount}
                  >
                    Apply
                  </button>
                </div>
                {hasCartDiscount ? (
                  <p className="text-xs text-[#133a27]">Cart discount applied: -{formatCurrency(effectiveDiscount)}</p>
                ) : (
                  discountStatus && <p className="text-xs text-[#133a27]">{discountStatus}</p>
                )}
              </div>

              <dl className="space-y-3 text-sm text-[#133a27]">
                <div className="flex items-center justify-between">
                  <dt>Subtotal ({hydratedItems.length} item{hydratedItems.length === 1 ? '' : 's'})</dt>
                  <dd className="font-semibold">{formatCurrency(subtotal)}</dd>
                </div>
                {hasCartDiscount && (
                  <div className="flex items-center justify-between text-[#133a27]">
                    <dt>Discount</dt>
                    <dd>-{formatCurrency(effectiveDiscount)}</dd>
                  </div>
                )}
                <div className="border-t border-dashed border-[#e0eadf] pt-3 flex items-center justify-between text-base font-semibold">
                  <dt>Total</dt>
                  <dd>{formatCurrency(total)}</dd>
                </div>
              </dl>
            </div>
          </aside>
        </form>
      </div>
    </main>
  );
}
