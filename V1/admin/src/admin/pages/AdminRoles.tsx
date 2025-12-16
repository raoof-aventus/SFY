import { FormEvent, useCallback, useEffect, useMemo, useState } from 'react';
import { Shield, Users, Lock } from 'lucide-react';
import Table, { TableColumn } from '../components/Table';
import StatCard from '../components/StatCard';
import Modal from '../components/Modal';
import { adminApi } from '../../lib/api';
import type { AdminPermission, AdminRoleSummary, AdminUserSummary } from '../../lib/api';
import { useAuth } from '../../lib/authContext';

type TabKey = 'users' | 'roles' | 'permissions';

type PermissionModalState =
  | { mode: 'create' }
  | { mode: 'edit'; permission: AdminPermission };

export default function AdminRoles() {
  const [adminUsers, setAdminUsers] = useState<AdminUserSummary[]>([]);
  const [roles, setRoles] = useState<AdminRoleSummary[]>([]);
  const [permissions, setPermissions] = useState<AdminPermission[]>([]);
  const [activeTab, setActiveTab] = useState<TabKey>('users');
  const [loading, setLoading] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [newAdminPayload, setNewAdminPayload] = useState({
    fullName: '',
    email: '',
    password: '',
    roleIds: [] as number[],
  });
  const [creationError, setCreationError] = useState<string | null>(null);
  const [operationError, setOperationError] = useState<string | null>(null);
  const [notification, setNotification] = useState<string | null>(null);
  const [activeRoleAction, setActiveRoleAction] = useState<string | null>(null);
  const [roleSelections, setRoleSelections] = useState<Record<number, number | ''>>({});
  const [isCreatingAdmin, setIsCreatingAdmin] = useState(false);
  const [permissionModal, setPermissionModal] = useState<PermissionModalState | null>(null);
  const [permissionForm, setPermissionForm] = useState({
    name: '',
    resource: '',
    action: 'view',
    description: '',
    path: '',
  });
  const [isSubmittingPermission, setIsSubmittingPermission] = useState(false);
  const [restoredSuperAdmin, setRestoredSuperAdmin] = useState(false);
  const [roleModal, setRoleModal] = useState<AdminRoleSummary | null>(null);
  const [roleForm, setRoleForm] = useState({ name: '', description: '' });
  const [roleFormError, setRoleFormError] = useState<string | null>(null);
  const [isSavingRole, setIsSavingRole] = useState(false);
  const [deletingRoleId, setDeletingRoleId] = useState<number | null>(null);
  const [userModal, setUserModal] = useState<AdminUserSummary | null>(null);
  const [userForm, setUserForm] = useState({ fullName: '', email: '', password: '', isActive: true });
  const [userFormError, setUserFormError] = useState<string | null>(null);
  const [isSavingUser, setIsSavingUser] = useState(false);
  const [deletingUserId, setDeletingUserId] = useState<number | null>(null);

  const { roles: adminRoles, loading: authLoading } = useAuth();
  const isSuperAdmin = useMemo(
    () => restoredSuperAdmin || (adminRoles || []).some((role) => role.name.toLowerCase() === 'superadmin'),
    [adminRoles, restoredSuperAdmin]
  );
  const showSuperAdminControls = !authLoading && isSuperAdmin;
  const ROLE_RESTRICTIONS = useMemo(
    () =>
      new Set(
        (showSuperAdminControls ? ['finance'] : ['superadmin', 'finance']).map((name) => name.toLowerCase())
      ),
    [showSuperAdminControls]
  );
  const availableRoles = useMemo(() => roles.filter((role) => !ROLE_RESTRICTIONS.has(role.name.toLowerCase())), [
    roles,
    ROLE_RESTRICTIONS,
  ]);
  const hasSuperAdminUser = useMemo(
    () =>
      adminUsers.some((user) =>
        (user.roles || []).some((role) => role.name.toLowerCase() === 'superadmin')
      ),
    [adminUsers]
  );
  const showRestoreSuperAdminCTA = !isSuperAdmin && !hasSuperAdminUser;

  const loadAccessData = useCallback(async () => {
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
  }, []);

  useEffect(() => {
    loadAccessData();
  }, [loadAccessData]);

  const getErrorMessage = useCallback((error: unknown, fallback = 'An unexpected error occurred') => {
    if (error instanceof Error && error.message) {
      return error.message;
    }
    return fallback;
  }, []);

  const handleRoleSelectionChange = (adminUserId: number, rawValue: string) => {
    const nextValue = rawValue === '' ? '' : Number(rawValue);
    setRoleSelections((prev) => ({ ...prev, [adminUserId]: nextValue }));
  };

  const handleAssignRole = useCallback(
    async (adminUserId: number, roleId: number | '') => {
      if (activeRoleAction || !roleId) return;
      const actionKey = `assign-${adminUserId}`;
      setActiveRoleAction(actionKey);
      setOperationError(null);
      setNotification(null);
      try {
        await adminApi.assignRole(String(adminUserId), String(roleId));
        setNotification('Role assigned successfully.');
        setRoleSelections((prev) => ({ ...prev, [adminUserId]: '' }));
        await loadAccessData();
      } catch (error) {
        setOperationError(getErrorMessage(error));
      } finally {
        setActiveRoleAction(null);
      }
    },
    [activeRoleAction, getErrorMessage, loadAccessData]
  );

  const handleRemoveRole = useCallback(
    async (adminUserId: number, roleId: number) => {
      if (activeRoleAction) return;
      const actionKey = `remove-${adminUserId}-${roleId}`;
      setActiveRoleAction(actionKey);
      setOperationError(null);
      setNotification(null);
      try {
        await adminApi.removeAdminRole(String(adminUserId), String(roleId));
        setNotification('Role removed successfully.');
        await loadAccessData();
      } catch (error) {
        setOperationError(getErrorMessage(error));
      } finally {
        setActiveRoleAction(null);
      }
    },
    [activeRoleAction, getErrorMessage, loadAccessData]
  );

  const openCreateModal = useCallback(() => {
    setCreationError(null);
    setOperationError(null);
    setNotification(null);
    setShowCreateModal(true);
  }, []);

  const closeCreateModal = useCallback(() => {
    setShowCreateModal(false);
    setCreationError(null);
    setNewAdminPayload({ fullName: '', email: '', password: '', roleIds: [] });
  }, []);

  const handleCreateAdmin = useCallback(
    async (event: FormEvent<HTMLFormElement>) => {
      event.preventDefault();
      setCreationError(null);
      setOperationError(null);
      setNotification(null);
      const trimmedName = newAdminPayload.fullName.trim();
      const trimmedEmail = newAdminPayload.email.trim();
      if (!trimmedName || !trimmedEmail || !newAdminPayload.password) {
        setCreationError('Full name, email, and password are required.');
        return;
      }
      setIsCreatingAdmin(true);
      try {
        await adminApi.createAdminUser({
          fullName: trimmedName,
          email: trimmedEmail,
          password: newAdminPayload.password,
          roleIds: newAdminPayload.roleIds,
        });
        closeCreateModal();
        setNotification('Admin user created successfully.');
        await loadAccessData();
      } catch (error) {
        setCreationError(getErrorMessage(error, 'Unable to create admin user.'));
      } finally {
        setIsCreatingAdmin(false);
      }
    },
    [closeCreateModal, getErrorMessage, loadAccessData, newAdminPayload]
  );

  const toggleModalRole = (roleId: number) => {
    setNewAdminPayload((prev) => {
      const hasRole = prev.roleIds.includes(roleId);
      const nextRoles = hasRole ? prev.roleIds.filter((id) => id !== roleId) : [...prev.roleIds, roleId];
      return { ...prev, roleIds: nextRoles };
    });
  };

  const closePermissionModal = useCallback(() => {
    setPermissionModal(null);
    setPermissionForm({
      name: '',
      resource: '',
      action: 'view',
      description: '',
      path: '',
    });
    setOperationError(null);
  }, []);

  const openPermissionModal = useCallback((mode: 'create' | 'edit', permission?: AdminPermission) => {
    setPermissionModal(mode === 'create' ? { mode: 'create' } : { mode: 'edit', permission: permission! });
    if (mode === 'create') {
      setPermissionForm({
        name: '',
        resource: '',
        action: 'view',
        description: '',
        path: '',
      });
    } else if (permission) {
      setPermissionForm({
        name: permission.name,
        resource: permission.resource,
        action: permission.action,
        description: permission.description || '',
        path: (permission.metadata as { path?: string } | undefined)?.path || '',
      });
    }
  }, []);

  const handlePermissionSubmit = useCallback(
    async (event: FormEvent<HTMLFormElement>) => {
      event.preventDefault();
      if (!permissionModal) return;
      const { name, resource, action, description, path } = permissionForm;
      if (!name.trim() || !resource.trim() || !action.trim()) {
        setOperationError('Name, resource, and action are required.');
        return;
      }
      setIsSubmittingPermission(true);
      setOperationError(null);
      setNotification(null);
      try {
        const payload = {
          name: name.trim(),
          resource: resource.trim(),
          action: action.trim(),
          description: description.trim(),
          metadata: path.trim() ? { path: path.trim() } : undefined,
        };
        if (permissionModal.mode === 'create') {
          await adminApi.createPermission(payload);
          setNotification('Permission created successfully.');
        } else {
          await adminApi.updatePermission(String(permissionModal.permission.id), payload);
          setNotification('Permission updated successfully.');
        }
        closePermissionModal();
        await loadAccessData();
      } catch (error) {
        setOperationError(getErrorMessage(error, 'Unable to save permission.'));
      } finally {
        setIsSubmittingPermission(false);
      }
    },
    [closePermissionModal, getErrorMessage, loadAccessData, permissionForm, permissionModal]
  );

  const handlePermissionDelete = useCallback(
    async (permissionId: number) => {
      if (!window.confirm('Delete this permission?')) return;
      setOperationError(null);
      setNotification(null);
      setIsSubmittingPermission(true);
      try {
        await adminApi.deletePermission(String(permissionId));
        setNotification('Permission deleted successfully.');
        await loadAccessData();
      } catch (error) {
        setOperationError(getErrorMessage(error, 'Unable to delete permission.'));
      } finally {
        setIsSubmittingPermission(false);
      }
    },
    [getErrorMessage, loadAccessData]
  );

  const handleRestoreSuperAdmin = useCallback(async () => {
    setOperationError(null);
    setNotification(null);
    try {
      await adminApi.restoreSuperAdmin();
      setNotification('Super Admin privileges restored.');
      setRestoredSuperAdmin(true);
      await loadAccessData();
    } catch (error) {
      setOperationError(getErrorMessage(error, 'Unable to restore Super Admin privileges.'));
    }
  }, [getErrorMessage, loadAccessData]);

  const openRoleModal = useCallback((role: AdminRoleSummary) => {
    setRoleModal(role);
    setRoleForm({ name: role.name, description: role.description || '' });
    setRoleFormError(null);
    setOperationError(null);
  }, []);

  const closeRoleModal = useCallback(() => {
    setRoleModal(null);
    setRoleForm({ name: '', description: '' });
    setRoleFormError(null);
  }, []);

  const handleRoleSave = useCallback(
    async (event: FormEvent<HTMLFormElement>) => {
      event.preventDefault();
      if (!roleModal) return;
      const trimmedName = roleForm.name.trim();
      if (!trimmedName) {
        setRoleFormError('Role name is required.');
        return;
      }
      setRoleFormError(null);
      setOperationError(null);
      setNotification(null);
      setIsSavingRole(true);
      try {
        await adminApi.updateRole(roleModal.id, {
          name: trimmedName,
          description: roleForm.description.trim() || null,
        });
        setNotification('Role updated successfully.');
        closeRoleModal();
        await loadAccessData();
      } catch (error) {
        setOperationError(getErrorMessage(error, 'Unable to save role.'));
      } finally {
        setIsSavingRole(false);
      }
    },
    [closeRoleModal, getErrorMessage, loadAccessData, roleForm, roleModal]
  );

  const handleRoleDelete = useCallback(
    async (role: AdminRoleSummary) => {
      if (deletingRoleId !== null) return;
      if (role.is_system_role) {
        setOperationError('System roles cannot be deleted.');
        return;
      }
      if (!window.confirm(`Delete the ${role.name} role? This action cannot be undone.`)) return;
      setDeletingRoleId(role.id);
      setOperationError(null);
      setNotification(null);
      try {
        await adminApi.deleteRole(role.id);
        setNotification('Role deleted successfully.');
        await loadAccessData();
      } catch (error) {
        setOperationError(getErrorMessage(error, 'Unable to delete role.'));
      } finally {
        setDeletingRoleId(null);
      }
    },
    [deletingRoleId, getErrorMessage, loadAccessData]
  );

  const openUserModal = useCallback((user: AdminUserSummary) => {
    setUserModal(user);
    setUserForm({
      fullName: user.full_name,
      email: user.email,
      password: '',
      isActive: Boolean(user.is_active),
    });
    setUserFormError(null);
    setOperationError(null);
  }, []);

  const closeUserModal = useCallback(() => {
    setUserModal(null);
    setUserForm({ fullName: '', email: '', password: '', isActive: true });
    setUserFormError(null);
  }, []);

  const handleUserSave = useCallback(
    async (event: FormEvent<HTMLFormElement>) => {
      event.preventDefault();
      if (!userModal) return;
      const trimmedName = userForm.fullName.trim();
      const trimmedEmail = userForm.email.trim();
      if (!trimmedName || !trimmedEmail) {
        setUserFormError('Full name and email are required.');
        return;
      }
      setUserFormError(null);
      setOperationError(null);
      setNotification(null);
      setIsSavingUser(true);
      try {
        await adminApi.updateAdminUser(userModal.id, {
          fullName: trimmedName,
          email: trimmedEmail,
          password: userForm.password.trim() || undefined,
          isActive: userForm.isActive,
        });
        setNotification('Admin user updated successfully.');
        closeUserModal();
        await loadAccessData();
      } catch (error) {
        setOperationError(getErrorMessage(error, 'Unable to update admin user.'));
      } finally {
        setIsSavingUser(false);
      }
    },
    [closeUserModal, getErrorMessage, loadAccessData, userForm, userModal]
  );

  const handleUserDelete = useCallback(
    async (user: AdminUserSummary) => {
      if (deletingUserId !== null) return;
      if (!window.confirm(`Delete ${user.full_name}? This action cannot be undone.`)) return;
      setDeletingUserId(user.id);
      setOperationError(null);
      setNotification(null);
      try {
        await adminApi.deleteAdminUser(user.id);
        setNotification('Admin user deleted successfully.');
        await loadAccessData();
      } catch (error) {
        setOperationError(getErrorMessage(error, 'Unable to delete admin user.'));
      } finally {
        setDeletingUserId(null);
      }
    },
    [deletingUserId, getErrorMessage, loadAccessData]
  );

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

  const adminUserColumns = useMemo(() => {
    const columns: TableColumn<AdminUserSummary>[] = [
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
        accessor: (row: AdminUserSummary) => {
          const assignedRoleIds = new Set((row.roles || []).map((role) => role.id));
          const assignableRoles = availableRoles.filter((role) => !assignedRoleIds.has(role.id));
          const selectionValue = roleSelections[row.id] ?? '';
          return (
            <div className="space-y-2">
              <div className="flex flex-wrap gap-1">
                {(row.roles || []).map((role) => {
                  const removeKey = `remove-${row.id}-${role.id}`;
                  const removing = activeRoleAction === removeKey;
                  return (
                    <span
                      key={`${row.id}-${role.id}`}
                      className="flex items-center gap-2 rounded-full bg-blue-50 px-2 py-0.5 text-xs font-medium text-blue-700"
                    >
                      <span>{role.name}</span>
                      <button
                        type="button"
                        disabled={Boolean(activeRoleAction) && !removing}
                        aria-label={`Remove ${role.name}`}
                        onClick={(event) => {
                          event.stopPropagation();
                          handleRemoveRole(row.id, role.id);
                        }}
                        className="rounded-full px-1 text-blue-600 hover:bg-blue-100 disabled:text-blue-300"
                      >
                        {removing ? 'Removing...' : 'x'}
                      </button>
                    </span>
                  );
                })}
              </div>
              {showSuperAdminControls && assignableRoles.length > 0 && (
                <div className="flex flex-wrap gap-2 items-center">
                  <select
                    value={selectionValue}
                    onChange={(event) => handleRoleSelectionChange(row.id, event.target.value)}
                    className="rounded border border-gray-300 px-3 py-1 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                  >
                    <option value="">Select a role</option>
                    {assignableRoles.map((role) => (
                      <option key={role.id} value={role.id}>
                        {role.name}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    disabled={Boolean(activeRoleAction) || selectionValue === ''}
                    onClick={() => handleAssignRole(row.id, selectionValue as number)}
                    className="rounded bg-blue-600 px-3 py-1 text-xs font-medium text-white transition hover:bg-blue-700 disabled:bg-blue-200 disabled:text-blue-400"
                  >
                    {activeRoleAction === `assign-${row.id}` ? 'Assigning...' : 'Assign role'}
                  </button>
                </div>
              )}
            </div>
          );
        },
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
          <span className="text-sm text-gray-700">{row.last_login ? new Date(row.last_login).toLocaleString() : 'N/A'}</span>
        ),
      },
    ];

    if (showSuperAdminControls) {
      columns.push({
        header: 'Actions',
        accessor: (row: AdminUserSummary) => {
          const deleting = deletingUserId === row.id;
          return (
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={(event) => {
                  event.stopPropagation();
                  openUserModal(row);
                }}
                disabled={isSavingUser}
                className="rounded border border-gray-300 px-3 py-1 text-xs font-semibold text-gray-700 transition hover:border-gray-400 disabled:opacity-60"
              >
                Edit
              </button>
              <button
                type="button"
                onClick={(event) => {
                  event.stopPropagation();
                  handleUserDelete(row);
                }}
                disabled={Boolean(deletingUserId) && !deleting}
                className="rounded border border-red-300 px-3 py-1 text-xs font-semibold text-red-600 transition hover:border-red-400 disabled:opacity-60"
              >
                {deleting ? 'Deleting...' : 'Delete'}
              </button>
            </div>
          );
        },
      });
    }

    return columns;
  }, [
    availableRoles,
    roleSelections,
    activeRoleAction,
    showSuperAdminControls,
    handleRoleSelectionChange,
    handleAssignRole,
    handleRemoveRole,
    openUserModal,
    handleUserDelete,
    deletingUserId,
    isSavingUser,
  ]);

  const roleColumns = useMemo(() => {
    const columns: TableColumn<AdminRoleSummary>[] = [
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

    if (showSuperAdminControls) {
      columns.push({
        header: 'Actions',
        accessor: (row: AdminRoleSummary) => {
          const isSystemRole = Boolean(row.is_system_role);
          const deleting = deletingRoleId === row.id;
          return (
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={(event) => {
                  event.stopPropagation();
                  openRoleModal(row);
                }}
                className="rounded border border-gray-300 px-3 py-1 text-xs font-semibold text-gray-700 transition hover:border-gray-400"
                disabled={isSavingRole}
              >
                Edit
              </button>
              <button
                type="button"
                onClick={(event) => {
                  event.stopPropagation();
                  handleRoleDelete(row);
                }}
                disabled={isSystemRole || deleting || deletingRoleId !== null}
                title={isSystemRole ? 'System roles cannot be deleted' : undefined}
                className="rounded border border-red-300 px-3 py-1 text-xs font-semibold text-red-600 transition hover:border-red-400 disabled:opacity-60"
              >
                {deleting ? 'Deleting...' : 'Delete'}
              </button>
            </div>
          );
        },
      });
    }

    return columns;
  }, [permissionsByRole, showSuperAdminControls, openRoleModal, handleRoleDelete, deletingRoleId, isSavingRole]);

  const permissionColumns = useMemo(() => {
    const columns: TableColumn<AdminPermission>[] = [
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

    if (showSuperAdminControls) {
      columns.push({
        header: 'Actions',
        accessor: (row: AdminPermission) => (
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => openPermissionModal('edit', row)}
              className="rounded border border-gray-300 px-3 py-1 text-xs font-semibold text-gray-700 transition hover:border-gray-400"
            >
              Edit
            </button>
            <button
              type="button"
              onClick={() => handlePermissionDelete(row.id)}
              disabled={isSubmittingPermission}
              className="rounded border border-red-300 px-3 py-1 text-xs font-semibold text-red-600 transition hover:border-red-400 disabled:opacity-60"
            >
              Delete
            </button>
          </div>
        ),
      });
    }

    return columns;
  }, [handlePermissionDelete, openPermissionModal, roleNamesByPermission, showSuperAdminControls, isSubmittingPermission]);

  const statCards = [
    { title: 'Total Admins', value: adminUsers.length, icon: Users, iconBgColor: 'bg-blue-100', iconColor: 'text-blue-600' },
    { title: 'Total Roles', value: roles.length, icon: Shield, iconBgColor: 'bg-purple-100', iconColor: 'text-purple-600' },
    { title: 'Permissions', value: permissions.length, icon: Lock, iconBgColor: 'bg-green-100', iconColor: 'text-green-600' },
  ];

  const userTabRestrictionMessage = !authLoading && activeTab === 'users' && !isSuperAdmin;

  const visibleAdminUsers = useMemo(() => {
    return adminUsers.filter((user) => user.email.toLowerCase() !== 'superadmin@sfy.com');
  }, [adminUsers]);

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

      {showSuperAdminControls && (
        <div className="flex justify-end">
          <button
            onClick={openCreateModal}
            className="inline-flex items-center gap-2 rounded-full bg-blue-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-blue-700 focus:outline-none focus:ring focus:ring-blue-200"
          >
            Create Role
          </button>
        </div>
      )}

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
          {activeTab === 'permissions' && showSuperAdminControls && (
            <div className="mb-4 flex justify-end">
              <button
                onClick={() => openPermissionModal('create')}
                className="rounded bg-green-600 px-4 py-2 text-xs font-semibold uppercase tracking-wide text-white transition hover:bg-green-700"
              >
                Create Permission
              </button>
            </div>
          )}
          {notification && (
            <div className="mb-4 rounded-lg border border-green-200 bg-green-50 p-4 text-sm text-green-800">{notification}</div>
          )}
          {operationError && (
            <div className="mb-4 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-800">{operationError}</div>
          )}
          {userTabRestrictionMessage && (
            <div className="mb-4 rounded-lg border border-yellow-200 bg-yellow-50 p-4 text-sm text-yellow-900">
              <p className="font-semibold text-gray-900">Restricted to Super Admins</p>
              <p className="mt-1">
                Only Super Admins may create admins (email + password) and assign roles or permissions for Manager, Support,
                and Marketing.
              </p>
              <p className="mt-1 text-xs text-gray-500">
                Admin-level users can still review assignments and edit or remove existing role links as needed.
              </p>
            </div>
          )}
          {showRestoreSuperAdminCTA && (
            <div className="mb-4 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-900">
              <p className="font-semibold text-red-700">Super Admin access missing</p>
              <p className="mt-1">
                There are currently no Super Admins assigned. Restore the Super Admin role on your account to regain access.
              </p>
              <button
                type="button"
                onClick={handleRestoreSuperAdmin}
                className="mt-2 inline-flex items-center rounded-full bg-red-600 px-4 py-1 text-xs font-semibold uppercase tracking-wide text-white transition hover:bg-red-700"
              >
                Restore Super Admin
              </button>
            </div>
          )}
          {loading ? (
            <div className="text-center py-12 text-gray-500">Loading access data...</div>
          ) : activeTab === 'users' ? (
            <Table columns={adminUserColumns} data={visibleAdminUsers} />
          ) : activeTab === 'roles' ? (
            <Table columns={roleColumns} data={roles} />
          ) : (
            <Table columns={permissionColumns} data={permissions} />
          )}
        </div>
      </div>

      <Modal isOpen={showCreateModal} onClose={closeCreateModal} title="Create Admin" size="md">
        <form onSubmit={handleCreateAdmin} className="space-y-4">
          <div className="space-y-2">
            <label className="block text-sm font-medium text-gray-700">
              Full Name
              <input
                type="text"
                value={newAdminPayload.fullName}
                onChange={(event) => setNewAdminPayload((prev) => ({ ...prev, fullName: event.target.value }))}
                className="mt-1 w-full rounded border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                required
              />
            </label>
            <label className="block text-sm font-medium text-gray-700">
              Email
              <input
                type="email"
                value={newAdminPayload.email}
                onChange={(event) => setNewAdminPayload((prev) => ({ ...prev, email: event.target.value }))}
                className="mt-1 w-full rounded border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                required
              />
            </label>
            <label className="block text-sm font-medium text-gray-700">
              Password
              <input
                type="password"
                value={newAdminPayload.password}
                onChange={(event) => setNewAdminPayload((prev) => ({ ...prev, password: event.target.value }))}
                className="mt-1 w-full rounded border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                required
              />
            </label>
          </div>

          <div className="space-y-2">
            <p className="text-sm font-semibold text-gray-700">Assign Roles</p>
            <div className="flex flex-wrap gap-2">
              {availableRoles.map((role) => (
                <label
                  key={role.id}
                  className="inline-flex items-center gap-2 rounded border border-gray-200 px-3 py-1 text-sm text-gray-600"
                >
                  <input
                    type="checkbox"
                    checked={newAdminPayload.roleIds.includes(role.id)}
                    onChange={() => toggleModalRole(role.id)}
                    className="h-4 w-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                  />
                  {role.name}
                </label>
              ))}
            </div>
          </div>

          {creationError && <p className="text-sm text-red-600">{creationError}</p>}

          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={closeCreateModal}
              className="rounded border border-gray-300 px-4 py-2 text-sm text-gray-700 transition hover:border-gray-400"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isCreatingAdmin}
              className="rounded bg-blue-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:bg-blue-200 disabled:text-blue-400"
            >
              {isCreatingAdmin ? 'Creating...' : 'Create Admin'}
            </button>
          </div>
        </form>
      </Modal>

      <Modal isOpen={Boolean(userModal)} onClose={closeUserModal} title="Edit Admin User" size="md">
        <form onSubmit={handleUserSave} className="space-y-4">
          <div className="space-y-2">
            <label className="block text-sm font-medium text-gray-700">
              Full Name
              <input
                type="text"
                value={userForm.fullName}
                onChange={(event) => setUserForm((prev) => ({ ...prev, fullName: event.target.value }))}
                className="mt-1 w-full rounded border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                required
                disabled={isSavingUser}
              />
            </label>
            <label className="block text-sm font-medium text-gray-700">
              Email
              <input
                type="email"
                value={userForm.email}
                onChange={(event) => setUserForm((prev) => ({ ...prev, email: event.target.value }))}
                className="mt-1 w-full rounded border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                required
                disabled={isSavingUser}
              />
            </label>
            <label className="block text-sm font-medium text-gray-700">
              New Password
              <input
                type="password"
                value={userForm.password}
                onChange={(event) => setUserForm((prev) => ({ ...prev, password: event.target.value }))}
                placeholder="Leave blank to keep current password"
                className="mt-1 w-full rounded border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                disabled={isSavingUser}
              />
            </label>
            <label className="block text-sm font-medium text-gray-700">
              Status
              <select
                value={userForm.isActive ? 'active' : 'inactive'}
                onChange={(event) =>
                  setUserForm((prev) => ({ ...prev, isActive: event.target.value === 'active' }))
                }
                className="mt-1 w-full rounded border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                disabled={isSavingUser}
              >
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
              </select>
            </label>
          </div>
          {userFormError && <p className="text-sm text-red-600">{userFormError}</p>}

          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={closeUserModal}
              className="rounded border border-gray-300 px-4 py-2 text-sm text-gray-700 transition hover:border-gray-400"
              disabled={isSavingUser}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSavingUser}
              className="rounded bg-blue-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:bg-blue-200 disabled:text-blue-400"
            >
              {isSavingUser ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </form>
      </Modal>

      <Modal
        isOpen={Boolean(permissionModal)}
        onClose={closePermissionModal}
        title={permissionModal?.mode === 'edit' ? 'Edit Permission' : 'Create Permission'}
        size="md"
      >
        <form onSubmit={handlePermissionSubmit} className="space-y-4">
          <div className="space-y-2">
            <label className="block text-sm font-medium text-gray-700">
              Permission Name
              <input
                type="text"
                value={permissionForm.name}
                onChange={(event) => setPermissionForm((prev) => ({ ...prev, name: event.target.value }))}
                className="mt-1 w-full rounded border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                required
              />
            </label>
            <label className="block text-sm font-medium text-gray-700">
              Resource
              <input
                type="text"
                value={permissionForm.resource}
                onChange={(event) => setPermissionForm((prev) => ({ ...prev, resource: event.target.value }))}
                className="mt-1 w-full rounded border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                required
              />
            </label>
            <label className="block text-sm font-medium text-gray-700">
              Action
              <input
                type="text"
                value={permissionForm.action}
                onChange={(event) => setPermissionForm((prev) => ({ ...prev, action: event.target.value }))}
                className="mt-1 w-full rounded border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                required
              />
            </label>
            <label className="block text-sm font-medium text-gray-700">
              Description
              <textarea
                value={permissionForm.description}
                onChange={(event) => setPermissionForm((prev) => ({ ...prev, description: event.target.value }))}
                className="mt-1 h-20 w-full rounded border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
              />
            </label>
            <label className="block text-sm font-medium text-gray-700">
              Route Path
              <input
                type="text"
                value={permissionForm.path}
                onChange={(event) => setPermissionForm((prev) => ({ ...prev, path: event.target.value }))}
                className="mt-1 w-full rounded border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
              />
            </label>
          </div>
          {operationError && <p className="text-sm text-red-600">{operationError}</p>}
          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={closePermissionModal}
              className="rounded border border-gray-300 px-4 py-2 text-sm text-gray-700 transition hover:border-gray-400"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmittingPermission}
              className="rounded bg-blue-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:bg-blue-200 disabled:text-blue-400"
            >
              {isSubmittingPermission ? 'Saving...' : 'Save Permission'}
            </button>
          </div>
        </form>
      </Modal>
      <Modal
        isOpen={Boolean(roleModal)}
        onClose={closeRoleModal}
        title="Edit Role"
        size="md"
      >
        <form onSubmit={handleRoleSave} className="space-y-4">
          <div className="space-y-2">
            <label className="block text-sm font-medium text-gray-700">
              Role Name
              <input
                type="text"
                value={roleForm.name}
                onChange={(event) => setRoleForm((prev) => ({ ...prev, name: event.target.value }))}
                className="mt-1 w-full rounded border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                required
                disabled={isSavingRole}
              />
            </label>
            <label className="block text-sm font-medium text-gray-700">
              Description
              <textarea
                value={roleForm.description}
                onChange={(event) => setRoleForm((prev) => ({ ...prev, description: event.target.value }))}
                className="mt-1 h-20 w-full rounded border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                disabled={isSavingRole}
              />
            </label>
            {roleModal?.is_system_role ? (
              <p className="text-xs text-gray-500">
                This is a system role. Changing the name may impact access enforcement.
              </p>
            ) : null}
          </div>
          {roleFormError && <p className="text-sm text-red-600">{roleFormError}</p>}
          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={closeRoleModal}
              className="rounded border border-gray-300 px-4 py-2 text-sm text-gray-700 transition hover:border-gray-400"
              disabled={isSavingRole}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSavingRole}
              className="rounded bg-blue-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:bg-blue-200 disabled:text-blue-400"
            >
              {isSavingRole ? 'Saving...' : 'Save Role'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
