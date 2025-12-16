import { ChangeEvent, useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search, Ban, Check, Circle } from 'lucide-react';
import Table, { TableColumn } from '../components/Table';
import Badge from '../components/Badge';
import type { BadgeVariant } from '../components/Badge';
import Modal from '../components/Modal';
import { dataApi, userApi } from '../../lib/api';
import type { ActiveUserRecord, AdminUserRecord, UserActivityEntry } from '../../types/admin';

export default function UserManagement() {
  const [users, setUsers] = useState<AdminUserRecord[]>([]);
  const [activeUsers, setActiveUsers] = useState<ActiveUserRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [searchParams, setSearchParams] = useSearchParams();
  const highlightNewUsers = searchParams.get('highlight') === 'new';
  const normalizedStatusFromQuery = useMemo(() => {
    const values = searchParams
      .getAll('status')
      .map((value) => value.trim())
      .filter(Boolean);
    return values.length > 0 ? values.join(',') : '';
  }, [searchParams]);
  useEffect(() => {
    setStatusFilter(normalizedStatusFromQuery);
  }, [normalizedStatusFromQuery]);
  const [selectedUser, setSelectedUser] = useState<AdminUserRecord | null>(null);
  const [showUserModal, setShowUserModal] = useState(false);
  const [userActivity, setUserActivity] = useState<UserActivityEntry[]>([]);
  const [showActiveUsers, setShowActiveUsers] = useState(false);
  const todayKey = useMemo(() => new Date().toDateString(), []);
  const isRegisteredToday = (value?: string) => {
    if (!value) {
      return false;
    }
    return new Date(value).toDateString() === todayKey;
  };
  const handleStatusChange = (event: ChangeEvent<HTMLSelectElement>) => {
    const value = event.target.value;
    setStatusFilter(value);
    const nextParams = new URLSearchParams(searchParams);
    nextParams.delete('status');
    if (value) {
      value
        .split(',')
        .map((entry) => entry.trim())
        .filter(Boolean)
        .forEach((status) => nextParams.append('status', status));
    }
    setSearchParams(nextParams);
  };

  const loadUsers = useCallback(async (filters?: { status?: string; search?: string }) => {
    setLoading(true);
    try {
      const nextStatus = filters?.status ?? statusFilter;
      const nextSearch = filters?.search ?? searchTerm;
      const data = await dataApi.listAdminUsers({
        status: nextStatus || undefined,
        search: nextSearch || undefined,
      });
      setUsers(data);
    } catch (error) {
      console.error('Failed to load users:', error);
    } finally {
      setLoading(false);
    }
  }, [searchTerm, statusFilter]);

  const loadActiveUsers = useCallback(async () => {
    try {
      const data = await userApi.getActiveUsers();
      setActiveUsers(data);
    } catch (error) {
      console.error('Failed to load active users:', error);
    }
  }, []);

  useEffect(() => {
    loadUsers();
    loadActiveUsers();
    const interval = setInterval(loadActiveUsers, 30000);
    return () => clearInterval(interval);
  }, [loadActiveUsers, loadUsers]);

  const handleViewUser = async (user: AdminUserRecord) => {
    setSelectedUser(user);
    try {
      const activity = await dataApi.getUserActivity(String(user.id));
      setUserActivity(activity);
    } catch (error) {
      console.error('Failed to load user activity:', error);
      setUserActivity([]);
    }
    setShowUserModal(true);
  };

  const handleUpdateStatus = async (userId: string | number, newStatus: string) => {
    await userApi.updateUserStatus(String(userId), newStatus);
    loadUsers();
    setShowUserModal(false);
  };

  const getStatusBadge = (status: string) => {
    const variants: Record<string, BadgeVariant> = {
      active: 'success',
      inactive: 'warning',
      blocked: 'error',
    };
    return <Badge text={status.toUpperCase()} variant={variants[status] || 'default'} />;
  };

  const columns: TableColumn<AdminUserRecord>[] = [
    {
      header: 'User',
      accessor: (row) => (
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-400 to-blue-600 flex items-center justify-center text-white font-medium">
            {row.full_name?.charAt(0) || 'U'}
          </div>
          <div>
            <p className="font-medium text-gray-900">{row.full_name}</p>
            <p className="text-sm text-gray-500">{row.email}</p>
          </div>
        </div>
      ),
    },
    {
      header: 'Status',
      accessor: (row) => (
        <div className="flex items-center gap-2">
          {getStatusBadge(row.status)}
          {row.is_online && (
            <span className="flex items-center gap-1 text-xs text-green-600">
              <Circle size={8} fill="currentColor" />
              Online
            </span>
          )}
        </div>
      ),
    },
    {
      header: 'Location',
      accessor: (row) => (
        <span className="text-sm text-gray-700">
          {row.location_city ? `${row.location_city}, ${row.location_state}` : 'N/A'}
        </span>
      ),
    },
    {
      header: 'Device',
      accessor: (row) => <span className="text-sm text-gray-700">{row.device_type || 'N/A'}</span>,
    },
    {
      header: 'Joined',
      accessor: (row) => (
        <span className="text-sm text-gray-700">
          {new Date(row.created_at).toLocaleDateString()}
        </span>
      ),
    },
    {
      header: 'Actions',
      accessor: (row) => (
        <button
          onClick={(e) => {
            e.stopPropagation();
            handleViewUser(row);
          }}
          className="text-blue-600 hover:text-blue-700 font-medium text-sm"
        >
          View Details
        </button>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">User Management</h2>
          <p className="text-gray-600 mt-1">Manage and monitor all users</p>
        </div>
        <button
          onClick={() => setShowActiveUsers(!showActiveUsers)}
          className="px-4 py-2 bg-green-500 text-white rounded-lg hover:bg-green-600 transition-colors flex items-center gap-2"
        >
          <Circle size={8} fill="currentColor" />
          Active Users ({activeUsers.length})
        </button>
      </div>
      {highlightNewUsers && (
        <div className="rounded-md border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
          Highlighting users who registered today. Use filters to refine the view.
        </div>
      )}

      {showActiveUsers && (
        <div className="bg-white rounded-lg border border-gray-200 p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
            <Circle size={12} fill="#10b981" className="text-green-500" />
            Live Active Users
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {activeUsers.map((user) => (
              <div key={user.id} className="border border-gray-200 rounded-lg p-4">
                <p className="font-medium text-gray-900">{user.full_name}</p>
                <p className="text-sm text-gray-500">{user.email}</p>
                <div className="mt-2 flex items-center justify-between text-xs text-gray-600">
                  <span>{user.device_type || 'Unknown'}</span>
                  <span>{user.location_city || 'Unknown'}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="bg-white rounded-lg border border-gray-200 p-6">
        <div className="flex flex-wrap gap-4 mb-6">
          <div className="flex-1 min-w-64">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={20} />
              <input
                type="text"
                placeholder="Search users by name or email..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter') {
                    loadUsers();
                  }
                }}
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
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
            <option value="blocked">Blocked</option>
          </select>
          <button
            onClick={() => {
              loadUsers();
            }}
            className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
          >
            Search
          </button>
        </div>

        {loading ? (
          <div className="text-center py-12 text-gray-500">Loading users...</div>
        ) : (
          <Table
            columns={columns}
            data={users}
            onRowClick={handleViewUser}
            rowClassName={(row) =>
              highlightNewUsers && isRegisteredToday(row.created_at) ? 'bg-yellow-50' : ''
            }
          />
        )}
      </div>

      <Modal
        isOpen={showUserModal}
        onClose={() => setShowUserModal(false)}
        title={`User Details - ${selectedUser?.full_name}`}
        size="lg"
      >
        {selectedUser && (
          <div className="space-y-6">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-sm text-gray-600">Email</p>
                <p className="font-medium text-gray-900">{selectedUser.email}</p>
              </div>
              <div>
                <p className="text-sm text-gray-600">Phone</p>
                <p className="font-medium text-gray-900">{selectedUser.mobile_no || 'N/A'}</p>
              </div>
              <div>
                <p className="text-sm text-gray-600">Status</p>
                <div className="mt-1">{getStatusBadge(selectedUser.status)}</div>
              </div>
              <div>
                <p className="text-sm text-gray-600">Joined</p>
                <p className="font-medium text-gray-900">
                  {new Date(selectedUser.created_at).toLocaleDateString()}
                </p>
              </div>
              <div>
                <p className="text-sm text-gray-600">Last Seen</p>
                <p className="font-medium text-gray-900">
                  {selectedUser.last_seen_at ? new Date(selectedUser.last_seen_at).toLocaleString() : 'N/A'}
                </p>
              </div>
              <div>
                <p className="text-sm text-gray-600">Location</p>
                <p className="font-medium text-gray-900">
                  {selectedUser.location_city ? `${selectedUser.location_city}, ${selectedUser.location_state}` : 'N/A'}
                </p>
              </div>
              <div>
                <p className="text-sm text-gray-600">Device</p>
                <p className="font-medium text-gray-900">{selectedUser.device_type || 'N/A'}</p>
              </div>
            </div>

            <div>
              <h4 className="font-semibold text-gray-900 mb-3">Recent Activity</h4>
              <div className="space-y-2 max-h-64 overflow-y-auto">
                {userActivity.length > 0 ? (
                  userActivity.map((activity) => (
                    <div key={activity.id} className="border-l-2 border-blue-500 pl-4 py-2">
                      <p className="text-sm font-medium text-gray-900">{activity.activity || activity.activity_type}</p>
                      <p className="text-xs text-gray-500">
                        {(() => {
                          const timestamp = activity.createdAt ?? activity.created_at;
                          return timestamp ? new Date(timestamp).toLocaleString() : 'Unknown';
                        })()}
                      </p>
                      {activity.metadata && (
                        <p className="text-xs text-gray-600 truncate">
                          {typeof activity.metadata === 'string'
                            ? activity.metadata
                            : JSON.stringify(activity.metadata)}
                        </p>
                      )}
                    </div>
                  ))
                ) : (
                  <p className="text-sm text-gray-500">No activity recorded</p>
                )}
              </div>
            </div>

            <div className="flex gap-3 pt-4 border-t">
              {selectedUser.status !== 'active' && (
                <button
                  onClick={() => handleUpdateStatus(selectedUser.id, 'active')}
                  className="flex-1 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors flex items-center justify-center gap-2"
                >
                  <Check size={16} />
                  Activate
                </button>
              )}
              {selectedUser.status !== 'blocked' && (
                <button
                  onClick={() => handleUpdateStatus(selectedUser.id, 'blocked')}
                  className="flex-1 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors flex items-center justify-center gap-2"
                >
                  <Ban size={16} />
                  Block User
                </button>
              )}
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
