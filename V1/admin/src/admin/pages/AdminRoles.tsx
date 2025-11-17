import { useEffect, useState } from 'react';
import { Shield, Users, Lock } from 'lucide-react';
import Table from '../components/Table';
import StatCard from '../components/StatCard';
import { adminApi } from '../../lib/api';

export default function AdminRoles() {
  const [adminUsers, setAdminUsers] = useState<any[]>([]);
  const [roles, setRoles] = useState<any[]>([]);
  const [permissions, setPermissions] = useState<any[]>([]);
  const [activeTab, setActiveTab] = useState<'users' | 'roles' | 'permissions'>('users');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadData();
  }, [activeTab]);

  const loadData = async () => {
    setLoading(true);
    try {
      if (activeTab === 'users') {
        const data = await adminApi.getAdminUsers();
        setAdminUsers(data);
      } else if (activeTab === 'roles') {
        const data = await adminApi.getRoles();
        setRoles(data);
      } else {
        const data = await adminApi.getPermissions();
        setPermissions(data);
      }
    } catch (error) {
      console.error('Failed to load admin data:', error);
    } finally {
      setLoading(false);
    }
  };

  const adminUserColumns = [
    {
      header: 'Admin User',
      accessor: (row: any) => (
        <div>
          <p className="font-medium text-gray-900">{row.full_name}</p>
          <p className="text-sm text-gray-500">{row.email}</p>
        </div>
      ),
    },
    {
      header: 'Roles',
      accessor: (row: any) => (
        <div className="flex flex-wrap gap-1">
          {row.admin_user_roles?.map((ur: any, i: number) => (
            <span key={i} className="px-2 py-0.5 text-xs bg-blue-100 text-blue-800 rounded">
              {ur.admin_roles?.name}
            </span>
          ))}
        </div>
      ),
    },
    {
      header: 'Status',
      accessor: (row: any) => (
        <span className={`text-sm font-medium ${row.is_active ? 'text-green-600' : 'text-gray-400'}`}>
          {row.is_active ? 'Active' : 'Inactive'}
        </span>
      ),
    },
    {
      header: 'Last Login',
      accessor: (row: any) => (
        <span className="text-sm text-gray-700">
          {row.last_login ? new Date(row.last_login).toLocaleDateString() : 'Never'}
        </span>
      ),
    },
  ];

  const roleColumns = [
    {
      header: 'Role Name',
      accessor: (row: any) => (
        <div>
          <p className="font-medium text-gray-900">{row.name}</p>
          <p className="text-sm text-gray-500">{row.description}</p>
        </div>
      ),
    },
    {
      header: 'Type',
      accessor: (row: any) => (
        <span className="text-sm text-gray-700">{row.is_system_role ? 'System' : 'Custom'}</span>
      ),
    },
    {
      header: 'Created',
      accessor: (row: any) => (
        <span className="text-sm text-gray-700">
          {new Date(row.created_at).toLocaleDateString()}
        </span>
      ),
    },
  ];

  const permissionColumns = [
    {
      header: 'Permission',
      accessor: (row: any) => (
        <div>
          <p className="font-medium text-gray-900">{row.name}</p>
          <p className="text-sm text-gray-500">{row.description}</p>
        </div>
      ),
    },
    {
      header: 'Resource',
      accessor: (row: any) => (
        <span className="text-sm text-gray-700 capitalize">{row.resource}</span>
      ),
    },
    {
      header: 'Action',
      accessor: (row: any) => (
        <span className="text-sm text-gray-700 capitalize">{row.action}</span>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-gray-900">Roles & Permissions</h2>
        <p className="text-gray-600 mt-1">Manage admin access and permissions</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <StatCard
          title="Total Admins"
          value={adminUsers.length}
          icon={Users}
          iconBgColor="bg-blue-100"
          iconColor="text-blue-600"
        />
        <StatCard
          title="Total Roles"
          value={roles.length}
          icon={Shield}
          iconBgColor="bg-purple-100"
          iconColor="text-purple-600"
        />
        <StatCard
          title="Permissions"
          value={permissions.length}
          icon={Lock}
          iconBgColor="bg-green-100"
          iconColor="text-green-600"
        />
      </div>

      <div className="bg-white rounded-lg border border-gray-200">
        <div className="border-b border-gray-200">
          <div className="flex gap-4 px-6 pt-4">
            <button
              onClick={() => setActiveTab('users')}
              className={`pb-4 px-4 font-medium text-sm border-b-2 transition-colors ${
                activeTab === 'users'
                  ? 'border-blue-600 text-blue-600'
                  : 'border-transparent text-gray-600 hover:text-gray-900'
              }`}
            >
              Admin Users
            </button>
            <button
              onClick={() => setActiveTab('roles')}
              className={`pb-4 px-4 font-medium text-sm border-b-2 transition-colors ${
                activeTab === 'roles'
                  ? 'border-blue-600 text-blue-600'
                  : 'border-transparent text-gray-600 hover:text-gray-900'
              }`}
            >
              Roles
            </button>
            <button
              onClick={() => setActiveTab('permissions')}
              className={`pb-4 px-4 font-medium text-sm border-b-2 transition-colors ${
                activeTab === 'permissions'
                  ? 'border-blue-600 text-blue-600'
                  : 'border-transparent text-gray-600 hover:text-gray-900'
              }`}
            >
              Permissions
            </button>
          </div>
        </div>

        <div className="p-6">
          {loading ? (
            <div className="text-center py-12 text-gray-500">Loading data...</div>
          ) : (
            <Table
              columns={
                activeTab === 'users'
                  ? adminUserColumns
                  : activeTab === 'roles'
                  ? roleColumns
                  : permissionColumns
              }
              data={
                activeTab === 'users'
                  ? adminUsers
                  : activeTab === 'roles'
                  ? roles
                  : permissions
              }
            />
          )}
        </div>
      </div>
    </div>
  );
}