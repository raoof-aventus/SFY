import { useEffect, useState } from 'react';
import { Star, Check, X } from 'lucide-react';
import Table from '../components/Table';
import Badge from '../components/Badge';
import { reviewApi } from '../../lib/api';

export default function Reviews() {
  const [reviews, setReviews] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('pending');

  useEffect(() => {
    loadReviews();
  }, [statusFilter]);

  const loadReviews = async () => {
    setLoading(true);
    try {
      const data = await reviewApi.getReviews({ status: statusFilter });
      setReviews(data);
    } catch (error) {
      console.error('Failed to load reviews:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateStatus = async (reviewId: string, status: string) => {
    await reviewApi.updateReviewStatus(reviewId, status, 'admin-id');
    loadReviews();
  };

  const getStatusBadge = (status: string) => {
    const variants: any = {
      pending: 'warning',
      approved: 'success',
      rejected: 'error',
    };
    return <Badge text={status.toUpperCase()} variant={variants[status] || 'default'} />;
  };

  const renderStars = (rating: number) => {
    return (
      <div className="flex gap-1">
        {[1, 2, 3, 4, 5].map((star) => (
          <Star
            key={star}
            size={16}
            className={star <= rating ? 'text-yellow-400 fill-yellow-400' : 'text-gray-300'}
          />
        ))}
      </div>
    );
  };

  const columns = [
    {
      header: 'Product',
      accessor: (row: any) => (
        <span className="text-sm text-gray-900">{row.products?.name}</span>
      ),
    },
    {
      header: 'Customer',
      accessor: (row: any) => (
        <span className="text-sm text-gray-700">{row.users?.full_name}</span>
      ),
    },
    {
      header: 'Rating',
      accessor: (row: any) => renderStars(row.rating),
    },
    {
      header: 'Review',
      accessor: (row: any) => (
        <div className="max-w-md">
          {row.title && <p className="font-medium text-gray-900 text-sm">{row.title}</p>}
          <p className="text-sm text-gray-600 truncate">{row.comment}</p>
        </div>
      ),
    },
    {
      header: 'Status',
      accessor: (row: any) => getStatusBadge(row.status),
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
        row.status === 'pending' ? (
          <div className="flex gap-2">
            <button
              onClick={(e) => {
                e.stopPropagation();
                handleUpdateStatus(row.id, 'approved');
              }}
              className="text-green-600 hover:text-green-700"
              title="Approve"
            >
              <Check size={18} />
            </button>
            <button
              onClick={(e) => {
                e.stopPropagation();
                handleUpdateStatus(row.id, 'rejected');
              }}
              className="text-red-600 hover:text-red-700"
              title="Reject"
            >
              <X size={18} />
            </button>
          </div>
        ) : null
      ),
    },
  ];

  const pendingCount = reviews.filter(r => r.status === 'pending').length;

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-gray-900">Review Management</h2>
        <p className="text-gray-600 mt-1">Moderate customer reviews and ratings</p>
      </div>

      {pendingCount > 0 && (
        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
          <p className="text-yellow-800 font-medium">
            You have {pendingCount} pending review{pendingCount !== 1 ? 's' : ''} waiting for approval
          </p>
        </div>
      )}

      <div className="bg-white rounded-lg border border-gray-200 p-6">
        <div className="flex gap-4 mb-6">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          >
            <option value="pending">Pending</option>
            <option value="approved">Approved</option>
            <option value="rejected">Rejected</option>
            <option value="">All Status</option>
          </select>
        </div>

        {loading ? (
          <div className="text-center py-12 text-gray-500">Loading reviews...</div>
        ) : (
          <Table columns={columns} data={reviews} />
        )}
      </div>
    </div>
  );
}