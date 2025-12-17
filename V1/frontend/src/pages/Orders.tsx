import { useEffect, useState } from 'react';
import { ArrowRight, Download, Eye, Loader2 } from 'lucide-react';
import useProtectedSession from '../hooks/useProtectedSession';
import { formatDate, ordersBaseUrl, parseItems, statusChipColor } from './dashboardHelpers';

const formatCurrencyValue = (value: number, currency?: string) =>
  new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: currency || 'INR',
    maximumFractionDigits: 0,
  }).format(Number(value || 0));

type DashboardPageProps = {
  onNavigateHome: () => void;
  onNavigateDashboard: () => void;
  onLogout?: () => void;
};

type OrderRecord = {
  id: number;
  userId: number;
  orderNumber: string;
  order_number?: string;
  status: string;
  totalAmount: number;
  total_amount?: number;
  currency: string;
  itemsJson?: string | null;
  items_json?: string | null;
  itemsCount?: number;
  items_count?: number;
  shippingAddress?: string | null;
  shipping_address?: string | null;
  notes?: string | null;
  invoiceReady?: boolean;
  invoice_ready?: boolean;
  invoiceNumber?: string;
  invoice_number?: string;
  awbNumber?: string | null;
  awb_number?: string | null;
  paymentType?: string | null;
  payment_type?: string | null;
  platformTagline?: string | null;
  platform_tagline?: string | null;
  createdAt: string;
  created_at?: string;
};

type InvoiceActionMode = 'view' | 'download';

const parseOrderNotes = (value?: string | null) => {
  if (!value) return null;
  try {
    return JSON.parse(value);
  } catch {
    return null;
  }
};

const buildTrackingUrl = (trackingId?: string | null, override?: string | null) => {
  if (override) {
    return override;
  }
  if (!trackingId) {
    return null;
  }
  return `https://www.google.com/search?q=${encodeURIComponent(trackingId)}`;
};

const getCourierInfo = (order: OrderRecord) => {
  const metadata = parseOrderNotes(order.notes);
  const courier = metadata?.courier || {};
  const courierName = courier.name || metadata?.courierName || null;
  const trackingId =
    courier.trackingId || courier.tracking || metadata?.trackingId || metadata?.tracking || null;
  const trackingUrl = courier.trackingUrl || metadata?.trackingUrl || buildTrackingUrl(trackingId, null);
  const estimatedDelivery = courier.estimatedDelivery || metadata?.estimatedDelivery || null;
  return { courierName, trackingId, trackingUrl, estimatedDelivery };
};

const getInvoiceReady = (order: OrderRecord) => Boolean(order.invoiceReady ?? order.invoice_ready ?? false);

const getItemsJson = (order: OrderRecord) => order.itemsJson ?? order.items_json ?? null;

const getAwbNumber = (order: OrderRecord) => {
  if (order.awbNumber || order.awb_number) {
    return order.awbNumber ?? order.awb_number ?? null;
  }
  const metadata = parseOrderNotes(order.notes);
  return metadata?.awbNumber || metadata?.awb || null;
};

const getPaymentLabel = (order: OrderRecord) => {
  const metadata = parseOrderNotes(order.notes);
  return (
    order.paymentType ??
    order.payment_type ??
    metadata?.paymentType ??
    metadata?.payment_type ??
    (getInvoiceReady(order) ? 'ONLINE' : 'PENDING')
  );
};

const getPlatformTagline = (order: OrderRecord) => order.platformTagline ?? order.platform_tagline ?? null;

