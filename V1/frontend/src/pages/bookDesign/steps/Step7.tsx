import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import type { SupabaseClient } from '@supabase/supabase-js';
import { supabase } from '../../../lib/supabase';
import { resolveApiUrl } from '../../../utils/apiBase';
import { appendOrderReceipt, type OrderDataReceiptSnapshot } from '../../../utils/orderReceipt';
import { loadUserSession, type StoredUserSession } from '../../../utils/userSession';
import { userProfileBaseUrl } from '../../dashboardHelpers';
import { OrderData, PaymentMethod, UpdateOrderDataFn } from '../types';
import type { OccasionAnswersSnapshot } from '../../../utils/designFlowAnswers';
import type { RazorpaySuccessResponse } from '../../../types/razorpay';
import { validateCoupon } from '../../../api/marketing';
import { serializeAsset } from '../../../types/media';

type Step7Props = {
  orderData: OrderData;
  updateOrderData: UpdateOrderDataFn;
  onBack: () => void;
  onNavigateHome?: () => void;
  questionnaireAnswers?: OccasionAnswersSnapshot | null;
  onClearQuestionnaireAnswers?: () => void;
  logActivity?: (action: string, metadata?: Record<string, unknown>) => void;
};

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
  paymentMethod?: PaymentMethod | '';
  questionnaireAnswers?: OccasionAnswersSnapshot['answers'] | null;
};

type PromoMessageTone = 'info' | 'success' | 'error';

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
  20: 2999,
  25: 3499,
  30: 3799,
};

const AVAILABLE_PAGE_OPTIONS = Object.keys(PAGE_PRICE_MAP)
  .map(Number)
  .sort((a, b) => a - b);
const ADDITIONAL_PAGE_PRICE = 60;
const FIRST_ORDER_PROMO_CODE = 'FIRSTUSER10';

const IMAGE_RANGE_MAP: Record<number, { min: number; max: number }> = {
  20: { min: 20, max: 30 },
  25: { min: 25, max: 35 },
  30: { min: 30, max: 40 },
};

