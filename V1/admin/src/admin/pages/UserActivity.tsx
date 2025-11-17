import { Activity } from 'lucide-react';

export default function UserActivity() {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-gray-900">User Activity Logs</h2>
        <p className="text-gray-600 mt-1">Monitor user behavior and browsing patterns</p>
      </div>

      <div className="bg-white rounded-lg border border-gray-200 p-12 text-center">
        <Activity size={48} className="mx-auto text-gray-400 mb-4" />
        <h3 className="text-lg font-semibold text-gray-900 mb-2">Activity Tracking</h3>
        <p className="text-gray-600 mb-4">
          Track user login/logout, browsing history, cart activity, search history, and wishlist actions
        </p>
        <p className="text-sm text-gray-500">
          Features include peak shopping hours analysis, user retention charts, and activity heatmaps
        </p>
      </div>
    </div>
  );
}