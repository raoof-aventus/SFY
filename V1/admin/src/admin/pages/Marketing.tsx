import { ChangeEvent, FormEvent, useEffect, useState } from 'react';
import { Bell, Plus, Loader2, Edit, Trash2 } from 'lucide-react';
import Table, { TableColumn } from '../components/Table';
import Badge from '../components/Badge';
import StatCard from '../components/StatCard';
import type { CouponRecord } from '../../types/admin';
import { marketingApi } from '../../lib/api';
import Modal from '../components/Modal';

type CouponFormState = {
  code: string;
  discountType: 'percentage' | 'amount';
  discountValue: string;
  usageLimit: string;
  validUntil: string;
};

type CouponFormErrors = Partial<Record<keyof CouponFormState, string>>;

const emptyCouponForm = (): CouponFormState => ({
  code: '',
  discountType: 'percentage',
  discountValue: '',
  usageLimit: '',
  validUntil: '',
});

export default function Marketing() {
  const [coupons, setCoupons] = useState<CouponRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [alert, setAlert] = useState<{ type: 'success' | 'error' | 'info'; message: string } | null>(null);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [couponForm, setCouponForm] = useState<CouponFormState>(emptyCouponForm);
  const [formErrors, setFormErrors] = useState<CouponFormErrors>({});
  const [formSubmitting, setFormSubmitting] = useState(false);
  const [formErrorMessage, setFormErrorMessage] = useState<string | null>(null);
  const [editingCoupon, setEditingCoupon] = useState<CouponRecord | null>(null);

  const loadCoupons = async () => {
    setLoading(true);
    try {
      const data = await marketingApi.getCoupons();
      setCoupons(data);
    } catch (error) {
      console.error('Failed to load coupon data:', error);
      setAlert({ type: 'error', message: 'Unable to load coupons right now.' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCoupons();
  }, []);

  const handleCreateCoupon = () => {
    setEditingCoupon(null);
    setFormErrors({});
    setFormErrorMessage(null);
    setCouponForm(emptyCouponForm());
    setIsCreateModalOpen(true);
  };

  const openEditModal = (coupon: CouponRecord) => {
    setEditingCoupon(coupon);
    setFormErrors({});
    setFormErrorMessage(null);
    setCouponForm({
      code: coupon.code,
      discountType: coupon.discount_type === 'percentage' ? 'percentage' : 'amount',
      discountValue: coupon.discount_value?.toString() ?? '',
      usageLimit: coupon.usage_limit?.toString() ?? '',
      validUntil: coupon.valid_to ? coupon.valid_to.slice(0, 10) : '',
    });
    setIsCreateModalOpen(true);
  };

  const handleDeleteCoupon = async (coupon: CouponRecord) => {
    if (!window.confirm(`Delete coupon "${coupon.code}"? This cannot be undone.`)) {
      return;
    }
    try {
      await marketingApi.deleteCoupon(coupon.id);
      setCoupons((prev) => prev.filter((row) => row.id !== coupon.id));
      setAlert({ type: 'success', message: `Coupon ${coupon.code} deleted.` });
    } catch (error) {
      setAlert({ type: 'error', message: error instanceof Error ? error.message : 'Failed to delete coupon.' });
    }
  };

  const handleToggleCouponStatus = async (coupon: CouponRecord) => {
    const currentStatus = coupon.status || 'active';
    const nextStatus = currentStatus === 'active' ? 'expired' : 'active';
    try {
      const updated = await marketingApi.updateCoupon(coupon.id, { status: nextStatus });
      setCoupons((prev) => prev.map((row) => (row.id === updated.id ? updated : row)));
      setAlert({
        type: 'success',
        message: `Coupon ${updated.code} ${updated.status === 'active' ? 'activated' : 'deactivated'}.`,
      });
    } catch (error) {
      setAlert({
        type: 'error',
        message: error instanceof Error ? error.message : 'Failed to update coupon status.',
      });
    }
  };

  const closeCreateModal = () => {
    setIsCreateModalOpen(false);
    setCouponForm(emptyCouponForm());
    setFormErrors({});
    setFormErrorMessage(null);
    setEditingCoupon(null);
  };

  const handleCouponInputChange =
    (field: keyof CouponFormState) => (event: ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
      const value = event.target.value;
      setCouponForm((prev) => ({ ...prev, [field]: value }));
    };

  const validateCouponForm = (): CouponFormErrors => {
    const errors: CouponFormErrors = {};
    if (!couponForm.code.trim()) {
      errors.code = 'Coupon code is required.';
    }
    if (!couponForm.discountValue.trim()) {
      errors.discountValue = 'Discount value is required.';
    } else {
      const value = Number(couponForm.discountValue);
      if (!Number.isFinite(value) || value <= 0) {
        errors.discountValue = 'Enter a positive number.';
      }
      if (couponForm.discountType === 'percentage' && value > 100) {
        errors.discountValue = 'Percentage cannot exceed 100.';
      }
    }
    if (couponForm.usageLimit.trim()) {
      const limit = Number(couponForm.usageLimit);
      if (!Number.isInteger(limit) || limit <= 0) {
        errors.usageLimit = 'Usage limit must be a positive integer.';
      }
    }
    if (couponForm.validUntil.trim()) {
      const date = new Date(couponForm.validUntil);
      if (Number.isNaN(date.getTime())) {
        errors.validUntil = 'Enter a valid date.';
      }
    }
    return errors;
  };

  const handleCreateCouponSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const errors = validateCouponForm();
    if (Object.keys(errors).length > 0) {
      setFormErrors(errors);
      return;
    }

    setFormSubmitting(true);
    setFormErrorMessage(null);
    const payload: Record<string, unknown> = {
      code: couponForm.code.trim(),
      discount_type: couponForm.discountType,
      discount_value: Number(couponForm.discountValue),
    };
    if (couponForm.usageLimit.trim()) {
      payload.usage_limit = Number(couponForm.usageLimit);
    }
    if (couponForm.validUntil.trim()) {
      payload.valid_to = couponForm.validUntil;
    }

    try {
      if (editingCoupon) {
        const updated = await marketingApi.updateCoupon(editingCoupon.id, payload);
        setCoupons((prev) => prev.map((row) => (row.id === updated.id ? updated : row)));
        setAlert({ type: 'success', message: `Coupon ${updated.code} updated.` });
      } else {
        const createdCoupon = await marketingApi.createCoupon(payload);
        setCoupons((prev) => [createdCoupon, ...prev]);
        setAlert({ type: 'success', message: `Coupon ${createdCoupon.code} created successfully.` });
      }
      closeCreateModal();
    } catch (error) {
      setFormErrorMessage(error instanceof Error ? error.message : 'Failed to create coupon.');
    } finally {
      setFormSubmitting(false);
    }
  };

  const couponColumns: TableColumn<CouponRecord>[] = [
    {
      header: 'Coupon Code',
      accessor: (row) => <span className="font-mono font-medium text-gray-900">{row.code}</span>,
    },
    {
      header: 'Type',
      accessor: (row) => <span className="text-sm text-gray-700 capitalize">{row.discount_type}</span>,
    },
    {
      header: 'Discount',
      accessor: (row) => (
        <span className="font-medium text-gray-900">
          {row.discount_type === 'percentage' ? `${row.discount_value}%` : `$${row.discount_value}`}
        </span>
      ),
    },
    {
      header: 'Usage',
      accessor: (row) => (
        <span className="text-sm text-gray-700">
          {row.usage_count}/{row.usage_limit || 'Unlimited'}
        </span>
      ),
    },
    {
      header: 'Valid Until',
      accessor: (row) => (
        <span className="text-sm text-gray-700">
          {row.valid_to ? new Date(row.valid_to).toLocaleDateString() : 'No expiry set'}
        </span>
      ),
    },
    {
      header: 'Status',
      accessor: (row) => {
        const variant = row.status === 'active' ? 'success' : row.status === 'expired' ? 'default' : 'warning';
        const statusLabel = (row.status ?? 'unknown').toUpperCase();
        return <Badge text={statusLabel} variant={variant} />;
      },
    },
    {
      header: 'Actions',
      accessor: (row) => (
        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={(event) => {
              event.stopPropagation();
              handleToggleCouponStatus(row);
            }}
            className="inline-flex items-center gap-1 rounded-full border border-gray-200 px-3 py-1 text-xs font-semibold text-gray-700 hover:bg-gray-50"
          >
            {row.status === 'active' ? 'Deactivate' : 'Activate'}
          </button>
          <button
            type="button"
            onClick={(event) => {
              event.stopPropagation();
              openEditModal(row);
            }}
            className="inline-flex items-center gap-1 rounded-full border border-gray-200 px-3 py-1 text-xs font-semibold text-gray-700 hover:bg-gray-50"
          >
            <Edit size={14} />
            Edit
          </button>
          <button
            type="button"
            onClick={(event) => {
              event.stopPropagation();
              handleDeleteCoupon(row);
            }}
            className="inline-flex items-center gap-1 rounded-full border border-red-200 px-3 py-1 text-xs font-semibold text-red-600 hover:bg-red-50"
          >
            <Trash2 size={14} />
            Delete
          </button>
        </div>
      ),
      className: 'text-right',
    },
  ];

  const activeCouponsCount = coupons.filter((coupon) => coupon.status === 'active').length;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Coupons & Vouchers</h2>
          <p className="text-gray-600 mt-1">Manage promotional coupon codes for your customers</p>
        </div>
        <button
          type="button"
          onClick={handleCreateCoupon}
          className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors flex items-center gap-2"
        >
          <Plus size={20} />
          Create Coupon
        </button>
      </div>

      {alert && (
        <div
          className={`rounded-lg border px-4 py-3 text-sm ${
            alert.type === 'success'
              ? 'border-green-200 bg-green-50 text-green-800'
              : alert.type === 'error'
              ? 'border-red-200 bg-red-50 text-red-800'
              : 'border-blue-200 bg-blue-50 text-blue-800'
          }`}
        >
          {alert.message}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <StatCard
          title="Total Coupons"
          value={coupons.length}
          icon={Bell}
          iconBgColor="bg-blue-100"
          iconColor="text-blue-600"
        />
        <StatCard
          title="Active Coupons"
          value={activeCouponsCount}
          icon={Bell}
          iconBgColor="bg-green-100"
          iconColor="text-green-600"
        />
      </div>

      <div className="bg-white rounded-lg border border-gray-200">
        <div className="p-6">
          {loading ? (
            <div className="text-center py-12 text-gray-500">Loading coupons...</div>
          ) : (
            <Table columns={couponColumns} data={coupons} emptyMessage="No coupons available yet" />
          )}
        </div>
      </div>
      <Modal
        isOpen={isCreateModalOpen}
        onClose={closeCreateModal}
        title={editingCoupon ? `Edit ${editingCoupon.code}` : 'Create Coupon'}
        size="md"
      >
        <form onSubmit={handleCreateCouponSubmit} className="space-y-4">
          {formErrorMessage && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
              {formErrorMessage}
            </div>
          )}
          <label className="space-y-1 text-sm font-medium text-gray-700">
            Coupon Code*
            <input
              type="text"
              value={couponForm.code}
              onChange={handleCouponInputChange('code')}
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
              placeholder="WELCOME15"
            />
            {formErrors.code && <p className="text-xs text-red-600">{formErrors.code}</p>}
          </label>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <label className="space-y-1 text-sm font-medium text-gray-700">
              Discount Type*
              <select
                value={couponForm.discountType}
                onChange={handleCouponInputChange('discountType')}
                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
              >
                <option value="percentage">Percentage</option>
                <option value="amount">Fixed amount</option>
              </select>
            </label>
            <label className="space-y-1 text-sm font-medium text-gray-700">
              Discount Value*
              <input
                type="number"
                min={0.01}
                step={0.01}
                value={couponForm.discountValue}
                onChange={handleCouponInputChange('discountValue')}
                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
                placeholder="15"
              />
              {formErrors.discountValue && <p className="text-xs text-red-600">{formErrors.discountValue}</p>}
            </label>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <label className="space-y-1 text-sm font-medium text-gray-700">
              Usage Limit
              <input
                type="number"
                min={1}
                value={couponForm.usageLimit}
                onChange={handleCouponInputChange('usageLimit')}
                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
                placeholder="Leave blank for unlimited"
              />
              {formErrors.usageLimit && <p className="text-xs text-red-600">{formErrors.usageLimit}</p>}
            </label>
            <label className="space-y-1 text-sm font-medium text-gray-700">
              Valid Until
              <input
                type="date"
                value={couponForm.validUntil}
                onChange={handleCouponInputChange('validUntil')}
                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
              />
              {formErrors.validUntil && <p className="text-xs text-red-600">{formErrors.validUntil}</p>}
            </label>
          </div>

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={closeCreateModal}
              className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-semibold text-gray-700 hover:bg-gray-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={formSubmitting}
              className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {formSubmitting && <Loader2 size={16} className="animate-spin" />}
              {editingCoupon ? 'Update Coupon' : 'Create Coupon'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
