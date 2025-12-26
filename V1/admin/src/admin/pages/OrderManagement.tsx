import { ChangeEvent, useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search } from 'lucide-react';
import Table, { TableColumn } from '../components/Table';
import Badge from '../components/Badge';
import type { BadgeVariant } from '../components/Badge';
import Modal from '../components/Modal';
import { dataApi, orderApi, scopeHeaders } from '../../lib/api';
import type {
  OrderAddress,
  OrderDetails,
  OrderItem,
  OrderStatus,
  OrderStatusHistoryEntry,
  OrderSummary,
} from '../../types/admin';

import { getApiBaseUrl, getAuthHeaders } from '../../lib/apiClient';

const STATUS_VARIANTS: Partial<Record<OrderStatus, BadgeVariant>> = {
  pending: 'warning',
  confirmed: 'info',
  processing: 'info',
  shipped: 'success',
  delivered: 'success',
  cancelled: 'error',
  refunded: 'error',
};

const PAYMENT_SUCCESS_STATUSES = ['PAID', 'COMPLETED', 'CAPTURED'];
const READY_FOR_ACTION_STATUSES = ['PENDING', 'CONFIRMED', 'PROCESSING'];
const FINALIZED_ORDER_STATUSES = ['SHIPPED', 'DELIVERED', 'CANCELLED'];

const buildAddressLines = (address: OrderAddress) =>
  [
    address.name,
    address.addressLine1 || address.street,
    address.addressLine2,
    address.landmark,
    [address.city, address.state, address.postalCode || address.zip || address.pincode].filter(Boolean).join(', '),
  ].filter((line): line is string => Boolean(line));

const normalizeAddress = (value: unknown): OrderAddress | null => {
  if (!value) {
    return null;
  }
  if (typeof value === 'string') {
    try {
      const parsed = JSON.parse(value);
      if (parsed && typeof parsed === 'object') {
        return parsed as OrderAddress;
      }
    } catch {
      return null;
    }
    return null;
  }
  if (typeof value === 'object') {
    return value as OrderAddress;
  }
  return null;
};

const parseNotesValue = (value?: string | null) => {
  if (!value) {
    return null;
  }
  try {
    return JSON.parse(value);
  } catch {
    return null;
  }
};

const normalizeStatusValue = (value?: string | null, fallback = '') => {
  if (typeof value !== 'string') {
    return fallback;
  }
  const trimmed = value.trim();
  return trimmed ? trimmed.toUpperCase() : fallback;
};

const CANCELLATION_REASONS = [
  { value: 'customer_request', label: 'Customer requested cancellation' },
  { value: 'out_of_stock', label: 'Item out of stock' },
  { value: 'payment_issue', label: 'Payment or checkout issue' },
  { value: 'fraud_suspected', label: 'Fraud suspected / duplicate order' },
  { value: 'other', label: 'Other (specify below)' },
];