const calculateBookPrice = (pages: number) => {
  const minimumPages = AVAILABLE_PAGE_OPTIONS[0] ?? 20;
  const normalizedPages = Math.max(pages, minimumPages);
  const basePages = AVAILABLE_PAGE_OPTIONS.reduce((matched, current) => {
    if (current <= normalizedPages) {
      return current;
    }
    return matched;
  }, minimumPages);
  const basePrice = PAGE_PRICE_MAP[basePages] ?? PAGE_PRICE_MAP[minimumPages];
  const extraPages = Math.max(0, normalizedPages - basePages);
  return basePrice + extraPages * ADDITIONAL_PAGE_PRICE;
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

export function Step7({
  orderData,
  updateOrderData,
  onBack,
  questionnaireAnswers,
  onClearQuestionnaireAnswers,
  logActivity,
}: Step7Props) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [orderPlaced, setOrderPlaced] = useState(false);
  const [createdOrderNumber, setCreatedOrderNumber] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [paymentError, setPaymentError] = useState<string | null>(null);
  const [promoCode, setPromoCode] = useState('');
  const [appliedPromo, setAppliedPromo] = useState<{ id: number | string; code: string; savings: number } | null>(null);
  const [promoMessage, setPromoMessage] = useState<string | null>(null);
  const [promoMessageTone, setPromoMessageTone] = useState<PromoMessageTone>('info');
  const [isApplyingPromo, setIsApplyingPromo] = useState(false);
  const hasInitializedShippingRef = useRef(false);
  const profilePrefillRef = useRef(false);
  const navigate = useNavigate();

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

  useEffect(() => {
    if (profilePrefillRef.current || !userProfileBaseUrl) {
      return undefined;
    }
    const session = loadUserSession();
    if (!session?.id) {
      return undefined;
    }
    const controller = new AbortController();
    const preloadProfile = async () => {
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
        const profileName = profile.name?.trim() ?? '';
        const profileCity = profile.city ?? '';
        const profilePincode = profile.pincode ?? '';
        const profileAddress = profile.address ?? '';
        const profileEmail = profile.email_id ?? '';
        const profilePhone = profile.mobile_no ?? '';
        updateOrderData((previous) => ({
          fullName: profileName || previous.fullName,
          email: profileEmail || previous.email,
          phone: profilePhone || previous.phone,
          city: profileCity || previous.city,
          pincode: profilePincode || previous.pincode,
          address: profileAddress || previous.address,
          shippingFullName: previous.shippingFullName || profileName,
          shippingPhone: previous.shippingPhone || profilePhone || previous.phone,
          shippingEmail: previous.shippingEmail || profileEmail || previous.email,
          shippingCity: previous.shippingCity || profileCity || previous.city,
          shippingPincode: previous.shippingPincode || profilePincode || previous.pincode,
          shippingAddress: previous.shippingAddress || profileAddress || previous.address,
          shippingSameAsBilling: true,
        }));
        profilePrefillRef.current = true;
      } catch (error) {
        if (controller.signal.aborted) {
          return;
        }
        console.warn('Unable to preload customer profile for storybook checkout', error);
      }
    };
    preloadProfile();
    return () => controller.abort();
  }, [updateOrderData, userProfileBaseUrl]);

  const selectedPages = orderData.pages ?? 20;
  const subtotalAmount = useMemo(() => calculateBookPrice(selectedPages), [selectedPages]);
  const discountAmount = appliedPromo?.savings ?? 0;
  const payableAmount = Math.max(0, subtotalAmount - discountAmount);
  const imageRequirement = IMAGE_RANGE_MAP[selectedPages] ?? {
    min: Math.max(1, selectedPages),
    max: selectedPages + 10,
  };

  const handleApplyPromo = useCallback(async () => {
    const normalized = promoCode.trim().toUpperCase();
    logActivity?.('promo_attempted', { code: normalized || null });
    if (!normalized) {
      setAppliedPromo(null);
      setPromoMessage(`Enter promo code ${FIRST_ORDER_PROMO_CODE} to unlock 10% off your first storybook order.`);
      setPromoMessageTone('info');
      logActivity?.('promo_failed', { reason: 'missing_code' });
      return;
    }

    const session = loadUserSession();
    if (!session?.id) {
      setAppliedPromo(null);
      setPromoMessage('Log in to apply promo codes.');
      setPromoMessageTone('error');
      logActivity?.('promo_failed', { reason: 'missing_session', code: normalized });
      return;
    }

    setIsApplyingPromo(true);
    try {
      const coupon = await validateCoupon({ code: normalized, userId: Number(session.id) });
      const rawSavings =
        coupon.discount_type === 'percentage'
          ? Math.round(subtotalAmount * (coupon.discount_value / 100))
          : Number(coupon.discount_value ?? 0);
      const savings = Math.min(rawSavings, subtotalAmount);
      if (savings <= 0) {
        setAppliedPromo(null);
        setPromoMessage('This promo cannot be applied to your current order.');
        setPromoMessageTone('error');
        logActivity?.('promo_failed', { reason: 'zero_savings', code: normalized });
        return;
      }

      setAppliedPromo({ id: coupon.id, code: coupon.code, savings });
      setPromoMessage(`Promo applied! You save ${formatCurrency(savings)} on this order.`);
      setPromoMessageTone('success');
      logActivity?.('promo_applied', { code: coupon.code, savings });
    } catch (error) {
      setAppliedPromo(null);
      const errorMessage = error instanceof Error ? error.message : '';
      const normalizedMessage = errorMessage.toLowerCase();
      if (normalizedMessage.includes('already used')) {
        setPromoMessage('Promo code already used for your account.');
        setPromoMessageTone('error');
        logActivity?.('promo_failed', { reason: 'already_used', code: normalized });
      } else if (
        normalizedMessage.includes('not valid') ||
        normalizedMessage.includes('not found') ||
        normalizedMessage.includes('not active') ||
        normalizedMessage.includes('expired') ||
        normalizedMessage.includes('usage limit') ||
        normalizedMessage.includes('not valid yet')
      ) {
        setPromoMessage(`Promo code not valid. Use ${FIRST_ORDER_PROMO_CODE} for 10% off your first order.`);
        setPromoMessageTone('error');
        logActivity?.('promo_failed', { reason: 'invalid_code', code: normalized });
      } else {
        setPromoMessage('Unable to verify promo code right now. Please try again.');
        setPromoMessageTone('error');
        logActivity?.('promo_failed', { reason: 'coupon_service_error', code: normalized, error: errorMessage });
      }
    } finally {
      setIsApplyingPromo(false);
    }
  }, [logActivity, promoCode, subtotalAmount]);

  const persistOrderToBackend = useCallback(
    async (metadata: BackendOrderMetadata) => {
      if (!ordersApiBase) {
        return;
      }
      const session = loadUserSession();
      if (!session?.id) {
        return;
      }

      const shippingAddressText = metadata.shippingAddress || buildShippingAddress(orderData);
      const billingAddressText = [orderData.address, orderData.city, orderData.state, orderData.pincode]
        .filter(Boolean)
        .join(', ');
      const shippingContactName = orderData.shippingSameAsBilling
        ? orderData.fullName
        : orderData.shippingFullName || orderData.fullName;
      const shippingEmail = orderData.shippingSameAsBilling
        ? orderData.email
        : orderData.shippingEmail || orderData.email;
      const shippingPhone = orderData.shippingSameAsBilling ? orderData.phone : orderData.shippingPhone || orderData.phone;
      const discountValue = appliedPromo?.savings ?? 0;
      const snapshot = metadata.snapshot;
      const questionnairePayload = metadata.questionnaireAnswers ?? questionnaireAnswers?.answers ?? null;
      const couponMetadata = appliedPromo ? { couponId: appliedPromo.id, code: appliedPromo.code } : null;

      const payload = {
        userId: Number(session.id),
        orderNumber: metadata.orderNumber,
        amount: metadata.amount,
        currency: 'INR',
        paymentMethod: metadata.paymentMethod ?? orderData.paymentMethod,
        paymentId: metadata.paymentId,
        paymentOrderId: metadata.paymentOrderId,
        items: [
          {
            product_name: 'Personalized Storybook',
            quantity: 1,
            price: metadata.amount,
            metadata: {
              pages: orderData.pages,
              bookSize: orderData.bookSize,
              coverColor: orderData.coverColor,
              photosUploaded: orderData.photos.length,
              previewImage: orderData.photos[0]?.remoteUrl || orderData.photos[0]?.url || undefined,
            },
          },
        ],
        shippingAddress: shippingAddressText,
        billingAddress: billingAddressText,
        billingFullName: orderData.fullName,
        billingEmail: orderData.email,
        billingPhone: orderData.phone,
        shippingFullName: shippingContactName,
        shippingEmail,
        shippingPhone,
        shippingSameAsBilling: orderData.shippingSameAsBilling,
        discountAmount: discountValue,
        taxAmount: 0,
        itemsJson: snapshot,
        notes: {
          questionnaireAnswers: questionnairePayload,
          customerName: metadata.customerName,
          couponCode: couponMetadata?.code ?? null,
          couponId: couponMetadata?.couponId ?? null,
        },
        metadata: {
          snapshot,
          questionnaireAnswers: questionnairePayload,
          coupon: couponMetadata ?? undefined,
        },
      };

      try {
      const response = await fetch(`${ordersApiBase}/checkout`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (!response.ok) {
        const errorBody = await response.json().catch(() => null);
        console.warn('Unable to persist book order to backend', {
          status: response.status,
          body: errorBody,
        });
        return null;
      }
      try {
        return await response.json();
      } catch (parseError) {
        console.warn('Unable to parse book order from backend', parseError);
        return null;
      }
    } catch (error) {
      console.error('Failed to persist book order to backend', error);
      return null;
    }
    },
    [ordersApiBase, orderData, appliedPromo, questionnaireAnswers]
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
    async (
      createdRecord?: { id?: number | string; order_id?: number | string },
      paymentDetails?: PaymentDetails
    ) => {
    const { photos, ...restData } = orderData;
    const serializedPhotos = photos.map((photo) => serializeAsset(photo));
    const coverPhotoAsset = serializedPhotos[0] ?? null;
    const snapshot = {
      ...restData,
      photos: serializedPhotos,
      photosCount: serializedPhotos.length,
      coverPhoto: coverPhotoAsset,
    };
      const shippingAddress = buildShippingAddress(orderData);
      const temporaryOrderId = createdRecord?.id ?? createdRecord?.order_id ?? `local-${Date.now()}`;
      let backendOrder = null;
      try {
        backendOrder = await persistOrderToBackend({
          orderNumber: temporaryOrderId,
          amount: payableAmount,
          shippingAddress: shippingAddress || orderData.address,
          customerName: orderData.fullName,
          paymentId: paymentDetails?.transactionId,
          paymentOrderId: paymentDetails?.paymentOrderId,
          snapshot,
          paymentMethod: orderData.paymentMethod,
          questionnaireAnswers: questionnaireAnswers?.answers ?? null,
        });
      } catch (persistError) {
        console.error('Error persisting book order to backend', persistError);
      }
      const confirmedOrderNumber =
        backendOrder?.orderNumber ??
        backendOrder?.order_number ??
        backendOrder?.id ??
        temporaryOrderId;
      const receipt = {
        orderId: confirmedOrderNumber,
        amount: payableAmount,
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
      setCreatedOrderNumber(confirmedOrderNumber);
      logActivity?.('order_completed', {
        orderId: confirmedOrderNumber,
        amount: receipt.amount,
        paymentMethod: receipt.paymentMethod,
        paymentOrderId: receipt.paymentOrderId,
      });
      setOrderPlaced(true);
      onClearQuestionnaireAnswers?.();
    },
    [logActivity, orderData, payableAmount, onClearQuestionnaireAnswers, persistOrderToBackend, questionnaireAnswers]
  );

  useEffect(() => {
    if (!orderPlaced) {
      return;
    }
    const timer = window.setTimeout(() => {
      navigate('/dashboard/orders');
    }, 1500);
    return () => window.clearTimeout(timer);
  }, [navigate, orderPlaced]);

  const handlePayment = async () => {
    if (!razorpayKeyId) {
      setPaymentError('Razorpay key is not configured for this environment.');
      setIsSubmitting(false);
      logActivity?.('payment_failed', { reason: 'missing_key' });
      return;
    }

    const amountPaise = Math.max(1, Math.round(payableAmount * 100));
    const shippingAddress = buildShippingAddress(orderData);

      const notes: Record<string, string> = {
        email: orderData.email,
        phone: orderData.phone,
        shippingAddress,
        orderType: 'Storybook',
      };

      setPaymentError(null);
      logActivity?.('payment_attempt', { amount: payableAmount, paymentMethod: 'ONLINE' });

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
        theme: { color: '#133a27' },
        handler: async (payload: RazorpaySuccessResponse) => {
          try {
            const createdOrder = await placeSupabaseOrder();
            logActivity?.('payment_success', {
              paymentId: payload.razorpay_payment_id,
              paymentOrderId: payload.razorpay_order_id,
              amount: payableAmount,
            });
            await handleOrderSuccess(createdOrder, {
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
        logActivity?.('payment_failed', { reason: failureEvent?.error?.description });
        setIsSubmitting(false);
        setPaymentError(failureEvent?.error?.description || 'Payment failed. Please try again.');
      });

      razorpay.open();
    } catch (error) {
      logActivity?.('payment_failed', { reason: error instanceof Error ? error.message : 'unknown_error' });
      setIsSubmitting(false);
      setPaymentError(error instanceof Error ? error.message : 'Unable to start Razorpay checkout.');
    }
  };

  const handleSubmit = async () => {
    if (!canProceed || isSubmitting) {
      return;
    }

    logActivity?.('order_submission_attempt', {
      paymentMethod: orderData.paymentMethod,
      amount: payableAmount,
    });

    setErrorMessage(null);
    setPaymentError(null);
    setIsSubmitting(true);

    if (orderData.paymentMethod === 'COD') {
      try {
        const createdOrder = await placeSupabaseOrder();
        await handleOrderSuccess(createdOrder);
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
        <h2 className="text-3xl sm:text-4xl mb-6 text-green-600" style={{ fontFamily: "Kanit, sans-serif", fontSize:"16px",  textTransform: 'capitalize'}}>
          Thank you for your order
        </h2>
        <p className="text-lg mb-4" style={{ fontFamily: "Kanit, sans-serif", fontSize:"16px",  textTransform: 'capitalize'}}>
          We're emailing your order summary, preparing the Storybook layout for admin review, and redirecting you to your orders dashboard now.
        </p>
        <p className="text-xs text-[#6b7f7a]">
          Order #{createdOrderNumber ?? 'processing…'}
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

  const photosToShow = orderData.photos;
  const hasQuestionnaireAnswers = Boolean(questionnaireAnswers?.answers?.length);

  return (
    
      <div className="container">
        <div className="row align-items-start">
          <div className="col-12 col-md-6 order-md-1 order-2">
            <div className="rounded-3xl border mobile-mt-30 border-[#d7e3db] shadow-sm overflow-hidden bg-white w-100 h-100">
              <div className="bg-[#0f3a2b] px-6 py-3 text-white font-semibold text-lg"style={{fontFamily: "Kanit, sans-serif", fontSize:"16px"}}>Customer Details</div>
              <div className="px-6 py-7 space-y-6  padding-15-mobile">
                <div className="space-y-4">
                  <p className="text-xl font-semibold" style={{ fontFamily: "Kanit, sans-serif", fontSize:"16px" }}>
                    Billing Address:
                  </p>

               <div className="row">
  {[ 
    {
      label: 'Full Name*',
      value: orderData.fullName,
      onChange: (value: string) => updateOrderData({ fullName: value }),
      col: 'col-md-12'
    },
    {
      label: 'Email*',
      value: orderData.email,
      onChange: (value: string) => updateOrderData({ email: value }),
      col: 'col-md-6'
    },
    {
      label: 'Phone Number*',
      value: orderData.phone,
      onChange: (value: string) => updateOrderData({ phone: value }),
      col: 'col-md-6'
    },
  ].map(({ label, value, onChange, col }) => (
    <div key={label} className={`${col} mb-3`}>
      <label
        className="block text-sm mb-2 uppercase tracking-wider text-[#233e37]"
         style={{fontFamily: "Kanit, sans-serif", fontSize:"16px",  textTransform: 'capitalize'}}
      >
        {label}
      </label>

      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full border border-gray-300 rounded-xl px-4 py-2 
                   focus:border-[#1a4d3f] focus:outline-none shadow-sm"
         style={{fontFamily: "Kanit, sans-serif", fontSize:"16px",  textTransform: 'capitalize' }}
      />
    </div>
  ))}
</div>



                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4"style={{marginTop: '0px'}}>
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
                        <label className="block text-sm mb-2 uppercase tracking-wider text-[#233e37]" style={{fontFamily: "Kanit, sans-serif", fontSize:"16px",  textTransform: 'capitalize' }}>
                          {label}
                        </label>
                        <input
                          type="text"
                          value={value}
                          onChange={(event) => onChange(event.target.value)}
                          className="w-full border border-gray-300 rounded-xl px-4 py-2 focus:border-[#1a4d3f] focus:outline-none shadow-sm"
                          style={{fontFamily: "Kanit, sans-serif", fontSize:"16px",  textTransform: 'capitalize' }}
                        />
                      </div>
                    ))}
                  </div>

                  <div>
                    <label className="block text-sm mb-2 uppercase tracking-wider text-[#233e37]" style={{fontFamily: "Kanit, sans-serif", fontSize:"16px",  textTransform: 'capitalize' }}>
                      Pincode*
                    </label>
                    <input
                      type="text"
                      value={orderData.pincode}
                      onChange={(event) => updateOrderData({ pincode: event.target.value })}
                      className="w-full border border-gray-300 rounded-xl px-4 py-2 focus:border-[#1a4d3f] focus:outline-none shadow-sm"
                      style={{fontFamily: "Kanit, sans-serif", fontSize:"16px",  textTransform: 'capitalize' }}
                    />
                  </div>

                  <div>
                    <label className="block text-sm mb-2 uppercase tracking-wider text-[#233e37]" style={{fontFamily: "Kanit, sans-serif", fontSize:"16px",  textTransform: 'capitalize' }}>
                      Address*
                    </label>
                    <textarea
                      value={orderData.address}
                      onChange={(event) => updateOrderData({ address: event.target.value })}
                      className="w-full border border-gray-300 rounded-2xl px-4 py-2 focus:border-[#1a4d3f] focus:outline-none shadow-sm min-h-[90px]"
                      style={{ fontFamily: "Kanit, sans-serif", fontSize:"16px",  textTransform: 'capitalize'}}
                    />
                  </div>
                </div>

                <div className="flex items-center gap-3 text-sm text-[#1a4d3f]" style={{ fontFamily: "Kanit, sans-serif", fontSize:"16px",  textTransform: 'capitalize' }}>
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
                  <p className="block text-sm mb-3 uppercase tracking-wider text-[#233e37]" style={{ fontFamily: "Kanit, sans-serif", fontSize:"16px",  textTransform: 'capitalize' }}>
                    Payment Method*
                  </p>
                  <div className="flex flex-col sm:flex-row gap-4">
                    {[
                     // { value: 'COD' as const, label: 'Cash on Delivery (COD)' },
                      { value: 'ONLINE' as const, label: 'Online Payment' },
                    ].map(({ value, label }) => (
                      <label
                        key={value}
                        className={`flex items-center gap-2 flex-1 rounded-2xl border px-4 py-3 text-sm cursor-pointer transition ${
                          orderData.paymentMethod === value ? 'border-[#1a4d3f] bg-[#eaf5ef]' : 'border-gray-300 hover:border-gray-400'
                        }`}
                        style={{ fontFamily: "Kanit, sans-serif", fontSize:"16px",  textTransform: 'capitalize' }}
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
                    <p className="text-xl font-semibold" style={{fontFamily: "Kanit, sans-serif", fontSize:"16px",  textTransform: 'capitalize', color: '#233e37' }}>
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
                        {
                          label: 'Email*',
                          value: orderData.shippingEmail,
                          onChange: (value: string) => updateOrderData({ shippingEmail: value }),
                        },
                      ].map(({ label, value, onChange }) => (
                        <div key={label}>
                          <label className="block text-sm mb-2 uppercase tracking-wider text-[#233e37]" style={{ fontFamily: "Kanit, sans-serif", fontSize:"16px",  textTransform: 'capitalize' }}>
                            {label}
                          </label>
                          <input
                            type="text"
                            value={value}
                            onChange={(event) => onChange(event.target.value)}
                            className="w-full border border-gray-300 rounded-xl px-4 py-2 focus:border-[#1a4d3f] focus:outline-none shadow-sm"
                            style={{fontFamily: "Kanit, sans-serif", fontSize:"16px",  textTransform: 'capitalize' }}
                          />
                        </div>
                      ))}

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
                            <label className="block text-sm mb-2 uppercase tracking-wider text-[#233e37]" style={{ fontFamily: "Kanit, sans-serif", fontSize:"16px",  textTransform: 'capitalize'}}>
                              {label}
                            </label>
                            <input
                              type="text"
                              value={value}
                              onChange={(event) => onChange(event.target.value)}
                              className="w-full border border-gray-300 rounded-xl px-4 py-2 focus:border-[#1a4d3f] focus:outline-none shadow-sm"
                              style={{ fontFamily: "Kanit, sans-serif", fontSize:"16px",  textTransform: 'capitalize' }}
                            />
                          </div>
                        ))}
                      </div>

                      <div>
                        <label className="block text-sm mb-2 uppercase tracking-wider text-[#233e37]" style={{fontFamily: "Kanit, sans-serif", fontSize:"16px",  textTransform: 'capitalize' }}>
                          Pincode*
                        </label>
                        <input
                          type="text"
                          value={orderData.shippingPincode}
                          onChange={(event) => updateOrderData({ shippingPincode: event.target.value })}
                          className="w-full border border-gray-300 rounded-xl px-4 py-2 focus:border-[#1a4d3f] focus:outline-none shadow-sm"
                          style={{ fontFamily: "Kanit, sans-serif", fontSize:"16px",  textTransform: 'capitalize' }}
                        />
                      </div>

                      <div>
                        <label className="block text-sm mb-2 uppercase tracking-wider text-[#233e37]" style={{ fontFamily: "Kanit, sans-serif", fontSize:"16px",  textTransform: 'capitalize'}}>
                          Address*
                        </label>
                        <textarea
                          value={orderData.shippingAddress}
                          onChange={(event) => updateOrderData({ shippingAddress: event.target.value })}
                          className="w-full border border-gray-300 rounded-2xl px-4 py-2 focus:border-[#1a4d3f] focus:outline-none shadow-sm min-h-[90px]"
                          style={{ fontFamily: "Kanit, sans-serif", fontSize:"16px",  textTransform: 'capitalize'}}
                        />
                      </div>
                    </div>
                  </div>
                )}

                <div className="rounded-2xl border border-[#d7e3db] bg-[#f4efdc] p-4 text-sm text-[#1a4d3f] space-y-2" style={{ fontFamily: "Kanit, sans-serif", fontSize:"16px",  textTransform: 'capitalize'  }}>
                  <p>
                    Subtotal for {selectedPages} pages: <span className="font-semibold">{formatCurrency(subtotalAmount)}</span>
                  </p>
                  {discountAmount > 0 && appliedPromo ? (
                    <p className="promocodeContent">
                      {appliedPromo.code} applied:{' '}
                      <span className="font-semibold text-green-600">-{formatCurrency(discountAmount)}</span>
                    </p>
                  ) : (
                    <p className="promocodeContent"style={{fontFamily: "Kanit, sans-serif", fontSize:"16px",  textTransform: 'capitalize'  }}>Use promo code {FIRST_ORDER_PROMO_CODE} for 10% off your first storybook order.</p>
                  )}
                  <p className=''style={{fontFamily: "Kanit, sans-serif", fontSize:"16px",  textTransform: 'capitalize'  }}>
                    Payable today: <span className="font-semibold" style={{ fontFamily: "Kanit, sans-serif", fontSize:"16px",  textTransform: 'capitalize' }}>{formatCurrency(payableAmount)}</span>
                  </p>
                  
                  <div className="mt-3 flex flex-col gap-2 sm:flex-row">
                    <input
                      type="text"
                      value={promoCode}
                      onChange={(event) => setPromoCode(event.target.value)}
                      placeholder={FIRST_ORDER_PROMO_CODE}
                      className="flex-1 rounded-full border border-[#d7e3db] px-4 py-2 text-sm outline-none focus:border-[#1a4d3f]"
                    />
                    <button
                      type="button"
                      onClick={handleApplyPromo}
                      disabled={isApplyingPromo}
                      className={`rounded-full px-4 py-2 text-sm font-semibold text-white transition ${
                        isApplyingPromo ? 'bg-[#1a4d3f]/70 cursor-not-allowed' : 'bg-[#1a4d3f] hover:bg-[#2a5d4f]'
                      }`}style={{fontFamily: "Kanit, sans-serif", fontSize:"16px",  textTransform: 'capitalize' }}
                    >
                      {isApplyingPromo ? 'Checking...' : 'Apply'}
                    </button>
                  </div>
                  {promoMessage && (
                    <p
                      className={`text-xs ${
                        promoMessageTone === 'error'
                          ? 'text-red-600'
                          : promoMessageTone === 'success'
                          ? 'text-green-600'
                          : 'text-[#1a4d3f]'
                      }`}
                    >
                      {promoMessage}
                    </p>
                  )}
                
                </div>

                {orderData.paymentMethod === 'ONLINE' && (
                  <p className="text-sm text-[#133a27]" style={{fontFamily: "Kanit, sans-serif", fontSize:"16px",  textTransform: 'capitalize' }}>
                    Total payable via Razorpay: {formatCurrency(payableAmount)}.
                  </p>
                )}

                {errorMessage && (
                  <p className="text-sm text-red-500" style={{ fontFamily: "Kanit, sans-serif", fontSize:"16px",  textTransform: 'capitalize'}}>
                    {errorMessage}
                  </p>
                )}

                {paymentError && (
                  <p className="text-sm text-red-500" style={{ fontFamily: "Kanit, sans-serif", fontSize:"16px",  textTransform: 'capitalize' }}>
                    {paymentError}
                  </p>
                )}

                <div className="flex flex-col sm:flex-row justify-between gap-4 pt-2">
                  <button
                    type="button"
                    onClick={onBack}
                    className="px-6 sm:px-8 py-3 border border-gray-300 text-[#1a4d3f] rounded-full hover:bg-gray-50 transition-colors"
                    style={{ fontFamily: "Kanit, sans-serif", fontSize:"16px",  textTransform: 'capitalize' }}
                  >
                    Back
                  </button>
                  <button
                    type="button"
                    onClick={handleSubmit}
                    disabled={!canProceed || isSubmitting}
                    className="px-6 sm:px-8 py-3 bg-[#1a4d3f] text-white rounded-full hover:bg-[#2a5d4f] transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                    style={{ fontFamily: "Kanit, sans-serif", fontSize:"16px",  textTransform: 'capitalize'  }}
                  >
                    {submitLabel}
                  </button>
                </div>
              </div>
            </div>
          </div>

          <div className="col-12 col-md-6 order-md-2 order-1">
            <div className="w-100 ">
              <div className="rounded-3xl border border-[#d7e3db] shadow-sm overflow-hidden bg-white">
                <div className="bg-[#0f3a2b] px-6 py-3 text-white font-semibold text-lg"style={{fontFamily: "Kanit, sans-serif", fontSize:"16px"}}>Customer Details</div>
                <div className="px-6 py-6 space-y-4 text-sm text-[#1b4036]" style={{ fontFamily: '"Kanit", sans-serif', fontSize:"16px"  }}>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-2 truncate ">
                    {summaryFields.map(({ label, value }) => (
                      <div key={label} className="flex flex-col1 sm:flex-row sm:items-centers sm:gap-2">
                        <span className="font-semibold">{label}:</span>
                        <span className="text-[#394a45] texttt">{value}</span>
                      </div>
                    ))}
                  </div>
                  <hr className="border-dashed border-[#d3e1d5]" />
                  <div>
                    <p className="text-base font-semibold mb-2"style={{fontFamily: "Kanit, sans-serif", fontSize:"16px" }}>Description:</p>
                    <p className="text-sm leading-relaxed text-[#2f4c40] max-h-48 overflow-y-auto whitespace-pre-wrap break-words">
                      {descriptionText}
                    </p>
                  </div>
                </div>
               {hasQuestionnaireAnswers && (
                <div className="rounded-3xl border border-[#d7e3db] shadow-sm overflow-hidden">
                  <div className="bg-[#0f3a2b] px-6 py-3 text-white font-semibold text-lg">Review Your Answers</div>
                  <div className="px-6 py-6 space-y-4 text-sm text-[#1b4036]" style={{ fontFamily: "Kanit, sans-serif", fontSize:"16px"  }}>
                    {questionnaireAnswers?.answers.map((entry) => (
                      <div
                        key={entry.id}
                        className="rounded-2xl border border-[#e6efe4] bg-[#f9f7ee] px-4 py-3 shadow-sm"
                      >
                        <p className="text-base font-semibold text-[#0f3a2b]">{entry.question}</p>
                        <p className="mt-1 text-[#374d43]">{entry.answer?.trim() ? entry.answer : '—'}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )} 
              </div>
              

              <div className="rounded-3xl border border-[#d7e3db] shadow-sm overflow-hidden bg-white mt-4">
                <div className="bg-[#0f3a2b] px-6 py-3 text-white font-semibold text-lg"style={{fontFamily: "Kanit, sans-serif", fontSize:"16px" }}>Uploaded Photos</div>
                <div className="px-6 py-5 padding-15-mobile">
                  {photosToShow.length === 0 ? (
                    <p className="text-sm text-[#365842]" style={{ fontFamily: "Kanit, sans-serif", fontSize:"16px",  textTransform: 'capitalize' }}>
                      Upload photos earlier in the flow to see them here once they are ready.
                    </p>
                  ) : (
                    <div className="max-h-[420px] mobileHeight overflow-y-auto pr-1">
                      <div className="grid grid-cols-3 sm:grid-cols-3 lg:grid-cols-4 gap-3">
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
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    
  );

}

export default Step7;
