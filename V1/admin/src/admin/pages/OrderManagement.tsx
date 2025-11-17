import { useEffect, useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import Table from '../components/Table';
import Badge from '../components/Badge';
import Modal from '../components/Modal';
import { dataApi, orderApi } from '../../lib/api';

export default function OrderManagement() {
  const [orders, setOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [selectedOrder, setSelectedOrder] = useState<any>(null);
  const [showOrderModal, setShowOrderModal] = useState(false);
  const [orderItems, setOrderItems] = useState<any[]>([]);
  const [statusHistory, setStatusHistory] = useState<any[]>([]);
  const [orderDetails, setOrderDetails] = useState<any>(null);
  const [detailsLoading, setDetailsLoading] = useState(false);

  useEffect(() => {
    loadOrders();
  }, []);

  const loadOrders = async () => {
    setLoading(true);
    try {
      const data = await dataApi.listOrders({
        status: statusFilter || undefined,
        search: searchTerm || undefined,
      });
      setOrders(data);
    } catch (error) {
      console.error('Failed to load orders:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleViewOrder = async (order: any) => {
    setSelectedOrder(order);
    setOrderDetails(null);
    setOrderItems([]);
    setStatusHistory([]);
    setShowOrderModal(true);
    setDetailsLoading(true);
    try {
      const [details, history] = await Promise.all([
        orderApi.getOrderDetails(order.id),
        orderApi.getOrderStatusHistory(order.id),
      ]);
      setOrderDetails(details);
      setOrderItems(details?.order_items || []);
      setStatusHistory(history);
    } catch (error) {
      console.error('Failed to load order details:', error);
    } finally {
      setDetailsLoading(false);
    }
  };

  const handleUpdateStatus = async (newStatus: string) => {
    if (selectedOrder) {
      await orderApi.updateOrderStatus(selectedOrder.id, newStatus);
      loadOrders();
      setShowOrderModal(false);
    }
  };

  const getStatusBadge = (status: string) => {
    const variants: any = {
      pending: 'warning',
      confirmed: 'info',
      processing: 'info',
      shipped: 'success',
      delivered: 'success',
      cancelled: 'error',
      refunded: 'error',
    };
    return <Badge text={status.toUpperCase()} variant={variants[status] || 'default'} />;
  };

  const columns = [
    {
      header: 'Order Number',
      accessor: (row: any) => (
        <span className="font-medium text-gray-900">{row.order_number}</span>
      ),
    },
    {
      header: 'Customer',
      accessor: (row: any) => (
        <div>
          <p className="font-medium text-gray-900">{row.customer_name || 'Unknown'}</p>
          <p className="text-sm text-gray-500">{row.customer_email || 'N/A'}</p>
        </div>
      ),
    },
    {
      header: 'Status',
      accessor: (row: any) => getStatusBadge(row.status),
    },
    {
      header: 'Total',
      accessor: (row: any) => (
        <span className="font-medium text-gray-900">
          {new Intl.NumberFormat('en-IN', { style: 'currency', currency: row.currency || 'INR' }).format(
            Number(row.total_amount || 0)
          )}
        </span>
      ),
    },
    {
      header: 'Date',
      accessor: (row: any) => (
        <span className="text-sm text-gray-700">
          {new Date(row.created_at).toLocaleDateString()}
        </span>
      ),
    },
    {
      header: 'Actions',
      accessor: (row: any) => (
        <button
          onClick={(e) => {
            e.stopPropagation();
            handleViewOrder(row);
          }}
          className="text-blue-600 hover:text-blue-700 font-medium text-sm"
        >
          View Details
        </button>
      ),
    },
  ];

  const orderCurrency = orderDetails?.currency || selectedOrder?.currency || 'INR';
  const grandTotal = useMemo(
    () => Number(orderDetails?.total ?? selectedOrder?.total_amount ?? 0),
    [orderDetails, selectedOrder]
  );
  const itemsSubtotal = useMemo(
    () => orderItems.reduce((sum, item) => sum + Number(item.total_price || 0), 0),
    [orderItems]
  );
  const shippingAddressLines = useMemo(() => {
    if (!orderDetails?.shipping_address) {
      return [];
    }
    const value = orderDetails.shipping_address;
    const buildLines = (address: Record<string, any>) =>
      [
        address.name,
        address.addressLine1 || address.street,
        address.addressLine2,
        address.landmark,
        [address.city, address.state, address.postalCode || address.zip || address.pincode]
          .filter(Boolean)
          .join(', '),
      ].filter(Boolean);

    if (typeof value === 'string') {
      try {
        const parsed = JSON.parse(value);
        if (parsed && typeof parsed === 'object') {
          return buildLines(parsed);
        }
      } catch {
        return [value];
      }
      return [value];
    }

    return buildLines(value);
  }, [orderDetails]);
  const formatCurrency = (amount: number | string | null | undefined) =>
    new Intl.NumberFormat('en-IN', { style: 'currency', currency: orderCurrency || 'INR' }).format(
      Number(amount ?? 0)
    );

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-gray-900">Order Management</h2>
        <p className="text-gray-600 mt-1">Track and manage customer orders</p>
      </div>

      <div className="bg-white rounded-lg border border-gray-200 p-6">
        <div className="flex flex-wrap gap-4 mb-6">
          <div className="flex-1 min-w-64">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={20} />
              <input
                type="text"
                placeholder="Search by order number..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && loadOrders()}
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
          </div>
          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              loadOrders();
            }}
            className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          >
            <option value="">All Status</option>
            <option value="pending">Pending</option>
            <option value="confirmed">Confirmed</option>
            <option value="processing">Processing</option>
            <option value="shipped">Shipped</option>
            <option value="delivered">Delivered</option>
            <option value="cancelled">Cancelled</option>
          </select>
          <button
            onClick={loadOrders}
            className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
          >
            Search
          </button>
        </div>

        {loading ? (
          <div className="text-center py-12 text-gray-500">Loading orders...</div>
        ) : (
          <Table columns={columns} data={orders} onRowClick={handleViewOrder} />
        )}
      </div>

      <Modal
        isOpen={showOrderModal}
        onClose={() => setShowOrderModal(false)}
        title={`Order Details - ${selectedOrder?.order_number}`}
        size="xl"
      >
        {selectedOrder && (
          <div className="space-y-6">
            {detailsLoading && <p className="text-sm text-gray-500">Loading order details…</p>}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-sm text-gray-600">Customer</p>
                <p className="font-medium text-gray-900">
                  {orderDetails?.users?.full_name || selectedOrder.customer_name || 'N/A'}
                </p>
                <p className="text-sm text-gray-500">
                  {orderDetails?.users?.email || selectedOrder.customer_email || 'N/A'}
                </p>
              </div>
              <div>
                <p className="text-sm text-gray-600">Status</p>
                <div className="mt-1">{getStatusBadge(selectedOrder.status)}</div>
              </div>
              <div>
                <p className="text-sm text-gray-600">Order Date</p>
                <p className="font-medium text-gray-900">
                  {new Date(selectedOrder.created_at).toLocaleString()}
                </p>
              </div>
              <div>
                <p className="text-sm text-gray-600">Total Amount</p>
                <p className="font-medium text-gray-900 text-lg">{formatCurrency(grandTotal)}</p>
              </div>
            </div>

            <div>
              <h4 className="font-semibold text-gray-900 mb-3">Order Items</h4>
              <div className="border border-gray-200 rounded-lg overflow-hidden">
                {orderItems.length > 0 ? (
                  <table className="w-full">
                    <thead className="bg-gray-50">
                      <tr>
                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-500">Product</th>
                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-500">Quantity</th>
                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-500">Price</th>
                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-500">Total</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-200">
                      {orderItems.map((item: any) => (
                        <tr key={item.id}>
                          <td className="px-4 py-3 text-sm text-gray-900">{item.product_name}</td>
                          <td className="px-4 py-3 text-sm text-gray-700">{item.quantity}</td>
                          <td className="px-4 py-3 text-sm text-gray-700">{formatCurrency(item.unit_price)}</td>
                          <td className="px-4 py-3 text-sm font-medium text-gray-900">{formatCurrency(item.total_price)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                ) : (
                  <div className="p-4 text-sm text-gray-500">No line items available.</div>
                )}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4 pt-4 border-t">
              <div>
                <p className="text-sm text-gray-600 mb-2">Shipping Address</p>
                <div className="bg-gray-50 p-3 rounded-lg text-sm space-y-1">
                  {shippingAddressLines.length > 0 ? (
                    shippingAddressLines.map((line, index) => (
                      <p key={`${line}-${index}`} className="text-gray-900">
                        {line}
                      </p>
                    ))
                  ) : (
                    <p className="text-gray-500">No shipping details available.</p>
                  )}
                </div>
              </div>
              <div>
                <p className="text-sm text-gray-600 mb-2">Order Summary</p>
                <div className="bg-gray-50 p-3 rounded-lg text-sm space-y-1">
                  <div className="flex justify-between">
                    <span>Items Total:</span>
                    <span>{formatCurrency(itemsSubtotal)}</span>
                  </div>
                  <div className="flex justify-between font-semibold pt-1 border-t">
                    <span>Total:</span>
                    <span>{formatCurrency(grandTotal)}</span>
                  </div>
                </div>
              </div>
            </div>

            <div>
              <h4 className="font-semibold text-gray-900 mb-3">Status History</h4>
              <div className="space-y-2 max-h-48 overflow-y-auto">
                {statusHistory.map((history: any) => (
                  <div key={history.id} className="border-l-2 border-blue-500 pl-4 py-2">
                    <p className="text-sm font-medium text-gray-900">{history.status.toUpperCase()}</p>
                    <p className="text-xs text-gray-500">
                      {new Date(history.created_at).toLocaleString()}
                      {history.changed_by && ` by ${history.changed_by}`}
                    </p>
                    {history.notes && <p className="text-xs text-gray-600">{history.notes}</p>}
                  </div>
                ))}
              </div>
            </div>

            <div className="flex gap-3 pt-4 border-t">
              {selectedOrder.status === 'pending' && (
                <button
                  onClick={() => handleUpdateStatus('confirmed')}
                  className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                >
                  Confirm Order
                </button>
              )}
              {selectedOrder.status === 'confirmed' && (
                <button
                  onClick={() => handleUpdateStatus('processing')}
                  className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                >
                  Start Processing
                </button>
              )}
              {selectedOrder.status === 'processing' && (
                <button
                  onClick={() => handleUpdateStatus('shipped')}
                  className="flex-1 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
                >
                  Mark as Shipped
                </button>
              )}
              {selectedOrder.status === 'shipped' && (
                <button
                  onClick={() => handleUpdateStatus('delivered')}
                  className="flex-1 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
                >
                  Mark as Delivered
                </button>
              )}
              {!['cancelled', 'delivered', 'refunded'].includes(selectedOrder.status) && (
                <button
                  onClick={() => handleUpdateStatus('cancelled')}
                  className="flex-1 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors"
                >
                  Cancel Order
                </button>
              )}
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
