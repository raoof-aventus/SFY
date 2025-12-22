import { resolveApiUrl } from '../utils/apiBase';

export type CouponRecord = {
  id: number | string;
  code: string;
  discount_type: 'amount' | 'percentage' | string;
  discount_value: number;
  status: string;
  usage_limit?: number | null;
  valid_to?: string | null;
};

export type CouponValidationResponse = CouponRecord & {
  valid_from?: string | null;
  usage_count?: number;
};

type CouponFilters = {
  code?: string;
  status?: string;
};

export async function getCoupons(filters?: CouponFilters): Promise<CouponRecord[]> {
  const url = new URL(resolveApiUrl('/api/marketing/coupons'));
  if (filters?.code) {
    url.searchParams.set('code', filters.code);
  }
  if (filters?.status) {
    url.searchParams.set('status', filters.status);
  }

  const response = await fetch(url.toString(), { credentials: 'include' });
  if (!response.ok) {
    const errorBody = await response.text();
    throw new Error(errorBody || 'Failed to load coupons');
  }

  return (await response.json()) as CouponRecord[];
}

type ValidateCouponPayload = {
  code: string;
  userId: number | string;
};

export async function validateCoupon(payload: ValidateCouponPayload): Promise<CouponValidationResponse> {
  const url = resolveApiUrl('/api/marketing/coupons/validate');
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',
    body: JSON.stringify(payload),
  });
  if (!response.ok) {
    const errorBody = await response.text();
    let message = errorBody || 'Failed to validate coupon';
    try {
      const parsed = JSON.parse(errorBody);
      if (parsed?.message) {
        message = parsed.message;
      }
    } catch {
      /* ignore parse errors */
    }
    throw new Error(message);
  }

  return (await response.json()) as CouponValidationResponse;
}
