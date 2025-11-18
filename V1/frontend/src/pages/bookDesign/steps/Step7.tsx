import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { SupabaseClient } from '@supabase/supabase-js';
import { supabase } from '../../../lib/supabase';
import { resolveApiUrl } from '../../../utils/apiBase';
import { appendOrderReceipt, type OrderDataReceiptSnapshot } from '../../../utils/orderReceipt';
import { loadUserSession } from '../../../utils/userSession';
import { OrderData, UpdateOrderDataFn } from '../types';

type Step7Props = {
  orderData: OrderData;
  updateOrderData: UpdateOrderDataFn;
  onBack: () => void;
  onNavigateHome?: () => void;
};

type RazorpaySuccessResponse = {
  razorpay_payment_id: string;
  razorpay_order_id: string;
  razorpay_signature: string;
};

type RazorpayOptions = {
  key: string;
  amount: number;
  currency: string;
  order_id: string;
  name: string;
  description: string;
  prefill?: {
    name?: string;
    email?: string;
    contact?: string;
  };
  notes?: Record<string, string>;
  handler: (response: RazorpaySuccessResponse) => void;
  theme?: {
    color?: string;
  };
};

type RazorpayInstance = {
  open: () => void;
  on: (event: string, handler: (response: unknown) => void) => void;
};

declare global {
  interface Window {
    Razorpay?: new (options: RazorpayOptions) => RazorpayInstance;
  }
}

const RAZORPAY_SCRIPT_ID = 'razorpay-checkout-js';
const RAZORPAY_SCRIPT_SRC = 'https://checkout.razorpay.com/v1/checkout.js';
const paymentsApiBase = resolveApiUrl(import.meta.env.VITE_PAYMENTS_BASE_URL || '/api/payments');
const razorpayKeyId = import.meta.env.VITE_RAZORPAY_KEY_ID;
const ordersApiBase = resolveApiUrl('/api/orders', import.meta.env.VITE_ORDERS_BASE_URL);

type BackendOrderMetadata = {
  orderNumber: number | string;
  amount: number;
  shippingAddress: string | null;
  customerName: string;
  paymentId?: string;
  paymentOrderId?: string;
  snapshot: OrderDataReceiptSnapshot;
};

const formatCurrency = (value: number) =>
  new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(value);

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

const PAGE_PRICE_MAP: Record<number, number> = {
  20: 1599,
  25: 1999,
  30: 2599,
};

const IMAGE_RANGE_MAP: Record<number, { min: number; max: number }> = {
  20: { min: 20, max: 30 },
  25: { min: 25, max: 35 },
  30: { min: 30, max: 40 },
};

const estimateOrderAmount = (pages: number) => {
  return PAGE_PRICE_MAP[pages] ?? PAGE_PRICE_MAP[20];
};

const isSupabaseConfigured = (client: SupabaseClient | null): client is SupabaseClient => Boolean(client);

const buildShippingAddress = (orderData: OrderData): string => {
  if (orderData.shippingSameAsBilling) {
    return [orderData.address, orderData.city, orderData.state, orderData.pincode].filter(Boolean).join(', ');
  }
  return [orderData.shippingAddress, orderData.shippingCity, orderData.shippingState, orderData.shippingPincode]
    .filter(Boolean)
    .join(', ');
};