export default function OrderManagement() {
  const [orders, setOrders] = useState<OrderSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [searchParams, setSearchParams] = useSearchParams();
  const statusValuesFromParams = useMemo(() => {
    return searchParams
      .getAll('status')
      .map((value) => value.trim())
      .filter(Boolean);
  }, [searchParams]);
  useEffect(() => {
    setStatusFilter(statusValuesFromParams.join(','));
  }, [statusValuesFromParams]);
  const [selectedOrder, setSelectedOrder] = useState<OrderSummary | null>(null);
  const [showOrderModal, setShowOrderModal] = useState(false);
  const [orderItems, setOrderItems] = useState<OrderItem[]>([]);
  const [statusHistory, setStatusHistory] = useState<OrderStatusHistoryEntry[]>([]);
  const [orderDetails, setOrderDetails] = useState<OrderDetails | null>(null);
  const [showCancelModal, setShowCancelModal] = useState(false);
  const [cancelReasonOption, setCancelReasonOption] = useState('');
  const [cancelCustomReason, setCancelCustomReason] = useState('');
  const [isCancelling, setIsCancelling] = useState(false);
  const [cancelError, setCancelError] = useState<string | null>(null);
  const [reasonTouched, setReasonTouched] = useState(false);
  const [detailsLoading, setDetailsLoading] = useState(false);
  const [courierName, setCourierName] = useState('');
  const [trackingId, setTrackingId] = useState('');
  const [trackingUrl, setTrackingUrl] = useState('');
  const [estimatedDelivery, setEstimatedDelivery] = useState('');
  const [docxLoading, setDocxLoading] = useState(false);
  const [docxError, setDocxError] = useState<string | null>(null);
  const [pdfGenerating, setPdfGenerating] = useState(false);
  const [pdfDownloading, setPdfDownloading] = useState(false);
  const [pdfError, setPdfError] = useState<string | null>(null);

  const loadOrders = useCallback(async () => {
    setLoading(true);
    try {
      const resolvedStatuses = statusFilter
        ? statusFilter
            .split(',')
            .map((value) => value.trim())
            .filter(Boolean)
        : [];
      const statusParam = resolvedStatuses.length > 0 ? resolvedStatuses : undefined;
      const data = await dataApi.listOrders({
        status: statusParam,
        search: searchTerm || undefined,
      });
      setOrders(data);
    } catch (error) {
      console.error('Failed to load orders:', error);
    } finally {
      setLoading(false);
    }
  }, [searchTerm, statusFilter]);

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  useEffect(() => {
    if (!orderDetails) {
      setCourierName('');
      setTrackingId('');
      setTrackingUrl('');
      setEstimatedDelivery('');
      return;
    }
    const metadata = parseNotesValue(orderDetails.notes);
    const courier = metadata?.courier || {};
    setCourierName(courier.name || metadata?.courierName || '');
    setTrackingId(courier.trackingId || courier.tracking || metadata?.trackingId || metadata?.tracking || '');
    setTrackingUrl(courier.trackingUrl || metadata?.trackingUrl || '');
    setEstimatedDelivery(courier.estimatedDelivery || metadata?.estimatedDelivery || '');
  }, [orderDetails]);

  const handleStatusChange = (event: ChangeEvent<HTMLSelectElement>) => {
    const { value } = event.target;
    setStatusFilter(value);
    const updatedParams = new URLSearchParams(searchParams);
    updatedParams.delete('status');
    if (value) {
      value
        .split(',')
        .map((entry) => entry.trim())
        .filter(Boolean)
        .forEach((status) => updatedParams.append('status', status));
    }
    setSearchParams(updatedParams);
  };

  const handleViewOrder = (order: OrderSummary) => {
    setSelectedOrder(order);
    setOrderDetails(null);
    setOrderItems([]);
    setStatusHistory([]);
    setShowOrderModal(true);
  };

  const handleDownloadDocx = useCallback(async () => {
    if (!selectedOrder) {
      return;
    }
    setDocxError(null);
    setDocxLoading(true);
    try {
      const response = await fetch(`${getApiBaseUrl()}/admin/orders/${selectedOrder.id}/docx`, {
        method: 'GET',
        headers: {
          ...getAuthHeaders(),
          ...scopeHeaders(['orders:read']),
        },
      });
      if (!response.ok) {
        const raw = await response.text();
        let message = raw;
        try {
          const parsed = JSON.parse(raw);
          if (parsed && typeof parsed.message === 'string') {
            message = parsed.message;
          }
        } catch {
          if (!message) {
            message = response.statusText;
          }
        }
        throw new Error(message || 'Unable to download DOCX.');
      }
      const blob = await response.blob();
      const blobUrl = URL.createObjectURL(blob);
      if (typeof window !== 'undefined' && blobUrl) {
        window.open(blobUrl, '_blank', 'noopener,noreferrer');
        setTimeout(() => URL.revokeObjectURL(blobUrl), 1000);
      }
    } catch (error) {
      setDocxError(error instanceof Error ? error.message : 'Unable to download DOCX.');
    } finally {
      setDocxLoading(false);
    }
  }, [selectedOrder]);

  const handleGeneratePrintPdf = useCallback(async () => {
    if (!selectedOrder) {
      return;
    }
    setPdfError(null);
    setPdfGenerating(true);
    try {
      const response = await fetch(`${getApiBaseUrl()}/admin/orders/${selectedOrder.id}/docx/print`, {
        method: 'POST',
        headers: {
          ...getAuthHeaders(),
          ...scopeHeaders(['orders:write']),
        },
      });
      if (!response.ok) {
        const raw = await response.text();
        let message = raw;
        try {
          const parsed = JSON.parse(raw);
          if (parsed && typeof parsed.message === 'string') {
            message = parsed.message;
          }
        } catch {
          if (!message) {
            message = response.statusText;
          }
        }
        throw new Error(message || 'Unable to generate print-ready PDF.');
      }
      await response.json();
      if (selectedOrder) {
        const refreshed = await orderApi.getOrderDetails(String(selectedOrder.id));
        setOrderDetails(refreshed);
        setOrderItems(refreshed.order_items || []);
      }
    } catch (error) {
      setPdfError(error instanceof Error ? error.message : 'Unable to generate print-ready PDF.');
    } finally {
      setPdfGenerating(false);
    }
  }, [selectedOrder, orderApi, setOrderDetails, setOrderItems]);

  const handleDownloadPdf = useCallback(async () => {
  if (!selectedOrder) return;

  setPdfError(null);
  setPdfDownloading(true);

  try {
    const response = await fetch(
      `${getApiBaseUrl()}/admin/orders/${selectedOrder.id}/print`,
      {
        method: 'GET',
        headers: {
          ...getAuthHeaders(),
          ...scopeHeaders(['orders:read']),
        },
      }
    );

    if (!response.ok) {
      const raw = await response.text();
      let message = raw;
      try {
        const parsed = JSON.parse(raw);
        if (parsed?.message) message = parsed.message;
      } catch {}
      throw new Error(message || 'Unable to download print-ready PDF.');
    }

    // IMPORTANT: Always use blob
    const blob = await response.blob();
    const url = window.URL.createObjectURL(blob);

    // Force download
    const a = document.createElement('a');
    a.href = url;
    a.download = `order-${selectedOrder.order_number}.pdf`;
    document.body.appendChild(a);
    a.click();

    a.remove();
    window.URL.revokeObjectURL(url);

  } catch (error) {
    setPdfError(error instanceof Error ? error.message : 'Unable to download print-ready PDF.');
  } finally {
    setPdfDownloading(false);
  }
}, [selectedOrder]);


  useEffect(() => {
    if (!showOrderModal || !selectedOrder) {
      return;
    }
    let isActive = true;
    const orderId = String(selectedOrder.id);
    setDetailsLoading(true);
    (async () => {
      try {
        const [details, history] = await Promise.all([
          orderApi.getOrderDetails(orderId),
          orderApi.getOrderStatusHistory(orderId),
        ]);
        if (!isActive) {
          return;
        }
        setOrderDetails(details);
        setOrderItems(details?.order_items || []);
        setStatusHistory(history);
        setSelectedOrder((previous) => {
          if (!previous || String(previous.id) !== orderId) {
            return previous;
          }
          return {
            ...previous,
            status: details.status ?? previous.status,
            orderStatus: details.orderStatus ?? previous.orderStatus,
            paymentStatus: details.paymentStatus ?? previous.paymentStatus,
            hasSuccessfulPayment:
              details.hasSuccessfulPayment ?? previous.hasSuccessfulPayment,
          };
        });
      } catch (error) {
        if (isActive) {
          console.error('Failed to load order details:', error);
        }
      } finally {
        if (isActive) {
          setDetailsLoading(false);
        }
      }
    })();

    return () => {
      isActive = false;
    };
  }, [showOrderModal, selectedOrder?.id]);

  useEffect(() => {
    setDocxError(null);
    setPdfError(null);
  }, [selectedOrder?.id, showOrderModal]);

  const handleUpdateStatus = async (newStatus: OrderStatus, payload?: Record<string, unknown>) => {
    if (selectedOrder) {
      await orderApi.updateOrderStatus(String(selectedOrder.id), newStatus, payload);
      loadOrders();
      setShowOrderModal(false);
    }
  };

  const resetCancelForm = () => {
    setCancelReasonOption('');
    setCancelCustomReason('');
    setReasonTouched(false);
    setCancelError(null);
  };

  const handleOpenCancelModal = () => {
    resetCancelForm();
    setShowCancelModal(true);
  };

  const handleCancelModalClose = () => {
    if (isCancelling) {
      return;
    }
    setShowCancelModal(false);
    resetCancelForm();
  };

  const isOtherReasonSelected = cancelReasonOption === 'other';
  const hasCustomReason = cancelCustomReason.trim().length > 0;
  const isReasonValid = Boolean(cancelReasonOption && (!isOtherReasonSelected || hasCustomReason));
  const showReasonError = reasonTouched && !isReasonValid;
  const reasonErrorMessage = isOtherReasonSelected
    ? 'Please describe the cancellation reason.'
    : 'Please select a cancellation reason.';

  const handleCancelConfirm = async () => {
    if (!selectedOrder) {
      return;
    }
    setReasonTouched(true);
    if (!isReasonValid) {
      return;
    }
    const resolvedReason = isOtherReasonSelected ? cancelCustomReason.trim() : cancelReasonOption;
    setIsCancelling(true);
    setCancelError(null);
    try {
      const response = await orderApi.cancelOrder(String(selectedOrder.id), resolvedReason);
      setShowCancelModal(false);
      resetCancelForm();
      await loadOrders();
      if (response.order) {
        handleViewOrder(response.order);
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unable to cancel order right now.';
      setCancelError(message);
    } finally {
      setIsCancelling(false);
    }
  };

  const isConfirmDisabled = isCancelling || !isReasonValid;
  const isCloseDisabled = isCancelling;

  const getStatusBadge = (status: string) => {
    const variant = STATUS_VARIANTS[status as OrderStatus] || 'default';
    return <Badge text={status.toUpperCase()} variant={variant} />;
  };

  const columns: TableColumn<OrderSummary>[] = [
    {
      header: 'Order Number',
      accessor: (row) => <span className="font-medium text-gray-900">{row.order_number}</span>,
    },
    {
      header: 'Customer',
      accessor: (row) => (
        <div>
          <p className="font-medium text-gray-900">{row.customer_name || 'Unknown'}</p>
          <p className="text-sm text-gray-500">{row.customer_email || 'N/A'}</p>
        </div>
      ),
    },
    {
      header: 'Status',
      accessor: (row) => getStatusBadge(row.status),
    },
    {
      header: 'Total',
      accessor: (row) => (
        <span className="font-medium text-gray-900">
          {new Intl.NumberFormat('en-IN', { style: 'currency', currency: row.currency || 'INR' }).format(
            Number(row.total_amount || 0)
          )}
        </span>
      ),
    },
    {
      header: 'Date',
      accessor: (row) => (
        <span className="text-sm text-gray-700">
          {new Date(row.created_at).toLocaleDateString()}
        </span>
      ),
    },
    {
      header: 'Actions',
    accessor: (row) => (
      <>
        <button
          onClick={(event) => {
            event.stopPropagation();
            handleViewOrder(row);
          }}
          className="text-blue-600 hover:text-blue-700 font-medium text-sm"
        >
          View Details
        </button>
      </>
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
    const value = orderDetails?.shipping_address;
    if (!value) {
      return [];
    }
    if (typeof value === 'string') {
      const parsed = normalizeAddress(value);
      return parsed ? buildAddressLines(parsed) : [value];
    }
    const normalized = normalizeAddress(value);
    return normalized ? buildAddressLines(normalized) : [];
  }, [orderDetails]);
  const formatCurrency = (amount: number | string | null | undefined) =>
    new Intl.NumberFormat('en-IN', { style: 'currency', currency: orderCurrency || 'INR' }).format(
      Number(amount ?? 0)
    );
  const normalizedStatus = normalizeStatusValue(
    orderDetails?.orderStatus || selectedOrder?.orderStatus || selectedOrder?.status
  );
  const normalizedPaymentStatus = normalizeStatusValue(
    orderDetails?.paymentStatus || selectedOrder?.paymentStatus
  );
  const hasSuccessfulPaymentFlag = Boolean(
    orderDetails?.hasSuccessfulPayment ?? selectedOrder?.hasSuccessfulPayment
  );
  const hasSuccessfulPayment =
    hasSuccessfulPaymentFlag || PAYMENT_SUCCESS_STATUSES.includes(normalizedPaymentStatus);
  const readyForActions = READY_FOR_ACTION_STATUSES.includes(normalizedStatus);
  const isFinalStatus = FINALIZED_ORDER_STATUSES.includes(normalizedStatus);
  const canCancelOrder = readyForActions && !isFinalStatus;
  const canMarkAsShipped = readyForActions && !isFinalStatus && hasSuccessfulPayment;
  const showStartProcessingButton = normalizedStatus === 'CONFIRMED';
  const showConfirmButton = normalizedStatus === 'PENDING';
  const notesMetadata = parseNotesValue(orderDetails?.notes) || {};
  const documentsMetadata = notesMetadata.documents || {};
  const docxAvailable = Boolean(documentsMetadata.docx);
  const pdfAvailable = Boolean(documentsMetadata.pdf);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-gray-900">Order Management</h2>
        <p className="text-gray-600 mt-1">Track and manage customer orders</p>
      </div>
      <div className="rounded-lg border border-blue-200 bg-blue-50 px-4 py-3 text-sm text-blue-900">
        <p className="font-semibold text-blue-900">Pending / Confirmed / Processing</p>
        <p className="text-blue-800">
          These statuses mean payment has cleared and the order is ready for your next move (shipping, cancelling, or recording
          progress) before it ships or is cancelled.
        </p>
        <p className="text-blue-800">
          Use the buttons below (Mark as Shipped, Cancel Order, etc.) to move the order into its next lifecycle stage.
        </p>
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
                onChange={(event) => setSearchTerm(event.target.value)}
                onKeyDown={(event) => event.key === 'Enter' && loadOrders()}
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
          </div>
          <select
            value={statusFilter}
            onChange={handleStatusChange}
            className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          >
            <option value="">All Status</option>
            <option value="pending">Pending</option>
            <option value="confirmed">Confirmed</option>
            <option value="processing">Processing</option>
            <option value="pending,processing">Pending / Processing</option>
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
            {detailsLoading && <p className="text-sm text-gray-500">Loading order details...</p>}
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
                      {orderItems.map((item) => (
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
                {statusHistory.map((history) => (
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

            <div className="grid gap-3 sm:grid-cols-2 pt-4 border-t">
              <div>
                <label className="text-xs uppercase tracking-wide text-[#6a6f89]">Courier company</label>
                <input
                  type="text"
                  value={courierName}
                  onChange={(event) => setCourierName(event.target.value)}
                  className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="text-xs uppercase tracking-wide text-[#6a6f89]">Tracking ID</label>
                <input
                  type="text"
                  value={trackingId}
                  onChange={(event) => setTrackingId(event.target.value)}
                  className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="text-xs uppercase tracking-wide text-[#6a6f89]">Tracking link</label>
                <input
                  type="url"
                  value={trackingUrl}
                  onChange={(event) => setTrackingUrl(event.target.value)}
                  className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                  placeholder="https://"
                />
              </div>
              <div>
                <label className="text-xs uppercase tracking-wide text-[#6a6f89]">Estimated delivery</label>
                <input
                  type="date"
                  value={estimatedDelivery ? estimatedDelivery.split('T')[0] : ''}
                  onChange={(event) => setEstimatedDelivery(event.target.value)}
                  className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                />
              </div>
            </div>
            <div className="flex gap-3 pt-4 border-t">
              {showConfirmButton && (
                <button
                  onClick={() => handleUpdateStatus('confirmed')}
                  className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                >
                  Confirm Order
                </button>
              )}
              {showStartProcessingButton && (
                <button
                  onClick={() => handleUpdateStatus('processing')}
                  className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                >
                  Start Processing
                </button>
              )}
              {canMarkAsShipped && (
                <button
                  onClick={() =>
                    handleUpdateStatus('shipped', {
                      courierName,
                      trackingId,
                      trackingUrl,
                      estimatedDelivery: estimatedDelivery || null,
                    })
                  }
                  className="flex-1 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
                >
                  Mark as Shipped
                </button>
              )}
              {normalizedStatus === 'SHIPPED' && (
                <button
                  onClick={() => handleUpdateStatus('delivered')}
                  className="flex-1 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
                >
                  Mark as Delivered
                </button>
              )}
              {canCancelOrder && (
                <button
                  onClick={handleOpenCancelModal}
                  disabled={isCancelling}
                  className="flex-1 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  {isCancelling ? 'Cancelling...' : 'Cancel Order'}
                </button>
              )}
            </div>
              <div className="pt-4 border-t space-y-2">
                <button
                  type="button"
                  onClick={handleDownloadDocx}
                  disabled={!docxAvailable || docxLoading}
                  className="w-full px-4 py-2 bg-amber-600 text-white rounded-lg hover:bg-amber-700 transition-colors disabled:opacity-60 disabled:cursor-not-allowed"style={{display:'none'}}
                >
                  {docxLoading ? 'Downloading DOCX...' : 'Download DOCX'}
                </button>
                {!docxAvailable && (
                  <p className="text-xs text-gray-500 mt-1">
                    DOCX files become available once the customer completes payment and the layout is saved.
                  </p>
                )}
                {docxError && <p className="text-xs text-red-600 mt-1">{docxError}</p>}

                <button
                  type="button"
                  onClick={handleGeneratePrintPdf}
                  disabled={!docxAvailable || pdfGenerating}
                  className="w-full px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  {pdfGenerating ? 'Generating print PDF...' : 'Generate Print-ready PDF'}
                </button>
                {pdfAvailable && (
                  <button
                    type="button"
                    onClick={handleDownloadPdf}
                    disabled={pdfDownloading}
                    className="w-full px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
                  >
                    {pdfDownloading ? 'Downloading print PDF...' : 'Download Print-ready PDF'}
                  </button>
                )}
                {pdfError && <p className="text-xs text-red-600 mt-1">{pdfError}</p>}
              </div>
          </div>
        )}
      </Modal>
      <Modal
        isOpen={showCancelModal}
        onClose={handleCancelModalClose}
        title={`Cancel Order - ${selectedOrder?.order_number ?? ''}`}
      >
        <div className="space-y-4 text-sm text-[#1a1b1f]">
          <p>Please select or enter a cancellation reason. This is required to proceed.</p>
          <div>
            <label className="text-xs font-semibold uppercase text-[#6a6f89]">Reason</label>
              <select
                value={cancelReasonOption}
                onChange={(event) => {
                  const value = event.target.value;
                  setCancelReasonOption(value);
                  if (value !== 'other') {
                    setCancelCustomReason('');
                  }
                }}
                className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
              >
                <option value="">Select reason</option>
                {CANCELLATION_REASONS.map((entry) => (
                  <option key={entry.value} value={entry.value}>
                    {entry.label}
                  </option>
                ))}
              </select>
              {showReasonError && (
                <p className="text-xs text-red-600 mt-1" role="alert">
                  {reasonErrorMessage}
                </p>
              )}
            </div>
            {cancelReasonOption === 'other' && (
              <div>
                <label className="text-xs font-semibold uppercase text-[#6a6f89]">Custom reason</label>
                <textarea
                  value={cancelCustomReason}
                  onChange={(event) => {
                    setCancelCustomReason(event.target.value);
                  }}
                  className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                  rows={3}
                  placeholder="Describe reason for cancellation..."
                  required
                  />
                </div>
          )}
          {cancelError && <p className="text-xs text-red-600">{cancelError}</p>}
            <div className="flex flex-wrap gap-2 justify-end">
              <button
                type="button"
                onClick={handleCancelModalClose}
                disabled={isCloseDisabled}
                className="px-4 py-2 rounded-lg border border-gray-300 text-sm font-semibold text-[#1a1b1f] hover:bg-gray-50 disabled:opacity-60 disabled:cursor-not-allowed"
              >
                Close
              </button>
              <button
                type="button"
                onClick={handleCancelConfirm}
                disabled={isConfirmDisabled}
                className="px-4 py-2 rounded-lg bg-red-600 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-60 disabled:cursor-not-allowed"
              >
                {isCancelling ? 'Processing...' : 'Confirm Cancellation'}
              </button>
            </div>
        </div>
      </Modal>
    </div>
  );
}
