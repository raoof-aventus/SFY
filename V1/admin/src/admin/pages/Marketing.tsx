import { useCallback, useEffect, useState } from 'react';
import { Megaphone, Mail, Bell, Plus } from 'lucide-react';
import Table, { TableColumn } from '../components/Table';
import Badge from '../components/Badge';
import type { BadgeVariant } from '../components/Badge';
import StatCard from '../components/StatCard';
import { marketingApi } from '../../lib/api';
import type { CampaignRecord, CouponRecord } from '../../types/admin';

export default function Marketing() {
  const [campaigns, setCampaigns] = useState<CampaignRecord[]>([]);
  const [coupons, setCoupons] = useState<CouponRecord[]>([]);
  const [activeTab, setActiveTab] = useState<'campaigns' | 'coupons'>('campaigns');
  const [loading, setLoading] = useState(true);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      if (activeTab === 'campaigns') {
        const data = await marketingApi.getCampaigns();
        setCampaigns(data);
      } else {
        const data = await marketingApi.getCoupons();
        setCoupons(data);
      }
    } catch (error) {
      console.error('Failed to load marketing data:', error);
    } finally {
      setLoading(false);
    }
  }, [activeTab]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const getStatusBadge = (status: string) => {
    const variants: Record<string, BadgeVariant> = {
      draft: 'default',
      scheduled: 'warning',
      active: 'success',
      completed: 'info',
      paused: 'warning',
    };
    return <Badge text={status.toUpperCase()} variant={variants[status] || 'default'} />;
  };

  const campaignColumns: TableColumn<CampaignRecord>[] = [
    {
      header: 'Campaign Name',
      accessor: (row) => (
        <div>
          <p className="font-medium text-gray-900">{row.name}</p>
          <p className="text-sm text-gray-500">{row.type}</p>
        </div>
      ),
    },
    {
      header: 'Status',
      accessor: (row) => getStatusBadge(row.status),
    },
    {
      header: 'Sent',
      accessor: (row) => <span className="text-sm text-gray-700">{row.sent_count || 0}</span>,
    },
    {
      header: 'Opened',
      accessor: (row) => <span className="text-sm text-gray-700">{row.open_count || 0}</span>,
    },
    {
      header: 'Clicked',
      accessor: (row) => <span className="text-sm text-gray-700">{row.click_count || 0}</span>,
    },
    {
      header: 'Created',
      accessor: (row) => (
        <span className="text-sm text-gray-700">
          {new Date(row.created_at).toLocaleDateString()}
        </span>
      ),
    },
  ];

  const couponColumns: TableColumn<CouponRecord>[] = [
    {
      header: 'Coupon Code',
      accessor: (row) => (
        <span className="font-mono font-medium text-gray-900">{row.code}</span>
      ),
    },
    {
      header: 'Type',
      accessor: (row) => (
        <span className="text-sm text-gray-700 capitalize">{row.discount_type}</span>
      ),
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
          {new Date(row.valid_until).toLocaleDateString()}
        </span>
      ),
    },
    {
      header: 'Status',
      accessor: (row) => (
        <Badge text={row.is_active ? 'ACTIVE' : 'INACTIVE'} variant={row.is_active ? 'success' : 'default'} />
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Marketing & Campaigns</h2>
          <p className="text-gray-600 mt-1">Manage marketing campaigns and promotional codes</p>
        </div>
        <button className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors flex items-center gap-2">
          <Plus size={20} />
          Create {activeTab === 'campaigns' ? 'Campaign' : 'Coupon'}
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <StatCard
          title="Active Campaigns"
          value={campaigns.filter((campaign) => campaign.status === 'active').length}
          icon={Megaphone}
          iconBgColor="bg-purple-100"
          iconColor="text-purple-600"
        />
        <StatCard
          title="Total Emails Sent"
          value={campaigns.reduce((sum, campaign) => sum + (campaign.sent_count || 0), 0)}
          icon={Mail}
          iconBgColor="bg-blue-100"
          iconColor="text-blue-600"
        />
        <StatCard
          title="Active Coupons"
          value={coupons.filter((coupon) => coupon.is_active).length}
          icon={Bell}
          iconBgColor="bg-green-100"
          iconColor="text-green-600"
        />
      </div>

      <div className="bg-white rounded-lg border border-gray-200">
        <div className="border-b border-gray-200">
          <div className="flex gap-4 px-6 pt-4">
            <button
              onClick={() => setActiveTab('campaigns')}
              className={`pb-4 px-4 font-medium text-sm border-b-2 transition-colors ${
                activeTab === 'campaigns'
                  ? 'border-blue-600 text-blue-600'
                  : 'border-transparent text-gray-600 hover:text-gray-900'
              }`}
            >
              Campaigns
            </button>
            <button
              onClick={() => setActiveTab('coupons')}
              className={`pb-4 px-4 font-medium text-sm border-b-2 transition-colors ${
                activeTab === 'coupons'
                  ? 'border-blue-600 text-blue-600'
                  : 'border-transparent text-gray-600 hover:text-gray-900'
              }`}
            >
              Coupons
            </button>
          </div>
        </div>

        <div className="p-6">
          {loading ? (
            <div className="text-center py-12 text-gray-500">Loading data...</div>
          ) : activeTab === 'campaigns' ? (
            <Table columns={campaignColumns} data={campaigns} />
          ) : (
            <Table columns={couponColumns} data={coupons} />
          )}
        </div>
      </div>
    </div>
  );
}
