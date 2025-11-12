import { useState } from 'react';
import type { SupabaseClient } from '@supabase/supabase-js';
import { supabase } from '../../../lib/supabase';
import { OrderData } from '../types';

type Step7Props = {
  orderData: OrderData;
  updateOrderData: (data: Partial<OrderData>) => void;
  onBack: () => void;
};

const isSupabaseConfigured = (client: SupabaseClient | null): client is SupabaseClient => Boolean(client);

export function Step7({ orderData, updateOrderData, onBack }: Step7Props) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [orderPlaced, setOrderPlaced] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const canProceed =
    orderData.fullName.trim() &&
    orderData.phone.trim() &&
    orderData.email.trim() &&
    orderData.city.trim() &&
    orderData.state.trim() &&
    orderData.pincode.trim() &&
    orderData.address.trim() &&
    orderData.paymentMethod;

  

  const handleSubmit = async () => {
    if (!canProceed || isSubmitting) {
      return;
    }

    if (!isSupabaseConfigured(supabase)) {
      setErrorMessage('Ordering service is not configured. Please contact support.');
      return;
    }

    setIsSubmitting(true);
    setErrorMessage(null);

    try {
      const { data: order, error } = await supabase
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

      if (order) {
        setOrderPlaced(true);
      }
    } catch (error) {
      console.error('Error placing order:', error);
      setErrorMessage('Failed to place the order. Please try again shortly.');
    } finally {
      setIsSubmitting(false);
    }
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

  return (
    <section className="bg-white rounded-2xl shadow-xl p-6 sm:p-8 max-w-5xl w-full">
      <h2 className="text-3xl sm:text-4xl mb-8" style={{ fontFamily: 'cursive' }}>
        Step 7: Customer Details
      </h2>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div>
          <h3 className="text-2xl mb-4" style={{ fontFamily: 'cursive' }}>
            Billing Address
          </h3>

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
                <label className="block text-sm mb-2" style={{ fontFamily: 'cursive' }}>
                  {label}
                </label>
                <input
                  type="text"
                  value={value}
                  onChange={(event) => onChange(event.target.value)}
                  className="w-full border-2 border-gray-300 rounded-xl px-4 py-2 focus:border-[#1a4d3f] focus:outline-none"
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
                  <label className="block text-sm mb-2" style={{ fontFamily: 'cursive' }}>
                    {label}
                  </label>
                  <input
                    type="text"
                    value={value}
                    onChange={(event) => onChange(event.target.value)}
                    className="w-full border-2 border-gray-300 rounded-xl px-4 py-2 focus:border-[#1a4d3f] focus:outline-none"
                    style={{ fontFamily: 'cursive' }}
                  />
                </div>
              ))}
            </div>

            <div>
              <label className="block text-sm mb-2" style={{ fontFamily: 'cursive' }}>
                Pincode*
              </label>
              <input
                type="text"
                value={orderData.pincode}
                onChange={(event) => updateOrderData({ pincode: event.target.value })}
                className="w-full border-2 border-gray-300 rounded-xl px-4 py-2 focus:border-[#1a4d3f] focus:outline-none"
                style={{ fontFamily: 'cursive' }}
              />
            </div>

            <div>
              <label className="block text-sm mb-2" style={{ fontFamily: 'cursive' }}>
                Address*
              </label>
              <textarea
                value={orderData.address}
                onChange={(event) => updateOrderData({ address: event.target.value })}
                className="w-full border-2 border-gray-300 rounded-xl px-4 py-2 focus:border-[#1a4d3f] focus:outline-none min-h-24"
                style={{ fontFamily: 'cursive' }}
              />
            </div>

            <div>
              <label className="flex items-center gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={orderData.shippingSameAsBilling}
                  onChange={(event) => updateOrderData({ shippingSameAsBilling: event.target.checked })}
                  className="w-4 h-4 accent-[#1a4d3f]"
                />
                <span className="text-sm" style={{ fontFamily: 'cursive' }}>
                  Shipping Address same as Billing
                </span>
              </label>
            </div>

            <div>
              <label className="block text-sm mb-2" style={{ fontFamily: 'cursive' }}>
                Payment Method*
              </label>
              <div className="flex flex-col sm:flex-row gap-4">
                {[
                  { value: 'COD' as const, label: 'Cash On Delivery' },
                  { value: 'ONLINE' as const, label: 'Online Payment' },
                ].map(({ value, label }) => (
                  <button
                    key={value}
                    type="button"
                    onClick={() => updateOrderData({ paymentMethod: value })}
                    className={`flex-1 border-2 rounded-xl px-4 py-3 transition-all ${
                      orderData.paymentMethod === value ? 'border-[#1a4d3f] bg-[#1a4d3f]/5' : 'border-gray-300 hover:border-gray-400'
                    }`}
                    style={{ fontFamily: 'cursive' }}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        
      </div>

      {errorMessage && (
        <p className="mt-6 text-sm text-red-500" style={{ fontFamily: 'cursive' }}>
          {errorMessage}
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
          {isSubmitting ? 'Placing Order…' : 'Order Now'}
        </button>
      </div>
    </section>
  );
}

export default Step7;
