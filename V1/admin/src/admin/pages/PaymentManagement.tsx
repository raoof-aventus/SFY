import { useCallback, useEffect, useState } from 'react';
import { IndianRupee, RefreshCw, CheckCircle, XCircle } from 'lucide-react';
import Table, { TableColumn } from '../components/Table';
import Badge from '../components/Badge';
import type { BadgeVariant } from '../components/Badge';
import StatCard from '../components/StatCard';
import { paymentApi } from '../../lib/api';
import type { PaymentRecord } from '../../types/admin';

const formatCurrency = (amount: number | string) =>
  new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Number(amount) || 0);

export default function PaymentManagement() {
  const [payments, setPayments] = useState<PaymentRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('');

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const data = await paymentApi.getPayments({ status: statusFilter });
      setPayments(data);
    } catch (error) {
      console.error('Failed to load payment data:', error);
    } finally {
      setLoading(false);
    }
  }, [statusFilter]);

  useEffect(() => {
    loadData();
  }, [loadData]);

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

  const successPayments = payments.filter(
    (payment) => (payment.status || '').toLowerCase() === 'completed'
  ).length;
  const failedPayments = payments.filter(
    (payment) => (payment.status || '').toLowerCase() === 'failed'
  ).length;
  const totalRevenue = payments
    .filter((payment) => (payment.status || '').toLowerCase() === 'completed')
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

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-gray-900">Payment Management</h2>
        <p className="text-gray-600 mt-1">Monitor and manage all transactions</p>
      </div>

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

      <div className="bg-white rounded-lg border border-gray-200">
        <div className="p-6">
          <div className="flex gap-4 mb-6">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="">All Status</option>
              <option value="success">Success</option>
              <option value="pending">Pending</option>
              <option value="failed">Failed</option>
              <option value="refunded">Refunded</option>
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
            <Table columns={paymentColumns} data={payments} />
          )}
        </div>
      </div>
    </div>
  );
}
