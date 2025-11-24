import { useEffect, useMemo, useState } from 'react';
import { Shield, Users, Lock } from 'lucide-react';
import Table from '../components/Table';
import StatCard from '../components/StatCard';
import { adminApi } from '../../lib/api';
import type { AdminPermission, AdminRoleSummary, AdminUserSummary } from '../../lib/api';

type TabKey = 'users' | 'roles' | 'permissions';

export default function AdminRoles() {
  const [adminUsers, setAdminUsers] = useState<AdminUserSummary[]>([]);
  const [roles, setRoles] = useState<AdminRoleSummary[]>([]);
  const [permissions, setPermissions] = useState<AdminPermission[]>([]);
  const [activeTab, setActiveTab] = useState<TabKey>('users');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const [userData, roleData, permissionData] = await Promise.all([
          adminApi.getAdminUsers(),
          adminApi.getRoles(),
          adminApi.getPermissions(),
        ]);
        setAdminUsers(userData);
        setRoles(roleData);
        setPermissions(permissionData);
      } catch (error) {
        console.error('Failed to load admin access data', error);
      } finally {
        setLoading(false);
      }
    };

    load();
  }, []);

  const permissionsByRole = useMemo(() => {
    const map = new Map<number, AdminPermission[]>();
    roles.forEach((role) => {
      if (role.permissions) {
        map.set(role.id, role.permissions);
      }
    });
    return map;
  }, [roles]);

  const roleNamesByPermission = useMemo(() => {
    const assignment: Record<string, string[]> = {};
    roles.forEach((role) => {
      role.permissions?.forEach((permission) => {
        assignment[permission.resource] = assignment[permission.resource] || [];
        assignment[permission.resource].push(role.name);
      });
    });
    return assignment;
  }, [roles]);

  const adminUserColumns = [
    {
      header: 'Admin User',
      accessor: (row: AdminUserSummary) => (
        <div>
          <p className="font-medium text-gray-900">{row.full_name}</p>
          <p className="text-sm text-gray-500">{row.email}</p>
        </div>
      ),
    },
    {
      header: 'Roles',
      accessor: (row: AdminUserSummary) => (
        <div className="flex flex-wrap gap-1">
          {(row.roles || []).map((role) => (
            <span key={role.id} className="px-2 py-0.5 text-xs bg-blue-100 text-blue-700 rounded-full">
              {role.name}
            </span>
          ))}
        </div>
      ),
    },
    {
      header: 'Status',
      accessor: (row: AdminUserSummary) => (
        <span className={`text-sm font-medium ${row.is_active ? 'text-green-600' : 'text-gray-400'}`}>
          {row.is_active ? 'Active' : 'Inactive'}
        </span>
      ),
    },
    {
      header: 'Last Login',
      accessor: (row: AdminUserSummary) => (
        <span className="text-sm text-gray-700">{row.last_login ? new Date(row.last_login).toLocaleString() : '—'}</span>
      ),
    },
  ];

  const roleColumns = [
    {
      header: 'Role Name',
      accessor: (row: AdminRoleSummary) => (
        <div>
          <p className="font-medium text-gray-900">{row.name}</p>
          <p className="text-sm text-gray-500">{row.description}</p>
        </div>
      ),
    },
    {
      header: 'Panels',
      accessor: (row: AdminRoleSummary) => (
        <div className="flex flex-wrap gap-1">
          {(permissionsByRole.get(row.id) || []).map((permission) => (
            <span key={permission.id} className="px-2 py-0.5 text-xs bg-gray-100 text-gray-700 rounded">
              {permission.name}
            </span>
          ))}
        </div>
      ),
    },
  ];

  const permissionColumns = [
    {
      header: 'Feature',
      accessor: (row: AdminPermission) => (
        <div>
          <p className="font-medium text-gray-900">{row.name}</p>
          <p className="text-sm text-gray-500">{row.description}</p>
        </div>
      ),
    },
    {
      header: 'Route',
      accessor: (row: AdminPermission) => (
        <span className="text-sm text-gray-700">{(row.metadata as { path?: string } | undefined)?.path || `/${row.resource}`}</span>
      ),
    },
    {
      header: 'Roles With Access',
      accessor: (row: AdminPermission) => (
        <div className="flex flex-wrap gap-1">
          {(roleNamesByPermission[row.resource] || []).map((roleName) => (
            <span key={roleName} className="px-2 py-0.5 text-xs bg-purple-100 text-purple-700 rounded">
              {roleName}
            </span>
          ))}
        </div>
      ),
    },
  ];

  const statCards = [
    { title: 'Total Admins', value: adminUsers.length, icon: Users, iconBgColor: 'bg-blue-100', iconColor: 'text-blue-600' },
    { title: 'Total Roles', value: roles.length, icon: Shield, iconBgColor: 'bg-purple-100', iconColor: 'text-purple-600' },
    { title: 'Permissions', value: permissions.length, icon: Lock, iconBgColor: 'bg-green-100', iconColor: 'text-green-600' },
  ];

  const currentColumns = activeTab === 'users' ? adminUserColumns : activeTab === 'roles' ? roleColumns : permissionColumns;
  const currentData = activeTab === 'users' ? adminUsers : activeTab === 'roles' ? roles : permissions;

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-gray-900">Roles & Permissions</h2>
        <p className="text-gray-600 mt-1">Data is pulled directly from the backend access tables.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {statCards.map((card) => (
          <StatCard key={card.title} {...card} />
        ))}
      </div>

      <div className="bg-white rounded-lg border border-gray-200">
        <div className="border-b border-gray-200">
          <div className="flex gap-4 px-6 pt-4">
            {(['users', 'roles', 'permissions'] as TabKey[]).map((tab) => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`pb-4 px-4 font-medium text-sm border-b-2 transition-colors ${
                  activeTab === tab ? 'border-blue-600 text-blue-600' : 'border-transparent text-gray-600 hover:text-gray-900'
                }`}
              >
                {tab === 'users' ? 'Admin Users' : tab === 'roles' ? 'Roles' : 'Permissions'}
              </button>
            ))}
          </div>
        </div>

        <div className="p-6">
          {loading ? (
            <div className="text-center py-12 text-gray-500">Loading access data...</div>
          ) : (
            <Table columns={currentColumns} data={currentData} />
          )}
        </div>
      </div>
    </div>
  );
}
