import type { OrderData, PaymentMethod } from '../pages/bookDesign/types';
import type { SerializableAsset } from '../types/media';

export const ORDER_RECEIPT_HISTORY_KEY = 'stories-order-receipts';

const isBrowser = () => typeof window !== 'undefined' && typeof localStorage !== 'undefined';

export type OrderDataReceiptSnapshot = Omit<OrderData, 'photos'> & {
  photosCount: number;
  photos?: SerializableAsset[];
};

export type OrderReceipt<T = OrderDataReceiptSnapshot> = {
  orderId: number | string;
  amount: number;
  paymentMethod: PaymentMethod | '';
  transactionId?: string;
  paymentOrderId?: string;
  customerName: string;
  mobile: string;
  email?: string;
  address: string;
  createdAt: string;
  orders: T;
};

export const loadOrderReceipts = (): OrderReceipt[] => {
  if (!isBrowser()) {
    return [];
  }
  const stored = localStorage.getItem(ORDER_RECEIPT_HISTORY_KEY);
  if (!stored) {
    return [];
  }
  try {
    const parsed = JSON.parse(stored);
    return Array.isArray(parsed) ? parsed : [];
  } catch (error) {
    console.warn('Unable to parse stored order receipts', error);
    return [];
  }
};

export const appendOrderReceipt = <T>(receipt: OrderReceipt<T>) => {
  if (!isBrowser()) {
    return;
  }
  try {
    const existing = loadOrderReceipts();
    const next = [receipt, ...existing].slice(0, 10);
    localStorage.setItem(ORDER_RECEIPT_HISTORY_KEY, JSON.stringify(next));
  } catch (error) {
    console.error('Unable to persist order receipt', error);
  }
};

export const clearOrderReceipts = () => {
  if (!isBrowser()) {
    return;
  }
  localStorage.removeItem(ORDER_RECEIPT_HISTORY_KEY);
};
