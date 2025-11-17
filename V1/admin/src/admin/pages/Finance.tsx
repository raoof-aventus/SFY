import { TrendingUp, DollarSign } from 'lucide-react';
import StatCard from '../components/StatCard';

export default function Finance() {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-gray-900">Finance Dashboard</h2>
        <p className="text-gray-600 mt-1">Financial reports and analytics</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard
          title="Total Revenue"
          value="$0.00"
          icon={DollarSign}
          iconBgColor="bg-green-100"
          iconColor="text-green-600"
        />
        <StatCard
          title="Profit"
          value="$0.00"
          icon={TrendingUp}
          iconBgColor="bg-blue-100"
          iconColor="text-blue-600"
        />
        <StatCard
          title="Expenses"
          value="$0.00"
          icon={DollarSign}
          iconBgColor="bg-red-100"
          iconColor="text-red-600"
        />
        <StatCard
          title="Net Profit"
          value="$0.00"
          icon={TrendingUp}
          iconBgColor="bg-purple-100"
          iconColor="text-purple-600"
        />
      </div>

      <div className="bg-white rounded-lg border border-gray-200 p-12 text-center">
        <DollarSign size={48} className="mx-auto text-gray-400 mb-4" />
        <h3 className="text-lg font-semibold text-gray-900 mb-2">Financial Reports</h3>
        <p className="text-gray-600 mb-4">
          Comprehensive financial management including profit/loss reports, vendor payouts, transaction audits, and GST/Tax reports
        </p>
        <p className="text-sm text-gray-500">
          Connect your accounting system for real-time financial insights
        </p>
      </div>
    </div>
  );
}