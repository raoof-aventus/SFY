import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Users, ShoppingCart, IndianRupee, TrendingUp, UserCheck } from 'lucide-react';
import StatCard from '../components/StatCard';
import Chart from '../components/Chart';
import { dashboardApi } from '../../lib/api';
import type { ChartDatum, DashboardOverview, TrafficSource } from '../../types/admin';

const DEFAULT_DASHBOARD_DATA: DashboardOverview = {
  totalUsers: 0,
  activeUsers: 0,
  newUsersToday: 0,
  totalOrders: 0,
  revenueToday: 0,
  pendingOrders: 0,
  lowStockAlerts: 0,
  lowStockProducts: [],
};

type QueryParams = Record<string, string | string[] | undefined>;

const buildPathWithQuery = (path: string, params?: QueryParams) => {
  if (!params) {
    return path;
  }
  const searchParams = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value === undefined || value === null) {
      return;
    }
    if (Array.isArray(value)) {
      value.forEach((item) => {
        const resolved = item?.toString().trim();
        if (resolved) {
          searchParams.append(key, resolved);
        }
      });
      return;
    }
    const resolved = value.toString().trim();
    if (resolved) {
      searchParams.append(key, resolved);
    }
  });
  const queryString = searchParams.toString();
  return queryString ? `${path}?${queryString}` : path;
};

const formatTrafficLabel = (entry: TrafficSource) => {
  const parts = [];
  if (entry.state) {
    parts.push(entry.state);
  }
  if (entry.country) {
    parts.push(entry.country);
  }
  return parts.length > 0 ? parts.join(' / ') : 'Unknown location';
};
const formatCurrency = (amount: number) =>
  new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount);

export default function Dashboard() {
  const [data, setData] = useState<DashboardOverview | null>(null);
  const [salesData, setSalesData] = useState<ChartDatum[]>([]);
  const [trafficData, setTrafficData] = useState<ChartDatum[]>([]);
  const [trafficSources, setTrafficSources] = useState<TrafficSource[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const navigate = useNavigate();
  const goToUsers = useCallback(
    (params?: QueryParams) => navigate(buildPathWithQuery('/users', params)),
    [navigate]
  );
  const goToOrders = useCallback(
    (params?: QueryParams) => navigate(buildPathWithQuery('/orders', params)),
    [navigate]
  );
  const goToPayments = useCallback(() => navigate('/payments'), [navigate]);
  const topTrafficSources = useMemo(() => {
    if (trafficSources.length === 0) {
      return [];
    }
    return [...trafficSources]
      .sort((a, b) => (b.user_count || 0) - (a.user_count || 0))
      .slice(0, 5);
  }, [trafficSources]);
  const topTrafficMax = useMemo(
    () => topTrafficSources.reduce((max, entry) => Math.max(max, entry.user_count || 0), 0) || 1,
    [topTrafficSources]
  );

  const loadDashboardData = useCallback(async () => {
    setLoading(true);
    try {
      setErrorMessage(null);
      const [overview, sales, traffic] = await Promise.all([
        dashboardApi.getOverview(),
        dashboardApi.getSalesData('daily'),
        dashboardApi.getTrafficSources(),
      ]);

      const recentSales = sales.slice(-30);
      setData(overview);
      setSalesData(recentSales.map((entry) => ({ label: entry.date, value: entry.total_revenue || 0 })));
      setTrafficData(
        traffic.map((entry) => ({
          label: formatTrafficLabel(entry),
          value: entry.user_count || 0,
        }))
      );
      setTrafficSources(traffic);
    } catch (error) {
      console.error('Failed to load dashboard data:', error);
      setErrorMessage('Unable to load dashboard data. Showing the last known values.');
      setData((previous) => previous ?? DEFAULT_DASHBOARD_DATA);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboardData();
  }, [loadDashboardData]);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-gray-500">Loading dashboard...</div>
      </div>
    );
  }

  const currentData = data ?? DEFAULT_DASHBOARD_DATA;

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-gray-900"> Dashboard Overview </h2>
        <p className="text-gray-600 mt-1"> Monitoring Users Data </p>
      </div>

      {errorMessage && (
        <div className="p-4 border border-red-200 bg-red-50 text-sm text-red-700 rounded-lg">
          {errorMessage}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard
          title="Total Users"
          value={currentData.totalUsers.toLocaleString()}
          icon={Users}
          iconBgColor="bg-blue-100"
          iconColor="text-blue-600"
          onClick={() => goToUsers()}
        />
        <StatCard
          title="Active Users"
          value={currentData.activeUsers.toLocaleString()}
          icon={UserCheck}
          iconBgColor="bg-green-100"
          iconColor="text-green-600"
          onClick={() => goToUsers({ status: 'active' })}
        />
        <StatCard
          title="New Users Today"
          value={currentData.newUsersToday.toLocaleString()}
          icon={TrendingUp}
          iconBgColor="bg-purple-100"
          iconColor="text-purple-600"
          onClick={() => goToUsers({ highlight: 'new' })}
        />
        <StatCard
          title="Total Orders"
          value={currentData.totalOrders.toLocaleString()}
          icon={ShoppingCart}
          iconBgColor="bg-orange-100"
          iconColor="text-orange-600"
          onClick={() => goToOrders()}
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard
          title="Revenue Today"
          value={formatCurrency(currentData.revenueToday)}
          icon={IndianRupee}
          iconBgColor="bg-green-100"
          iconColor="text-green-600"
          onClick={goToPayments}
        />
        <StatCard
          title="Pending Orders"
          value={currentData.pendingOrders.toLocaleString()}
          icon={ShoppingCart}
          iconBgColor="bg-yellow-100"
          iconColor="text-yellow-600"
          onClick={() => goToOrders({ status: ['pending', 'processing'] })}
        />
        
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-lg border border-gray-200 p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Sales Trend (Last 30 Days)</h3>
          {salesData.length > 0 ? (
            <Chart data={salesData} type="bar" height={250} />
          ) : (
            <div className="h-64 flex items-center justify-center text-gray-500">
              No sales data available
            </div>
          )}
        </div>

        <div className="bg-white rounded-lg border border-gray-200 p-6"style={{display:'none'}}
      >
          <h3 className="text-lg font-semibold text-gray-900 mb-4">
            Traffic Sources (Country / State)
          </h3>
          {trafficData.length > 0 ? (
            <>
              <Chart data={trafficData} type="bar" height={250} />
              <div className="mt-6 space-y-3">
                {topTrafficSources.map((entry) => {
                  const locationKey = `${entry.country || 'unknown'}-${entry.state || 'unknown'}`;
                  return (
                    <div key={locationKey} className="space-y-1">
                      <div className="flex items-center justify-between gap-4">
                        <div>
                          <p className="text-sm font-medium text-gray-900">{formatTrafficLabel(entry)}</p>
                          <p className="text-xs text-gray-500">
                            {entry.country || 'Country unavailable'}
                          </p>
                        </div>
                        <span className="text-sm font-semibold text-gray-900">
                          {(entry.user_count || 0).toLocaleString()} users
                        </span>
                      </div>
                      <div className="h-1.5 bg-gray-200 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-gradient-to-r from-blue-500 to-sky-500"
                          style={{ width: `${((entry.user_count || 0) / topTrafficMax) * 100}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          ) : (
            <div className="h-64 flex items-center justify-center text-gray-500">
              No traffic data available
            </div>
          )}
        </div>
      </div>

      
      
    </div>
  );
}