const OrdersPage = ({ onNavigateHome, onNavigateDashboard, onLogout }: DashboardPageProps) => {
  const session = useProtectedSession(onNavigateHome);
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [isLoading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [invoiceStatus, setInvoiceStatus] = useState<{ orderId: number; mode: InvoiceActionMode } | null>(null);
  const [invoiceError, setInvoiceError] = useState<{ orderId: number; message: string } | null>(null);

  useEffect(() => {
    if (!session?.id) return;
    const controller = new AbortController();

    const fetchOrders = async () => {
      setLoading(true);
      setError(null);
      try {
        const response = await fetch(`${ordersBaseUrl}?userId=${session.id}`, { signal: controller.signal });
        if (!response.ok) {
          throw new Error('Unable to fetch your orders.');
        }
        const data = await response.json();
        setOrders(data);
      } catch (fetchError) {
        const isAbort =
          (fetchError instanceof DOMException && fetchError.name === 'AbortError') ||
          (fetchError instanceof Error && fetchError.name === 'AbortError');
        if (!isAbort) {
          setError(fetchError instanceof Error ? fetchError.message : 'Failed to load orders.');
        }
      } finally {
        setLoading(false);
      }
    };

    fetchOrders();
    return () => controller.abort();
  }, [session]);

  const isInvoiceLoading = (orderId: number, mode: InvoiceActionMode) =>
    invoiceStatus?.orderId === orderId && invoiceStatus.mode === mode;

  const handleInvoiceAction = async (order: OrderRecord, mode: InvoiceActionMode) => {
    if (!session?.id) return;
    if (!getInvoiceReady(order)) {
      setInvoiceError({ orderId: order.id, message: 'Invoice will be available after payment confirmation.' });
      return;
    }

    setInvoiceError(null);
    setInvoiceStatus({ orderId: order.id, mode });

    try {
      const response = await fetch(`${ordersBaseUrl}/${order.id}/invoice?userId=${session.id}`, {
        headers: { Accept: 'application/pdf' },
      });

      if (!response.ok) {
        let message = 'Unable to fetch invoice.';
        const contentType = response.headers.get('content-type') || '';
        if (contentType.includes('application/json')) {
          const payload = await response.json();
          message = payload?.message || message;
        } else {
          const text = await response.text();
          if (text) {
            message = text;
          }
        }
        throw new Error(message);
      }

      const blob = await response.blob();
      const blobUrl = URL.createObjectURL(blob);
      if (typeof window !== 'undefined' && typeof document !== 'undefined') {
        if (mode === 'view') {
          window.open(blobUrl, '_blank', 'noopener,noreferrer');
        } else {
          const link = document.createElement('a');
          link.href = blobUrl;
          link.download = `StoriesForYou-${order.orderNumber || order.id}.pdf`;
          document.body.appendChild(link);
          link.click();
          document.body.removeChild(link);
        }
      } else {
        throw new Error('Invoice download is only available inside the browser.');
      }
      setTimeout(() => URL.revokeObjectURL(blobUrl), 1000);
    } catch (invoiceFetchError) {
      setInvoiceError({
        orderId: order.id,
        message:
          invoiceFetchError instanceof Error ? invoiceFetchError.message : 'Unable to download invoice at the moment.',
      });
    } finally {
      setInvoiceStatus(null);
    }
  };

  if (!session) {
    return null;
  }

  return (
    <main className="bg-[#f4efdc] px-4 py-10 sm:px-6">
      <div className="mx-auto max-w-5xl space-y-6">
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-[#e2e7e4] pb-4">
          <div>
            <p className="text-sm uppercase tracking-wide text-[#6a6f89]">Orders</p>
            <h1 className="text-2xl font-semibold text-[#1a1b1f]">Your Orders</h1>
            <p className="text-sm text-[#6a6f89]">Track status, totals, and item counts for every order.</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onNavigateDashboard}
              className="rounded-full border border-[#d7e3db] px-4 py-2 text-sm font-semibold text-[#133a27] hover:bg-[#f4efdc]"
            >
              Dashboard
            </button>
            <button
              type="button"
              onClick={onNavigateHome}
              className="rounded-full border border-[#d7e3db] px-4 py-2 text-sm font-semibold text-[#133a27] hover:bg-[#f4efdc]"
            >
              Home
            </button>
            {onLogout && (
              <button
                type="button"
                onClick={onLogout}
                className="rounded-full border border-[#b9382d] px-4 py-2 text-sm font-semibold text-[#b9382d] hover:bg-[#fee2e2]"
              >
                Logout
              </button>
            )}
          </div>
        </header>

        <section className="space-y-4">
          {isLoading && <p className="text-sm text-[#5f6f65]">Loading orders...</p>}
          {error && <p className="text-sm text-[#b9382d]">{error}</p>}
          {!isLoading && !error && !orders.length && (
            <div className="rounded-3xl border border-[#e2e7e4] bg-white p-6 text-center text-sm text-[#6a6f89]">
              <p className="text-lg font-semibold text-[#1a1b1f]">You have not placed any orders yet.</p>
              <p className="mt-2">When you create an album, it will show up here.</p>
              <button
                type="button"
                onClick={onNavigateHome}
                className="mt-4 inline-flex items-center justify-center gap-2 rounded-full bg-[#133a27] px-6 py-2 text-sm font-semibold text-white shadow-lg hover:bg-[#123526]"
              >
                Start shopping
                <ArrowRight size={16} />
              </button>
            </div>
          )}
          {!isLoading && !error && orders.length > 0 && (
            <div className="space-y-4">
              {orders.map((order) => {
                const invoiceReady = getInvoiceReady(order);
                const awbNumber = getAwbNumber(order);
                const paymentLabel = getPaymentLabel(order);
                const platformTagline = getPlatformTagline(order);
                const courierInfo = getCourierInfo(order);
                const trackingLink = courierInfo.trackingUrl ?? buildTrackingUrl(courierInfo.trackingId);
                const parsedNotes = order.notes ? parseOrderNotes(order.notes) : null;
                const cancellationReason =
                  order.cancellationReason ??
                  order.cancellation_reason ??
                  parsedNotes?.cancellation?.reason ??
                  null;
                const refundAmount = order.refundAmount ?? order.refund_amount ?? parsedNotes?.refund?.amount ?? null;
                const refundStatus =
                  order.refundStatus ??
                  order.refund_status ??
                  parsedNotes?.refund?.status ??
                  null;
                const refundMethod =
                  order.refundMethod ?? order.refund_method ?? parsedNotes?.refund?.method ?? null;
                const refundExpected =
                  order.refundExpected ??
                  order.refund_expected ??
                  parsedNotes?.refund?.expected ??
                  null;
                const viewLoading = isInvoiceLoading(order.id, 'view');
                const downloadLoading = isInvoiceLoading(order.id, 'download');
                const invoiceErrorMessage = invoiceError?.orderId === order.id ? invoiceError.message : null;
                const createdDate = formatDate(order.createdAt || order.created_at || '');
                const reportedItemsCount =
                  typeof order.itemsCount === 'number'
                    ? order.itemsCount
                    : typeof order.items_count === 'number'
                    ? order.items_count
                    : undefined;
                const itemsLabel =
                  typeof reportedItemsCount === 'number'
                    ? `${reportedItemsCount} item${reportedItemsCount === 1 ? '' : 's'}`
                    : parseItems(getItemsJson(order));
                const totalFormatted = new Intl.NumberFormat('en-IN', {
                  style: 'currency',
                  currency: order.currency || 'INR',
                }).format(Number(order.totalAmount ?? order.total_amount ?? 0));

                return (
                  <article key={order.id} className="rounded-3xl border border-[#e2e7e4] bg-white p-6 shadow-sm">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <p className="text-sm uppercase tracking-wide text-[#6a6f89]">Order</p>
                        <p className="text-lg font-semibold text-[#1a1b1f]">
                          #{order.orderNumber || order.order_number}
                        </p>
                      </div>
                      <span
                        className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold ${
                          statusChipColor[order.status] || 'bg-gray-100 text-gray-700'
                        }`}
                      >
                        {order.status}
                      </span>
                    </div>
                    <div className="mt-4 grid grid-cols-1 gap-3 text-sm text-[#1a1b1f] sm:grid-cols-3">
                      <p>
                        <span className="text-[#6a6f89]">Placed on</span>
                        <br />
                        {createdDate}
                      </p>
                      <p>
                        <span className="text-[#6a6f89]">Items</span>
                        <br />
                        {itemsLabel}
                      </p>
                      <p>
                        <span className="text-[#6a6f89]">Total</span>
                        <br />
                        {totalFormatted}
                      </p>
                    </div>
                    {(awbNumber || paymentLabel) && (
                      <div className="mt-3 grid grid-cols-1 gap-3 text-sm text-[#1a1b1f] sm:grid-cols-2">
                        {awbNumber && (
                          <p>
                            <span className="text-[#6a6f89]">AWB Number</span>
                            <br />
                            {awbNumber}
                          </p>
                        )}
                        {paymentLabel && (
                          <p>
                            <span className="text-[#6a6f89]">Payment</span>
                            <br />
                            {paymentLabel}
                          </p>
                        )}
                      </div>
                    )}
                    {courierInfo.trackingId && (
                      <div className="mt-3 grid grid-cols-1 gap-3 text-sm text-[#1a1b1f] sm:grid-cols-2">
                        {courierInfo.courierName && (
                          <p>
                            <span className="text-[#6a6f89]">Courier</span>
                            <br />
                            {courierInfo.courierName}
                          </p>
                        )}
                        <p>
                          <span className="text-[#6a6f89]">Tracking ID</span>
                          <br />
                          {trackingLink ? (
                            <a
                              href={trackingLink}
                              target="_blank"
                              rel="noreferrer"
                              className="text-[#1a75ff] underline"
                            >
                              {courierInfo.trackingId}
                            </a>
                          ) : (
                            <span>{courierInfo.trackingId}</span>
                          )}
                        </p>
                      </div>
                    )}
                    {order.status === 'cancelled' && (
                      <div className="mt-3 rounded-2xl border border-dashed border-[#d7e7ec] bg-[#fff] p-4 text-sm text-[#1a1b1f] space-y-2">
                        <p className="text-xs font-semibold uppercase tracking-wide text-[#6a6f89]">Cancellation</p>
                        <p className="text-sm text-[#1a1b1f]">
                          Reason: {cancellationReason || 'Not provided'}
                        </p>
                        {refundAmount != null && (
                          <div className="space-y-1">
                            <p className="text-xs font-semibold uppercase tracking-wide text-[#6a6f89]">Refund</p>
                            <p className="text-sm text-[#1a1b1f]">
                              Amount:{' '}
                              <span className="font-semibold">
                                {formatCurrencyValue(Number(refundAmount), order.currency)}
                              </span>
                            </p>
                            <p className="text-sm">
                              Status: <span className="font-semibold">{refundStatus || 'Pending'}</span>
                              {refundMethod ? ` · Method: ${refundMethod}` : ''}
                            </p>
                            {refundExpected && (
                              <p className="text-xs text-[#6a6f89]">
                                Expected refund: {refundExpected}
                              </p>
                            )}
                          </div>
                        )}
                      </div>
                    )}
                    {platformTagline && (
                      <p className="mt-3 text-xs text-[#6a6f89]">Platform: {platformTagline}</p>
                    )}
                    <div className="mt-5 border-t border-[#f1ede4] pt-4">
                      {invoiceReady ? (
                        <div className="flex flex-wrap items-center gap-3 text-sm">
                          <button
                            type="button"
                            onClick={() => handleInvoiceAction(order, 'view')}
                            disabled={viewLoading}
                            className="inline-flex items-center gap-2 rounded-full border border-[#d7e3db] px-4 py-2 text-[#133a27] transition hover:bg-[#f4efdc] disabled:cursor-not-allowed disabled:opacity-60"
                          >
                            {viewLoading ? <Loader2 size={16} className="animate-spin" /> : <Eye size={16} />}
                            View invoice
                          </button>
                          <button
                            type="button"
                            onClick={() => handleInvoiceAction(order, 'download')}
                            disabled={downloadLoading}
                            className="inline-flex items-center gap-2 rounded-full border border-[#133a27] bg-[#133a27] px-4 py-2 text-white transition hover:bg-[#0f3322] disabled:cursor-not-allowed disabled:opacity-70"
                          >
                            {downloadLoading ? <Loader2 size={16} className="animate-spin" /> : <Download size={16} />}
                            Download PDF
                          </button>
                          {invoiceErrorMessage && (
                            <span className="text-xs text-[#b9382d]">{invoiceErrorMessage}</span>
                          )}
                        </div>
                      ) : (
                        <p className="text-xs text-[#6a6f89]">
                          Invoice will be available once the payment is confirmed.
                        </p>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </main>
  );
};

export default OrdersPage;
