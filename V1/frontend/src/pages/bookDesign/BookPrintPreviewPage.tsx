import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import BookPrintPreview from './components/BookPrintPreview';
import type { BookSnapshot } from './types';
import { ordersBaseUrl } from '../dashboardHelpers';

type OrderRecord = Record<string, unknown>;

const safeParseObject = (value: unknown): Record<string, unknown> | null => {
  if (!value) {
    return null;
  }
  if (typeof value === 'object') {
    return value as Record<string, unknown>;
  }
  if (typeof value === 'string') {
    try {
      return JSON.parse(value) as Record<string, unknown>;
    } catch {
      return null;
    }
  }
  return null;
};

const extractSnapshotFromOrder = (order: OrderRecord): BookSnapshot | null => {
  const notes = safeParseObject(order.notes);
  if (notes?.snapshot && typeof notes.snapshot === 'object') {
    return notes.snapshot as BookSnapshot;
  }

  const metadata = safeParseObject(order.metadata);
  if (metadata?.snapshot && typeof metadata.snapshot === 'object') {
    return metadata.snapshot as BookSnapshot;
  }

  if (order.snapshot && typeof order.snapshot === 'object') {
    return order.snapshot as BookSnapshot;
  }

  const itemsJsonCandidate = order.items_json ?? order.itemsJson ?? null;
  const parsedItemsJson = safeParseObject(itemsJsonCandidate);
  if (parsedItemsJson) {
    return parsedItemsJson as BookSnapshot;
  }

  return null;
};

const fetchOrderById = async (orderId: string, signal: AbortSignal): Promise<OrderRecord> => {
  if (!ordersBaseUrl) {
    throw new Error('Orders endpoint is not configured');
  }
  const response = await fetch(`${ordersBaseUrl}/${encodeURIComponent(orderId)}`, { signal });
  if (!response.ok) {
    throw new Error(response.status === 404 ? 'Order not found' : 'Unable to load order data');
  }
  return (await response.json()) as OrderRecord;
};

const fetchLatestOrderForUser = async (userId: string, signal: AbortSignal): Promise<OrderRecord | null> => {
  if (!ordersBaseUrl) {
    throw new Error('Orders endpoint is not configured');
  }
  const query = new URLSearchParams({ userId, limit: '1' });
  const response = await fetch(`${ordersBaseUrl}?${query.toString()}`, { signal });
  if (!response.ok) {
    throw new Error('Unable to load orders for this account');
  }
  const data = (await response.json()) as OrderRecord[];
  return data[0] ?? null;
};

const formatOrderLabel = (order: OrderRecord): string => {
  const orderNumber = order.order_number ?? order.orderNumber;
  if (typeof orderNumber === 'string' && orderNumber.trim()) {
    return orderNumber.trim();
  }
  if (typeof orderNumber === 'number') {
    return String(orderNumber);
  }
  if (order.id) {
    return String(order.id);
  }
  return 'Storybook order';
};

export function BookPrintPreviewPage() {
  const [searchParams] = useSearchParams();
  const [snapshot, setSnapshot] = useState<BookSnapshot | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [orderLabel, setOrderLabel] = useState<string | null>(null);

  const orderIdParam = searchParams.get('orderId')?.trim() || '';
  const userIdParam = searchParams.get('userId')?.trim() || '';

  useEffect(() => {
    const hasIdentifier = Boolean(orderIdParam || userIdParam);
    if (!hasIdentifier) {
      setSnapshot(null);
      setOrderLabel(null);
      setError('Add ?orderId=123 or ?userId=456 to the URL to view a stored preview.');
      setLoading(false);
      return;
    }

    let active = true;
    const controller = new AbortController();
    setLoading(true);
    setError(null);
    setSnapshot(null);
    setOrderLabel(null);

    const loadPreview = async () => {
      try {
        const order =
          orderIdParam && orderIdParam.length
            ? await fetchOrderById(orderIdParam, controller.signal)
            : await fetchLatestOrderForUser(userIdParam, controller.signal);
        if (!order) {
          throw new Error('No orders found for the supplied identifier.');
        }
        const extracted = extractSnapshotFromOrder(order);
        if (!extracted) {
          throw new Error('Design snapshot missing for this order.');
        }
        if (!active) {
          return;
        }
        setSnapshot(extracted);
        setOrderLabel(formatOrderLabel(order));
      } catch (fetchError) {
        if (!active) {
          return;
        }
        if ((fetchError as Error).name === 'AbortError') {
          return;
        }
        const message =
          fetchError instanceof Error ? fetchError.message : 'Unable to load preview data.';
        setError(message);
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    void loadPreview();
    return () => {
      active = false;
      controller.abort();
    };
  }, [orderIdParam, userIdParam, ordersBaseUrl]);

  const handlePrint = () => {
    if (typeof window === 'undefined') {
      return;
    }
    window.print();
  };

  return (
    <main className="min-h-screen bg-[#f5f3ee] py-10 px-4 sm:px-8">
      <div className="mx-auto max-w-5xl space-y-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-semibold text-[#0f3a2b]">Printable Book Preview</h1>
            {orderLabel && (
              <p className="text-sm text-gray-600">Order reference: {orderLabel}</p>
            )}
          </div>
          <button
            type="button"
            onClick={handlePrint}
            disabled={!snapshot || loading}
            className="inline-flex items-center justify-center rounded-full bg-[#0f3a2b] px-5 py-2 text-sm font-semibold uppercase tracking-[0.25em] text-white transition hover:bg-[#132f26] disabled:opacity-60 disabled:cursor-not-allowed"
          >
            Print Book
          </button>
        </div>

        <div className="space-y-3 rounded-3xl border border-dashed border-[#cdd7cc] bg-white/80 p-5 shadow-sm">
          {loading && (
            <p className="text-sm text-[#1f3b2c]">Loading preview content…</p>
          )}
          {error && (
            <p className="text-sm text-red-600">
              {error}
            </p>
          )}
          {!loading && !snapshot && !error && (
            <p className="text-sm text-gray-700">
              Fetching the most recent design data…
            </p>
          )}
        </div>

        {snapshot && (
          <div className="flex justify-center">
            <BookPrintPreview snapshot={snapshot} />
          </div>
        )}
      </div>
    </main>
  );
}

export default BookPrintPreviewPage;
