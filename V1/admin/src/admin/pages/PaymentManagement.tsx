import { useCallback, useEffect, useState } from 'react';
import { IndianRupee, RefreshCw, CheckCircle, XCircle } from 'lucide-react';
import Table, { TableColumn } from '../components/Table';
import Badge from '../components/Badge';
import type { BadgeVariant } from '../components/Badge';
import StatCard from '../components/StatCard';
import { paymentApi } from '../../lib/api';
import type { PaymentRecord, RefundRecord } from '../../types/admin';

const formatCurrency = (amount: number | string) =>
  new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Number(amount) || 0);

export default function PaymentManagement() {
  const [payments, setPayments] = useState<PaymentRecord[]>([]);
  const [refunds, setRefunds] = useState<RefundRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'payments' | 'refunds'>('payments');
  const [statusFilter, setStatusFilter] = useState('');

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      if (activeTab === 'payments') {
        const data = await paymentApi.getPayments({ status: statusFilter });
        setPayments(data);
      } else {
        const data = await paymentApi.getRefunds({ status: statusFilter });
        setRefunds(data);
      }
    } catch (error) {
      console.error('Failed to load payment data:', error);
    } finally {
      setLoading(false);
    }
  }, [activeTab, statusFilter]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleProcessRefund = async (refundId: string | number, status: string) => {
    await paymentApi.processRefund(String(refundId), status, 'admin-id');
    loadData();
  };

  const getStatusBadge = (status: string) => {
    const variants: Record<string, BadgeVariant> = {
      success: 'success',
      pending: 'warning',
      failed: 'error',
      refunded: 'info',
      completed: 'success',
      processing: 'info',
      rejected: 'error',
    };
    return <Badge text={status.toUpperCase()} variant={variants[status] || 'default'} />;
  };

  const successPayments = payments.filter((payment) => payment.status === 'success').length;
  const failedPayments = payments.filter((payment) => payment.status === 'failed').length;
  const totalRevenue = payments
    .filter((payment) => payment.status === 'success')
    .reduce((sum, payment) => sum + Number(payment.amount), 0);

  const paymentColumns: TableColumn<PaymentRecord>[] = [
    {
      header: 'Transaction ID',
      accessor: (row) => (
        <span className="font-medium text-gray-900">{row.transaction_id || 'N/A'}</span>
      ),
    },
    {
      header: 'Order',
      accessor: (row) => (
        <span className="text-sm text-gray-700">{row.orders?.order_number}</span>
      ),
    },
    {
      header: 'Customer',
      accessor: (row) => (
        <span className="text-sm text-gray-700">{row.orders?.users?.full_name}</span>
      ),
    },
    {
      header: 'Gateway',
      accessor: (row) => (
        <span className="text-sm text-gray-700">{row.payment_gateway}</span>
      ),
    },
    {
      header: 'Amount',
      accessor: (row) => (
        <span className="font-medium text-gray-900">{formatCurrency(row.amount)}</span>
      ),
    },
    {
      header: 'Status',
      accessor: (row) => getStatusBadge(row.status),
    },
    {
      header: 'Date',
      accessor: (row) => (
        <span className="text-sm text-gray-700">
          {new Date(row.created_at).toLocaleDateString()}
        </span>
      ),
    },
  ];

  const refundColumns: TableColumn<RefundRecord>[] = [
    {
      header: 'Order Number',
      accessor: (row) => (
        <span className="font-medium text-gray-900">{row.orders?.order_number}</span>
      ),
    },
    {
      header: 'Transaction ID',
      accessor: (row) => (
        <span className="text-sm text-gray-700">{row.payments?.transaction_id || 'N/A'}</span>
      ),
    },
    {
      header: 'Amount',
      accessor: (row) => (
        <span className="font-medium text-gray-900">{formatCurrency(row.amount)}</span>
      ),
    },
    {
      header: 'Reason',
      accessor: (row) => (
        <span className="text-sm text-gray-700">{row.reason || 'N/A'}</span>
      ),
    },
    {
      header: 'Status',
      accessor: (row) => getStatusBadge(row.status),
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
      accessor: (row) =>
        row.status === 'pending' ? (
          <div className="flex gap-2">
            <button
              onClick={(event) => {
                event.stopPropagation();
                handleProcessRefund(row.id, 'completed');
              }}
              className="text-green-600 hover:text-green-700 font-medium text-sm"
            >
              Approve
            </button>
            <button
              onClick={(event) => {
                event.stopPropagation();
                handleProcessRefund(row.id, 'rejected');
              }}
              className="text-red-600 hover:text-red-700 font-medium text-sm"
            >
              Reject
            </button>
          </div>
        ) : null,
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-gray-900">Payment Management</h2>
        <p className="text-gray-600 mt-1">Monitor and manage all transactions</p>
      </div>

      {activeTab === 'payments' && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <StatCard
            title="Total Revenue"
            value={formatCurrency(totalRevenue)}
            icon={IndianRupee}
            iconBgColor="bg-green-100"
            iconColor="text-green-600"
          />
          <StatCard
            title="Successful Payments"
            value={successPayments}
            icon={CheckCircle}
            iconBgColor="bg-blue-100"
            iconColor="text-blue-600"
          />
          <StatCard
            title="Failed Payments"
            value={failedPayments}
            icon={XCircle}
            iconBgColor="bg-red-100"
            iconColor="text-red-600"
          />
        </div>
      )}

      <div className="bg-white rounded-lg border border-gray-200">
        <div className="border-b border-gray-200">
          <div className="flex gap-4 px-6 pt-4">
            <button
              onClick={() => setActiveTab('payments')}
              className={`pb-4 px-4 font-medium text-sm border-b-2 transition-colors ${
                activeTab === 'payments'
                  ? 'border-blue-600 text-blue-600'
                  : 'border-transparent text-gray-600 hover:text-gray-900'
              }`}
            >
              Payments
            </button>
            <button
              onClick={() => setActiveTab('refunds')}
              className={`pb-4 px-4 font-medium text-sm border-b-2 transition-colors ${
                activeTab === 'refunds'
                  ? 'border-blue-600 text-blue-600'
                  : 'border-transparent text-gray-600 hover:text-gray-900'
              }`}
            >
              Refunds
            </button>
          </div>
        </div>

        <div className="p-6">
          <div className="flex gap-4 mb-6">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="">All Status</option>
              {activeTab === 'payments' ? (
                <>
                  <option value="success">Success</option>
                  <option value="pending">Pending</option>
                  <option value="failed">Failed</option>
                  <option value="refunded">Refunded</option>
                </>
              ) : (
                <>
                  <option value="pending">Pending</option>
                  <option value="processing">Processing</option>
                  <option value="completed">Completed</option>
                  <option value="rejected">Rejected</option>
                </>
              )}
            </select>
            <button
              onClick={loadData}
              className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors flex items-center gap-2"
            >
              <RefreshCw size={16} />
              Refresh
            </button>
          </div>

          {loading ? (
            <div className="text-center py-12 text-gray-500">Loading data...</div>
          ) : (
            <Table
              columns={activeTab === 'payments' ? paymentColumns : refundColumns}
              data={activeTab === 'payments' ? payments : refunds}
            />
          )}
        </div>
      </div>
    </div>
  );
}
