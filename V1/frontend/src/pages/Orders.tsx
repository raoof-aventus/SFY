import { useEffect, useState } from 'react';
import { ArrowRight, Package2 } from 'lucide-react';
import useProtectedSession from '../hooks/useProtectedSession';
import { formatDate, ordersBaseUrl, parseItems, statusChipColor } from './dashboardHelpers';

type DashboardPageProps = {
  onNavigateHome: () => void;
  onNavigateDashboard: () => void;
  onLogout?: () => void;
};

type OrderRecord = {
  id: number;
  userId: number;
  orderNumber: string;
  status: string;
  totalAmount: number;
  currency: string;
  itemsJson?: string | null;
  shippingAddress?: string | null;
  notes?: string | null;
  createdAt: string;
};

const OrdersPage = ({ onNavigateHome, onNavigateDashboard, onLogout }: DashboardPageProps) => {
  const session = useProtectedSession(onNavigateHome);
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [isLoading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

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

  if (!session) {
    return null;
  }

  return (
    <main className="bg-[#f5f1e8] px-4 py-10 sm:px-6">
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
              className="rounded-full border border-[#d7e3db] px-4 py-2 text-sm font-semibold text-[#1a4d3a] hover:bg-[#f5f1e8]"
            >
              Dashboard
            </button>
            <button
              type="button"
              onClick={onNavigateHome}
              className="rounded-full border border-[#d7e3db] px-4 py-2 text-sm font-semibold text-[#1a4d3a] hover:bg-[#f5f1e8]"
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
                className="mt-4 inline-flex items-center justify-center gap-2 rounded-full bg-[#1a4d3a] px-6 py-2 text-sm font-semibold text-white shadow-lg hover:bg-[#123526]"
              >
                Start shopping
                <ArrowRight size={16} />
              </button>
            </div>
          )}
          {!isLoading && !error && orders.length > 0 && (
            <div className="space-y-4">
              {orders.map((order) => (
                <article key={order.id} className="rounded-3xl border border-[#e2e7e4] bg-white p-6 shadow-sm">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <p className="text-sm uppercase tracking-wide text-[#6a6f89]">Order</p>
                      <p className="text-lg font-semibold text-[#1a1b1f]">#{order.orderNumber}</p>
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
                      {formatDate(order.createdAt)}
                    </p>
                    <p>
                      <span className="text-[#6a6f89]">Items</span>
                      <br />
                      {parseItems(order.itemsJson)}
                    </p>
                    <p>
                      <span className="text-[#6a6f89]">Total</span>
                      <br />
                      {new Intl.NumberFormat('en-IN', { style: 'currency', currency: order.currency || 'INR' }).format(
                        Number(order.totalAmount || 0)
                      )}
                    </p>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      </div>
    </main>
  );
};

export default OrdersPage;
