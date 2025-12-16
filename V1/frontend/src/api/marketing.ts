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