export function Step7({ orderData, updateOrderData, onBack, onNavigateHome }: Step7Props) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [orderPlaced, setOrderPlaced] = useState(false);
  const [shouldNavigateHome, setShouldNavigateHome] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [paymentError, setPaymentError] = useState<string | null>(null);
  const hasInitializedShippingRef = useRef(false);

  const hasShippingInfo =
    orderData.shippingSameAsBilling ||
    (orderData.shippingFullName.trim() &&
      orderData.shippingPhone.trim() &&
      orderData.shippingEmail.trim() &&
      orderData.shippingCity.trim() &&
      orderData.shippingState.trim() &&
      orderData.shippingPincode.trim() &&
      orderData.shippingAddress.trim());

  const canProceed =
    orderData.fullName.trim() &&
    orderData.phone.trim() &&
    orderData.email.trim() &&
    orderData.city.trim() &&
    orderData.state.trim() &&
    orderData.pincode.trim() &&
    orderData.address.trim() &&
    orderData.paymentMethod &&
    hasShippingInfo;

  useEffect(() => {
    if (hasInitializedShippingRef.current) {
      return;
    }
    hasInitializedShippingRef.current = true;
    if (!orderData.shippingSameAsBilling) {
      updateOrderData({ shippingSameAsBilling: true });
    }
  }, [orderData.shippingSameAsBilling, updateOrderData]);

  const selectedPages = orderData.pages ?? 20;
  const estimatedAmount = useMemo(() => estimateOrderAmount(selectedPages), [selectedPages]);
  const imageRequirement = IMAGE_RANGE_MAP[selectedPages] ?? {
    min: Math.max(1, selectedPages),
    max: selectedPages + 10,
  };

  const persistOrderToBackend = useCallback(
    async (metadata: BackendOrderMetadata) => {
      if (!ordersApiBase) {
        return;
      }
      const session = loadUserSession();
      if (!session?.id) {
        return;
      }

      try {
        const response = await fetch(ordersApiBase, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            userId: Number(session.id),
            orderNumber: metadata.orderNumber,
            status: 'processing',
            totalAmount: Number(metadata.amount),
            currency: 'INR',
            itemsJson: JSON.stringify(metadata.snapshot),
            shippingAddress: metadata.shippingAddress || null,
            notes: JSON.stringify({
              paymentProvider: 'razorpay',
              paymentId: metadata.paymentId,
              paymentOrderId: metadata.paymentOrderId,
              customerName: metadata.customerName,
            }),
          }),
        });
        if (!response.ok) {
          const errorText = await response.text().catch(() => null);
          console.warn('Unable to persist book order to backend', {
            status: response.status,
            body: errorText,
          });
        }
      } catch (error) {
        console.error('Failed to persist book order to backend', error);
      }
    },
    [ordersApiBase]
  );

  type PaymentDetails = {
    transactionId?: string;
    paymentOrderId?: string;
  };

  const placeSupabaseOrder = useCallback(async () => {
    if (!isSupabaseConfigured(supabase)) {
      return null;
    }
    const { data, error } = await supabase
      .from('orders')
      .insert({
        recipient_type: orderData.recipientType,
        image_type: orderData.imageType,
        age_group: orderData.ageGroup,
        recipient_name: orderData.recipientName,
        book_size: orderData.bookSize,
        pages: orderData.pages,
        cover_color: orderData.coverColor,
        font: orderData.font,
        story_description: orderData.storyDescription,
        custom_title: orderData.customTitle,
        custom_subtitle: orderData.customSubtitle,
        full_name: orderData.fullName,
        phone: orderData.phone,
        email: orderData.email,
        city: orderData.city,
        state: orderData.state,
        pincode: orderData.pincode,
        address: orderData.address,
        shipping_same_as_billing: orderData.shippingSameAsBilling,
        payment_method: orderData.paymentMethod,
        status: 'PENDING',
      })
      .select()
      .single();

    if (error) {
      throw error;
    }

    return data;
  }, [orderData]);

  const handleOrderSuccess = useCallback(
    (
      createdRecord?: { id?: number | string; order_id?: number | string },
      paymentDetails?: PaymentDetails
    ) => {
      const { photos, ...restData } = orderData;
      const snapshot = {
        ...restData,
        photosCount: photos.length,
      };
      const shippingAddress = buildShippingAddress(orderData);
      const receipt = {
        orderId: createdRecord?.id ?? createdRecord?.order_id ?? `local-${Date.now()}`,
        amount: estimatedAmount,
        paymentMethod: orderData.paymentMethod,
        transactionId: paymentDetails?.transactionId,
        paymentOrderId: paymentDetails?.paymentOrderId,
        customerName: orderData.fullName,
        mobile: orderData.phone,
        email: orderData.email,
        address: shippingAddress || orderData.address,
        createdAt: new Date().toISOString(),
        orders: snapshot,
      };
      appendOrderReceipt(receipt);
      void persistOrderToBackend({
        orderNumber: receipt.orderId,
        amount: receipt.amount,
        shippingAddress: shippingAddress || orderData.address,
        customerName: receipt.customerName,
        paymentId: receipt.transactionId,
        paymentOrderId: receipt.paymentOrderId,
        snapshot,
      });
      setOrderPlaced(true);
      if (onNavigateHome) {
        setShouldNavigateHome(true);
      }
    },
    [orderData, estimatedAmount, onNavigateHome]
  );

  useEffect(() => {
    if (shouldNavigateHome && onNavigateHome) {
      onNavigateHome();
    }
  }, [onNavigateHome, shouldNavigateHome]);

  const handlePayment = async () => {
    if (!razorpayKeyId) {
      setPaymentError('Razorpay key is not configured for this environment.');
      setIsSubmitting(false);
      return;
    }

    const amountPaise = Math.max(1, Math.round(estimatedAmount * 100));
    const shippingAddress = buildShippingAddress(orderData);

    const notes: Record<string, string> = {
      email: orderData.email,
      phone: orderData.phone,
      shippingAddress,
      orderType: 'Storybook',
    };

    setPaymentError(null);

    try {
      const createOrderResponse = await fetch(`${paymentsApiBase}/razorpay/order`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          amount: amountPaise,
          currency: 'INR',
          receipt: `storybook-${Date.now()}`,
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

      const razorpay = new window.Razorpay({
        key: razorpayKeyId,
        amount: order.amount,
        currency: order.currency ?? 'INR',
        order_id: order.id,
        name: 'Stories for You',
        description: 'Storybook order',
        prefill: {
          name: orderData.fullName,
          email: orderData.email,
          contact: orderData.phone,
        },
        notes,
        theme: { color: '#1a4d3a' },
        handler: async (payload: RazorpaySuccessResponse) => {
          try {
            const createdOrder = await placeSupabaseOrder();
            handleOrderSuccess(createdOrder, {
              transactionId: payload.razorpay_payment_id,
              paymentOrderId: payload.razorpay_order_id,
            });
          } catch (orderError) {
            console.error('Error placing order after payment:', orderError);
            setErrorMessage('Order could not be recorded after the payment. Please reach out to support.');
          } finally {
            setIsSubmitting(false);
          }
        },
      });

      razorpay.on('payment.failed', (failure) => {
        const failureEvent = failure as { error?: { description?: string } };
        setIsSubmitting(false);
        setPaymentError(failureEvent?.error?.description || 'Payment failed. Please try again.');
      });

      razorpay.open();
    } catch (error) {
      setIsSubmitting(false);
      setPaymentError(error instanceof Error ? error.message : 'Unable to start Razorpay checkout.');
    }
  };

  const handleSubmit = async () => {
    if (!canProceed || isSubmitting) {
      return;
    }

    setErrorMessage(null);
    setPaymentError(null);
    setIsSubmitting(true);

    if (orderData.paymentMethod === 'COD') {
      try {
        const createdOrder = await placeSupabaseOrder();
        handleOrderSuccess(createdOrder);
      } catch (orderError) {
        console.error('Error placing order:', orderError);
        setErrorMessage('Failed to place the order. Please try again shortly.');
      } finally {
        setIsSubmitting(false);
      }
      return;
    }

    await handlePayment();
  };

  if (orderPlaced) {
    return (
      <section className="bg-white rounded-2xl shadow-xl p-6 sm:p-8 max-w-3xl w-full text-center">
        <h2 className="text-3xl sm:text-4xl mb-6 text-green-600" style={{ fontFamily: 'cursive' }}>
          Order Placed Successfully!
        </h2>
        <p className="text-lg mb-4" style={{ fontFamily: 'cursive' }}>
          Thank you for your order. We will contact you soon with the next steps.
        </p>
      </section>
    );
  }

  const submitLabel = isSubmitting
    ? orderData.paymentMethod === 'ONLINE'
      ? 'Redirecting to Razorpay…'
      : 'Placing Order…'
    : 'Order Now';

  const summaryFields = [
    {
      label: 'Recipient Type',
      value: orderData.recipientType ? orderData.recipientType.charAt(0) + orderData.recipientType.slice(1).toLowerCase() : 'Not selected',
    },
    {
      label: 'Recipient Age',
      value: orderData.ageGroup ? `${orderData.ageGroup}+` : 'Not selected',
    },
    {
      label: 'Recipient Name',
      value: orderData.recipientName || 'Not provided',
    },
    {
      label: 'Notebook Size',
      value: orderData.bookSize || 'Not selected',
    },
    {
      label: 'Pages',
      value: orderData.pages ? `${orderData.pages}` : `${selectedPages}`,
    },
    {
      label: 'Color',
      value: orderData.coverColor ? orderData.coverColor : 'Not selected',
    },
    {
      label: 'Font Style',
      value: orderData.font || 'Not selected',
    },
    {
      label: 'Custom Title',
      value: orderData.customTitle || 'Not provided',
    },
  ];

  const descriptionText = orderData.storyDescription?.trim()
    ? orderData.storyDescription
    : 'Share what should happen in the story, any character quirks, and special moments to highlight.';

  const photosToShow = orderData.photos.slice(0, 12);

  return (
    <section className="bg-white rounded-3xl shadow-xl p-6 sm:p-8 max-w-6xl w-full">
      <h2 className="text-3xl sm:text-4xl mb-8" style={{ fontFamily: 'cursive' }}>
        Step 7: Customer Details
      </h2>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-[1.45fr,1fr]">
        <div className="rounded-3xl border border-[#d7e3db] shadow-sm overflow-hidden bg-white">
          <div className="bg-[#0f3a2b] px-6 py-3 text-white font-semibold text-lg">Customer Details</div>
          <div className="px-6 py-7 space-y-5">
            <p className="text-xl font-semibold" style={{ fontFamily: 'cursive' }}>
              Billing Address:
            </p>

            <div className="space-y-4">
              {[
                {
                  label: 'Full Name*',
                  value: orderData.fullName,
                  onChange: (value: string) => updateOrderData({ fullName: value }),
                },
                {
                  label: 'Phone Number*',
                  value: orderData.phone,
                  onChange: (value: string) => updateOrderData({ phone: value }),
                },
                {
                  label: 'Email*',
                  value: orderData.email,
                  onChange: (value: string) => updateOrderData({ email: value }),
                },
              ].map(({ label, value, onChange }) => (
                <div key={label}>
                  <label className="block text-sm mb-2 uppercase tracking-wider text-[#233e37]" style={{ fontFamily: 'cursive' }}>
                    {label}
                  </label>
                  <input
                    type="text"
                    value={value}
                    onChange={(event) => onChange(event.target.value)}
                    className="w-full border border-gray-300 rounded-xl px-4 py-2 focus:border-[#1a4d3f] focus:outline-none shadow-sm"
                    style={{ fontFamily: 'cursive' }}
                  />
                </div>
              ))}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {[
                  {
                    label: 'City*',
                    value: orderData.city,
                    onChange: (value: string) => updateOrderData({ city: value }),
                  },
                  {
                    label: 'State*',
                    value: orderData.state,
                    onChange: (value: string) => updateOrderData({ state: value }),
                  },
                ].map(({ label, value, onChange }) => (
                  <div key={label}>
                    <label className="block text-sm mb-2 uppercase tracking-wider text-[#233e37]" style={{ fontFamily: 'cursive' }}>
                      {label}
                    </label>
                    <input
                      type="text"
                      value={value}
                      onChange={(event) => onChange(event.target.value)}
                      className="w-full border border-gray-300 rounded-xl px-4 py-2 focus:border-[#1a4d3f] focus:outline-none shadow-sm"
                      style={{ fontFamily: 'cursive' }}
                    />
                  </div>
                ))}
              </div>

              <div>
                <label className="block text-sm mb-2 uppercase tracking-wider text-[#233e37]" style={{ fontFamily: 'cursive' }}>
                  Pincode*
                </label>
                <input
                  type="text"
                  value={orderData.pincode}
                  onChange={(event) => updateOrderData({ pincode: event.target.value })}
                  className="w-full border border-gray-300 rounded-xl px-4 py-2 focus:border-[#1a4d3f] focus:outline-none shadow-sm"
                  style={{ fontFamily: 'cursive' }}
                />
              </div>

              <div>
                <label className="block text-sm mb-2 uppercase tracking-wider text-[#233e37]" style={{ fontFamily: 'cursive' }}>
                  Address*
                </label>
                <textarea
                  value={orderData.address}
                  onChange={(event) => updateOrderData({ address: event.target.value })}
                  className="w-full border border-gray-300 rounded-2xl px-4 py-2 focus:border-[#1a4d3f] focus:outline-none shadow-sm min-h-[90px]"
                  style={{ fontFamily: 'cursive' }}
                />
              </div>

              <div className="flex items-center gap-3 text-sm text-[#1a4d3f]" style={{ fontFamily: 'cursive' }}>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={orderData.shippingSameAsBilling}
                    onChange={(event) => updateOrderData({ shippingSameAsBilling: event.target.checked })}
                    className="w-4 h-4 accent-[#1a4d3f]"
                  />
                  Shipping address same as billing
                </label>
              </div>

              <div>
                <p className="block text-sm mb-3 uppercase tracking-wider text-[#233e37]" style={{ fontFamily: 'cursive' }}>
                  Payment Method*
                </p>
                <div className="flex flex-col sm:flex-row gap-4">
                  {[
                    { value: 'COD' as const, label: 'Cash on Delivery (COD)' },
                    { value: 'ONLINE' as const, label: 'Online Payment' },
                  ].map(({ value, label }) => (
                    <label
                      key={value}
                      className={`flex items-center gap-2 flex-1 rounded-2xl border px-4 py-3 text-sm cursor-pointer transition ${
                        orderData.paymentMethod === value
                          ? 'border-[#1a4d3f] bg-[#eaf5ef]'
                          : 'border-gray-300 hover:border-gray-400'
                      }`}
                      style={{ fontFamily: 'cursive' }}
                    >
                      <input
                        type="radio"
                        name="paymentMethod"
                        value={value}
                        checked={orderData.paymentMethod === value}
                        onChange={() => updateOrderData({ paymentMethod: value })}
                        className="h-4 w-4 accent-[#1a4d3f]"
                      />
                      {label}
                    </label>
                  ))}
                </div>
              </div>

              {!orderData.shippingSameAsBilling && (
                <div className="rounded-2xl border border-[#d7e3db] bg-[#fcfdfc] p-4 space-y-4">
                  <p className="text-xl font-semibold" style={{ fontFamily: 'cursive', color: '#233e37' }}>
                    Shipping Address:
                  </p>

                  <div className="space-y-4">
                    {[
                      {
                        label: 'Full Name*',
                        value: orderData.shippingFullName,
                        onChange: (value: string) => updateOrderData({ shippingFullName: value }),
                      },
                      {
                        label: 'Phone Number*',
                        value: orderData.shippingPhone,
                        onChange: (value: string) => updateOrderData({ shippingPhone: value }),
                      },
                    ].map(({ label, value, onChange }) => (
                      <div key={label}>
                        <label className="block text-sm mb-2 uppercase tracking-wider text-[#233e37]" style={{ fontFamily: 'cursive' }}>
                          {label}
                        </label>
                        <input
                          type="text"
                          value={value}
                          onChange={(event) => onChange(event.target.value)}
                          className="w-full border border-gray-300 rounded-xl px-4 py-2 focus:border-[#1a4d3f] focus:outline-none shadow-sm"
                          style={{ fontFamily: 'cursive' }}
                        />
                      </div>
                    ))}

                    <div>
                      <label className="block text-sm mb-2 uppercase tracking-wider text-[#233e37]" style={{ fontFamily: 'cursive' }}>
                        Email*
                      </label>
                      <input
                        type="email"
                        value={orderData.shippingEmail}
                        onChange={(event) => updateOrderData({ shippingEmail: event.target.value })}
                        className="w-full border border-gray-300 rounded-xl px-4 py-2 focus:border-[#1a4d3f] focus:outline-none shadow-sm"
                        style={{ fontFamily: 'cursive' }}
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      {[
                        {
                          label: 'City*',
                          value: orderData.shippingCity,
                          onChange: (value: string) => updateOrderData({ shippingCity: value }),
                        },
                        {
                          label: 'State*',
                          value: orderData.shippingState,
                          onChange: (value: string) => updateOrderData({ shippingState: value }),
                        },
                      ].map(({ label, value, onChange }) => (
                        <div key={label}>
                          <label className="block text-sm mb-2 uppercase tracking-wider text-[#233e37]" style={{ fontFamily: 'cursive' }}>
                            {label}
                          </label>
                          <input
                            type="text"
                            value={value}
                            onChange={(event) => onChange(event.target.value)}
                            className="w-full border border-gray-300 rounded-xl px-4 py-2 focus:border-[#1a4d3f] focus:outline-none shadow-sm"
                            style={{ fontFamily: 'cursive' }}
                          />
                        </div>
                      ))}
                    </div>

                    <div>
                      <label className="block text-sm mb-2 uppercase tracking-wider text-[#233e37]" style={{ fontFamily: 'cursive' }}>
                        Pincode*
                      </label>
                      <input
                        type="text"
                        value={orderData.shippingPincode}
                        onChange={(event) => updateOrderData({ shippingPincode: event.target.value })}
                        className="w-full border border-gray-300 rounded-xl px-4 py-2 focus:border-[#1a4d3f] focus:outline-none shadow-sm"
                        style={{ fontFamily: 'cursive' }}
                      />
                    </div>

                    <div>
                      <label className="block text-sm mb-2 uppercase tracking-wider text-[#233e37]" style={{ fontFamily: 'cursive' }}>
                        Address*
                      </label>
                      <textarea
                        value={orderData.shippingAddress}
                        onChange={(event) => updateOrderData({ shippingAddress: event.target.value })}
                        className="w-full border border-gray-300 rounded-2xl px-4 py-2 focus:border-[#1a4d3f] focus:outline-none shadow-sm min-h-[90px]"
                        style={{ fontFamily: 'cursive' }}
                      />
                    </div>
                  </div>
                </div>
              )}

              <div className="rounded-2xl border border-[#d7e3db] bg-[#f5f1e8] p-4 text-sm text-[#1a4d3f] space-y-1" style={{ fontFamily: 'cursive' }}>
                <p>
                  Price for {selectedPages} pages:{' '}
                  <span className="font-semibold">{formatCurrency(estimatedAmount)}</span>
                </p>
                <p>
                  Upload between {imageRequirement.min} and {imageRequirement.max} images.
                </p>
              </div>
            </div>
          </div>
        </div>

        <div className="space-y-6">
          <div className="rounded-3xl border border-[#d7e3db] shadow-sm overflow-hidden bg-white">
            <div className="bg-[#0f3a2b] px-6 py-3 text-white font-semibold text-lg">Customer Details</div>
            <div className="px-6 py-6 space-y-3 text-sm text-[#1b4036]" style={{ fontFamily: 'cursive' }}>
              {summaryFields.map(({ label, value }) => (
                <div key={label} className="flex justify-between">
                  <span className="font-semibold">{label}:</span>
                  <span className="text-[#394a45]">{value}</span>
                </div>
              ))}
              <hr className="border-dashed border-[#d3e1d5]" />
              <div>
                <p className="text-base font-semibold mb-2">Description:</p>
                <p className="text-sm leading-relaxed text-[#2f4c40] max-h-48 overflow-y-auto whitespace-pre-wrap break-words">
                  {descriptionText}
                </p>
              </div>
            </div>
          </div>

          <div className="rounded-3xl border border-[#d7e3db] shadow-sm overflow-hidden bg-white">
            <div className="bg-[#0f3a2b] px-6 py-3 text-white font-semibold text-lg">Uploaded Photos</div>
            <div className="px-6 py-5">
              {photosToShow.length === 0 ? (
                <p className="text-sm text-[#365842]" style={{ fontFamily: 'cursive' }}>
                  Upload photos earlier in the flow to see them here once they are ready.
                </p>
              ) : (
                <div className="grid grid-cols-3 gap-3">
                  {photosToShow.map((photo) => (
                    <div
                      key={photo.id}
                      className="w-full aspect-square rounded-2xl border border-[#d7e3db] bg-[#f6f6f6] overflow-hidden"
                    >
                      <img
                        src={photo.url}
                        alt={photo.originalFileName ?? 'Uploaded photo'}
                        className="h-full w-full object-cover"
                      />
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {orderData.paymentMethod === 'ONLINE' && (
        <p className="mt-6 text-sm text-[#1a4d3a]" style={{ fontFamily: 'cursive' }}>
          Total payable via Razorpay: {formatCurrency(estimatedAmount)}.
        </p>
      )}

      {errorMessage && (
        <p className="mt-6 text-sm text-red-500" style={{ fontFamily: 'cursive' }}>
          {errorMessage}
        </p>
      )}

      {paymentError && (
        <p className="mt-2 text-sm text-red-500" style={{ fontFamily: 'cursive' }}>
          {paymentError}
        </p>
      )}

      <div className="flex flex-col sm:flex-row justify-between gap-4 mt-8">
        <button
          type="button"
          onClick={onBack}
          className="px-6 sm:px-8 py-3 bg-gray-800 text-white rounded-full hover:bg-gray-900 transition-colors"
          style={{ fontFamily: 'cursive' }}
        >
          Back
        </button>
        <button
          type="button"
          onClick={handleSubmit}
          disabled={!canProceed || isSubmitting}
          className="px-6 sm:px-8 py-3 bg-[#1a4d3f] text-white rounded-full hover:bg-[#2a5d4f] transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          style={{ fontFamily: 'cursive' }}
        >
          {submitLabel}
        </button>
      </div>
    </section>
  );
}

export default Step7;
