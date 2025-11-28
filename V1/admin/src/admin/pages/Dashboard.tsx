import { useEffect, useState } from 'react';
import { Users, ShoppingCart, IndianRupee, AlertTriangle, TrendingUp, UserCheck } from 'lucide-react';
import StatCard from '../components/StatCard';
import Chart from '../components/Chart';
import { dashboardApi } from '../../lib/api';

interface DashboardData {
  totalUsers: number;
  activeUsers: number;
  newUsersToday: number;
  totalOrders: number;
  revenueToday: number;
  pendingOrders: number;
  lowStockAlerts: number;
  lowStockProducts: any[];
}

const formatCurrency = (amount: number) =>
  new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount);

export default function Dashboard() {
  const defaultData: DashboardData = {
    totalUsers: 0,
    activeUsers: 0,
    newUsersToday: 0,
    totalOrders: 0,
    revenueToday: 0,
    pendingOrders: 0,
    lowStockAlerts: 0,
    lowStockProducts: [],
  };

  const [data, setData] = useState<DashboardData | null>(null);
  const [salesData, setSalesData] = useState<any[]>([]);
  const [trafficData, setTrafficData] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    loadDashboardData();
  }, []);

  const loadDashboardData = async () => {
    setLoading(true);
    try {
      setErrorMessage(null);
      const [overview, sales, traffic] = (await Promise.all([
        dashboardApi.getOverview(),
        dashboardApi.getSalesData('daily'),
        dashboardApi.getTrafficSources(),
      ])) as [DashboardData, any[], any[]];

      setData(overview);
      setSalesData(sales.map((s: any) => ({ label: s.date, value: s.total_revenue || 0 })));
      setTrafficData(traffic.map((t: any) => ({ label: t.source, value: t.visits })));
    } catch (error) {
      console.error('Failed to load dashboard data:', error);
      setErrorMessage('Unable to load dashboard data. Showing the last known values.');
      if (!data) {
        setData(defaultData);
      }
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-gray-500">Loading dashboard...</div>
      </div>
    );
  }

  const currentData = data ?? defaultData;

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
        />
        <StatCard
          title="Active Users"
          value={currentData.activeUsers.toLocaleString()}
          icon={UserCheck}
          iconBgColor="bg-green-100"
          iconColor="text-green-600"
        />
        <StatCard
          title="New Users Today"
          value={currentData.newUsersToday.toLocaleString()}
          icon={TrendingUp}
          iconBgColor="bg-purple-100"
          iconColor="text-purple-600"
        />
        <StatCard
          title="Total Orders"
          value={currentData.totalOrders.toLocaleString()}
          icon={ShoppingCart}
          iconBgColor="bg-orange-100"
          iconColor="text-orange-600"
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard
          title="Revenue Today"
          value={formatCurrency(currentData.revenueToday)}
          icon={IndianRupee}
          iconBgColor="bg-green-100"
          iconColor="text-green-600"
        />
        <StatCard
          title="Pending Orders"
          value={currentData.pendingOrders.toLocaleString()}
          icon={ShoppingCart}
          iconBgColor="bg-yellow-100"
          iconColor="text-yellow-600"
        />
        <StatCard
          title="Low Stock Alerts"
          value={currentData.lowStockAlerts.toLocaleString()}
          icon={AlertTriangle}
          iconBgColor="bg-red-100"
          iconColor="text-red-600"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-lg border border-gray-200 p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Sales Trend (Last 7 Days)</h3>
          {salesData.length > 0 ? (
            <Chart data={salesData} type="bar" height={250} />
          ) : (
            <div className="h-64 flex items-center justify-center text-gray-500">
              No sales data available
            </div>
          )}
        </div>

        <div className="bg-white rounded-lg border border-gray-200 p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Traffic Sources</h3>
          {trafficData.length > 0 ? (
            <Chart data={trafficData} type="bar" height={250} />
          ) : (
            <div className="h-64 flex items-center justify-center text-gray-500">
              No traffic data available
            </div>
          )}
        </div>
      </div>

      {currentData.lowStockProducts.length > 0 && (
        <div className="bg-white rounded-lg border border-gray-200 p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
            <AlertTriangle className="text-red-500" size={20} />
            Low Stock Alerts
          </h3>
          <div className="space-y-2">
            {currentData.lowStockProducts.slice(0, 5).map((item: any) => (
              <div key={item.product_id} className="flex items-center justify-between py-2 border-b border-gray-100 last:border-0">
                <span className="text-sm text-gray-700">{item.products?.name}</span>
                <span className="text-sm font-medium text-red-600">{item.stock_quantity} units left</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
