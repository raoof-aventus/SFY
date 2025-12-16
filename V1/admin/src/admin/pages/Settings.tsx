import { FormEvent, useCallback, useEffect, useMemo, useState } from 'react';
import type { LucideIcon } from 'lucide-react';
import {
  AlertTriangle,
  BarChart3,
  Bell,
  CheckCircle2,
  ClipboardList,
  Clock,
  Code2,
  CreditCard,
  Database,
  Layout,
  Loader2,
  Lock,
  Mail,
  MessageCircle,
  Package,
  RefreshCw,
  Save,
  Settings as SettingsIcon,
  ShieldCheck,
  Truck,
  UserCog,
} from 'lucide-react';
import type {
  SettingsExtras,
  SettingsField,
  SettingsModuleBlueprint,
  SettingsModuleResponse,
  SettingsModuleState,
  SettingsModuleSummary,
} from './settings/types';
import settingsBlueprint from '../../../public/settingsBlueprint.json';
import { settingsApi } from '../../lib/api';
import { useAuth } from '../../lib/authContext';

const iconRegistry: Record<string, LucideIcon> = {
  Settings: SettingsIcon,
  UserCog,
  ShieldCheck,
  Lock,
  CreditCard,
  Bell,
  Mail,
  MessageCircle,
  Layout,
  Truck,
  Package,
  ClipboardList,
  BarChart3,
  Database,
  Code2,
};

type Feedback = { type: 'success' | 'error'; message: string } | null;

type PasswordFormState = {
  oldPassword: string;
  newPassword: string;
  confirmPassword: string;
};

const STATUS_STYLES: Record<string, { label: string; className: string }> = {
  configured: { label: 'Configured', className: 'bg-green-100 text-green-700' },
  attention: { label: 'Needs Attention', className: 'bg-yellow-100 text-yellow-700' },
  draft: { label: 'Draft', className: 'bg-gray-100 text-gray-700' },
};

const notificationChannels = ['email', 'sms', 'push'];
const PASSWORD_FIELD_IDS = new Set(['newPassword', 'confirmPassword']);

const settingsModules: SettingsModuleBlueprint[] = (settingsBlueprint as SettingsModuleBlueprint[])
  .filter((module) => module.id === 'profile')
  .map((module) => {
    const filteredSections = module.sections
      .map((section) => ({
        ...section,
        fields: section.fields.filter((field) => PASSWORD_FIELD_IDS.has(field.id)),
      }))
      .filter((section) => section.fields.length > 0);

    return {
      ...module,
      title: 'Change Password',
      description: 'Only administrators can update their password from this screen.',
      sections: filteredSections,
      actions: [] as SettingsModuleBlueprint['actions'],
      endpoints: module.endpoints?.filter((endpoint) => endpoint.path?.includes('password')) ?? [],
    };
  });

export default function Settings() {
  const [activeModuleId, setActiveModuleId] = useState(settingsModules[0]?.id ?? '');
  const [moduleStates, setModuleStates] = useState<Record<string, SettingsModuleState>>({});
  const [summaries, setSummaries] = useState<Record<string, SettingsModuleSummary>>({});
  const [loadingModule, setLoadingModule] = useState(false);
  const [saving, setSaving] = useState(false);
  const [actionState, setActionState] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<Feedback>(null);
  const [passwordPayload, setPasswordPayload] = useState<PasswordFormState>({
    oldPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [passwordSaving, setPasswordSaving] = useState(false);
  const [passwordFeedback, setPasswordFeedback] = useState<Feedback>(null);

  const activeModule = useMemo(
    () => settingsModules.find((module) => module.id === activeModuleId),
    [activeModuleId]
  );

  const { roles } = useAuth();
  const roleLabel = useMemo(() => {
    const names = (roles || []).map((role) => role.name).filter(Boolean);
    return names.length ? names.join(', ') : 'your role';
  }, [roles]);
  const roleDisplayName = roleLabel === 'your role' ? 'your signed-in account' : roleLabel;

  const refreshSummaries = useCallback(async () => {
    try {
      const data = await settingsApi.listModules();
      const modules = Array.isArray(data) ? data : [];
      const map = modules.reduce(
        (acc: Record<string, SettingsModuleSummary>, summary: SettingsModuleSummary) => {
          acc[summary.moduleKey] = summary;
          return acc;
        },
        {}
      );
      setSummaries(map);
    } catch (error) {
      console.error('Failed to load settings summaries', error);
    }
  }, []);

  useEffect(() => {
    refreshSummaries();
  }, [refreshSummaries]);

  const loadModule = useCallback(
    async (moduleId: string) => {
      if (!moduleId || moduleStates[moduleId]) {
        return;
      }

      setLoadingModule(true);
      setFeedback(null);
      try {
        const response = (await settingsApi.getModule(moduleId)) as SettingsModuleResponse;
        setModuleStates((prev) => ({
          ...prev,
          [moduleId]: {
            payload: response.payload,
            status: response.status,
            lastUpdated: response.lastUpdated,
            updatedBy: response.updatedBy,
            auditLog: response.auditLog,
            extras: response.extras,
          },
        }));
      } catch (error) {
        console.error('Failed to load module', error);
        setFeedback({ type: 'error', message: 'Unable to load settings. Please try again.' });
      } finally {
        setLoadingModule(false);
      }
    },
    [moduleStates]
  );

  useEffect(() => {
    if (activeModuleId) {
      loadModule(activeModuleId);
    }
  }, [activeModuleId, loadModule]);

  const handleFieldChange = (fieldId: string, value: unknown) => {
    if (!activeModule) return;
    setModuleStates((prev) => {
      const current = prev[activeModule.id] || {
        payload: { ...activeModule.defaults },
        status: 'draft',
        lastUpdated: null,
        updatedBy: null,
        auditLog: [],
        extras: {},
      };
      return {
        ...prev,
        [activeModule.id]: {
          ...current,
          payload: {
            ...activeModule.defaults,
            ...current.payload,
            [fieldId]: value,
          },
        },
      };
    });
  };

  const handleMatrixToggle = (fieldId: string, eventKey: string, channel: string) => {
    if (!activeModule) return;
    const matrixSource =
      moduleStates[activeModule.id]?.payload[fieldId] ?? activeModule.defaults[fieldId];
    const currentMatrix = normalizeMatrixValue(matrixSource);
    const nextMatrix: Record<string, string[]> = { ...currentMatrix };
    const currentChannels = new Set(nextMatrix[eventKey] || []);
    if (currentChannels.has(channel)) {
      currentChannels.delete(channel);
    } else {
      currentChannels.add(channel);
    }
    nextMatrix[eventKey] = Array.from(currentChannels);
    handleFieldChange(fieldId, nextMatrix);
  };

  const handleSave = async () => {
    if (!activeModule) return;
    setSaving(true);
    setFeedback(null);
    try {
      const payload = moduleStates[activeModule.id]?.payload || activeModule.defaults;
      const response = (await settingsApi.updateModule(activeModule.id, payload)) as SettingsModuleResponse;
      setModuleStates((prev) => ({
        ...prev,
        [activeModule.id]: {
          payload: response.payload,
          status: response.status,
          lastUpdated: response.lastUpdated,
          updatedBy: response.updatedBy,
          auditLog: response.auditLog,
          extras: response.extras,
        },
      }));
      await refreshSummaries();
      setFeedback({ type: 'success', message: `${activeModule.title} saved successfully.` });
    } catch (error) {
      setFeedback({ type: 'error', message: error instanceof Error ? error.message : 'Failed to save settings.' });
    } finally {
      setSaving(false);
    }
  };

  const handleReset = () => {
    if (!activeModule) return;
    setModuleStates((prev) => ({
      ...prev,
      [activeModule.id]: {
        payload: { ...activeModule.defaults },
        status: prev[activeModule.id]?.status ?? 'draft',
        lastUpdated: prev[activeModule.id]?.lastUpdated ?? null,
        updatedBy: prev[activeModule.id]?.updatedBy ?? null,
        auditLog: prev[activeModule.id]?.auditLog ?? [],
        extras: prev[activeModule.id]?.extras,
      },
    }));
    setFeedback({ type: 'success', message: 'Reverted to recommended defaults (remember to save).' });
  };

  const handleAction = async (actionId: string) => {
    if (!activeModule) return;
    setActionState(actionId);
    setFeedback(null);
    try {
      await settingsApi.triggerAction(activeModule.id, actionId, moduleStates[activeModule.id]?.payload);
      setFeedback({ type: 'success', message: 'Action executed successfully.' });
    } catch (error) {
      setFeedback({ type: 'error', message: error instanceof Error ? error.message : 'Action failed. Please retry.' });
    } finally {
      setActionState(null);
    }
  };

  const handlePasswordFieldChange = (field: keyof PasswordFormState, value: string) => {
    setPasswordPayload((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  const handlePasswordSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (passwordPayload.newPassword !== passwordPayload.confirmPassword) {
      setPasswordFeedback({ type: 'error', message: 'New password and confirmation must match.' });
      return;
    }
    if (passwordPayload.oldPassword === passwordPayload.newPassword) {
      setPasswordFeedback({ type: 'error', message: 'New password must differ from the current password.' });
      return;
    }

    setPasswordSaving(true);
    setPasswordFeedback(null);
    try {
      const response = await settingsApi.changePassword({
        oldPassword: passwordPayload.oldPassword,
        newPassword: passwordPayload.newPassword,
        confirmPassword: passwordPayload.confirmPassword,
      });
      setPasswordFeedback({
        type: 'success',
        message: response?.message || 'Password updated successfully.',
      });
      setPasswordPayload({
        oldPassword: '',
        newPassword: '',
        confirmPassword: '',
      });
    } catch (error) {
      setPasswordFeedback({
        type: 'error',
        message: error instanceof Error ? error.message : 'Failed to update password.',
      });
    } finally {
      setPasswordSaving(false);
    }
  };

  const activeState = activeModule ? moduleStates[activeModule.id] : null;
  const payload = activeState?.payload || activeModule?.defaults || {};
  const extras: SettingsExtras = activeState?.extras || {};

  if (!settingsModules.length) {
    return (
      <div className="bg-white border border-dashed border-gray-300 rounded-lg p-8 text-center text-gray-500">
        Settings blueprint missing. Please add modules to continue.
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-gray-900">Settings Studio</h2>
        <p className="text-gray-600 mt-1">
          Admin, manager, and support accounts can rotate their password here. Other modules remain read-only.
        </p>
      </div>

      <div className="grid lg:grid-cols-[280px,1fr] gap-6">
        <nav className="bg-white border border-gray-200 rounded-lg">
          <div className="border-b border-gray-100 px-5 py-4">
            <p className="text-sm font-semibold text-gray-700">Settings Modules</p>
            <p className="text-xs text-gray-500">Audit-friendly navigation</p>
          </div>
          <div className="divide-y divide-gray-100">
            {settingsModules.map((module) => {
              const Icon = iconRegistry[module.icon] || SettingsIcon;
              const summary = summaries[module.id];
              const statusMeta = summary?.status ? STATUS_STYLES[summary.status] : undefined;
              return (
                <button
                  key={module.id}
                  onClick={() => setActiveModuleId(module.id)}
                  className={`w-full flex items-start gap-3 px-5 py-4 text-left transition ${
                    activeModuleId === module.id ? 'bg-blue-50 border-l-4 border-blue-500' : 'hover:bg-gray-50'
                  }`}
                >
                  <span
                    className={`p-2 rounded-md ${
                      activeModuleId === module.id ? 'bg-blue-100 text-blue-700' : 'bg-gray-100 text-gray-500'
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                  </span>
                  <span className="flex-1">
                    <span className="flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-gray-900">{module.title}</span>
                      {statusMeta && (
                        <span
                          className={`text-[10px] px-1.5 py-0.5 rounded-full font-semibold uppercase tracking-wide ${statusMeta.className}`}
                        >
                          {statusMeta.label}
                        </span>
                      )}
                    </span>
                    <span className="text-xs text-gray-500">{module.category}</span>
                    {summary?.updatedAt && (
                      <span className="block text-[11px] text-gray-400">
                        Updated {new Date(summary.updatedAt).toLocaleDateString()}
                      </span>
                    )}
                  </span>
                </button>
              );
            })}
          </div>
        </nav>

        <section className="space-y-6">
          <div className="bg-white border border-gray-200 rounded-lg p-6 space-y-4">
            <div>
              <p className="text-lg font-semibold text-gray-900">Change password</p>
              <p className="text-sm text-gray-500">
                Admin, manager, and support accounts can rotate their password with a confirmation step. Changes only affect {roleDisplayName}.
              </p>
            </div>
            {passwordFeedback && (
              <div
                className={`rounded-md px-4 py-3 text-sm flex items-start gap-2 ${
                  passwordFeedback.type === 'success'
                    ? 'bg-green-50 text-green-800 border border-green-100'
                    : 'bg-red-50 text-red-700 border border-red-100'
                }`}
              >
                {passwordFeedback.type === 'success' ? (
                  <CheckCircle2 className="h-4 w-4 mt-0.5" />
                ) : (
                  <AlertTriangle className="h-4 w-4 mt-0.5" />
                )}
                <span>{passwordFeedback.message}</span>
              </div>
            )}
            <form onSubmit={handlePasswordSubmit} className="space-y-4">
              <div className="grid gap-4 md:grid-cols-3">
                <label className="flex flex-col gap-2 text-sm font-medium text-gray-700">
                  Current Password
                  <input
                    type="password"
                    autoComplete="current-password"
                    required
                    value={passwordPayload.oldPassword}
                    onChange={(event) => handlePasswordFieldChange('oldPassword', event.target.value)}
                    className="rounded-md border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </label>
                <label className="flex flex-col gap-2 text-sm font-medium text-gray-700">
                  New Password
                  <input
                    type="password"
                    autoComplete="new-password"
                    minLength={8}
                    required
                    value={passwordPayload.newPassword}
                    onChange={(event) => handlePasswordFieldChange('newPassword', event.target.value)}
                    className="rounded-md border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </label>
                <label className="flex flex-col gap-2 text-sm font-medium text-gray-700">
                  Confirm Password
                  <input
                    type="password"
                    autoComplete="new-password"
                    minLength={8}
                    required
                    value={passwordPayload.confirmPassword}
                    onChange={(event) => handlePasswordFieldChange('confirmPassword', event.target.value)}
                    className="rounded-md border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </label>
              </div>
              <div className="flex flex-col gap-3 text-xs text-gray-500 sm:flex-row sm:items-center sm:justify-between">
                <span>Passwords must contain at least 8 characters.</span>
                <button
                  type="submit"
                  disabled={passwordSaving}
                  className="inline-flex items-center gap-2 justify-center rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white disabled:opacity-60"
                >
                  {passwordSaving ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Lock className="h-4 w-4" />
                  )}
                  Update password
                </button>
              </div>
            </form>
          </div>
          {activeModule && (
            <>
              <div className="bg-white border border-gray-200 rounded-lg p-6 space-y-4">
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                  <div>
                    <p className="text-lg font-semibold text-gray-900">{activeModule.title}</p>
                    <p className="text-sm text-gray-500 max-w-3xl">{activeModule.description}</p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      onClick={handleSave}
                      disabled={saving}
                      className="inline-flex items-center gap-2 bg-blue-600 text-white px-4 py-2 rounded-md text-sm font-medium disabled:opacity-60"
                    >
                      {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                      Save Changes
                    </button>
                    <button
                      onClick={handleReset}
                      className="inline-flex items-center gap-2 border border-gray-300 text-gray-700 px-3 py-2 rounded-md text-sm font-medium"
                    >
                      <RefreshCw className="h-4 w-4" />
                      Reset
                    </button>
                    {activeModule.actions?.map((action) => (
                      <button
                        key={action.id}
                        onClick={() => handleAction(action.id)}
                        disabled={actionState === action.id}
                        className={`inline-flex items-center gap-2 px-3 py-2 rounded-md text-sm font-medium border ${
                          action.kind === 'primary'
                            ? 'border-blue-600 text-blue-600'
                            : 'border-gray-300 text-gray-700'
                        } disabled:opacity-60`}
                      >
                        {actionState === action.id ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <RefreshCw className="h-4 w-4" />
                        )}
                        {action.label}
                      </button>
                    ))}
                  </div>
                </div>
                {activeState?.lastUpdated && (
                  <div className="flex flex-wrap gap-6 text-xs text-gray-500">
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-3.5 w-3.5 text-gray-400" />
                      Updated {new Date(activeState.lastUpdated).toLocaleString()}
                    </span>
                    {activeState.updatedBy && (
                      <span className="inline-flex items-center gap-1">
                        <ShieldCheck className="h-3.5 w-3.5 text-gray-400" />
                        By {activeState.updatedBy}
                      </span>
                    )}
                  </div>
                )}
                {feedback && (
                  <div
                    className={`rounded-md px-4 py-3 text-sm flex items-start gap-2 ${
                      feedback.type === 'success'
                        ? 'bg-green-50 text-green-800 border border-green-100'
                        : 'bg-red-50 text-red-700 border border-red-100'
                    }`}
                  >
                    {feedback.type === 'success' ? (
                      <CheckCircle2 className="h-4 w-4 mt-0.5" />
                    ) : (
                      <AlertTriangle className="h-4 w-4 mt-0.5" />
                    )}
                    <span>{feedback.message}</span>
                  </div>
                )}
              </div>

              {loadingModule && !activeState ? (
                <div className="bg-white border border-gray-200 rounded-lg p-12 text-center text-gray-500">
                  <Loader2 className="h-6 w-6 animate-spin mx-auto mb-3 text-gray-400" />
                  Loading module...
                </div>
              ) : (
                <>
                  {activeModule.sections.map((section) => (
                    <div key={section.id} className="bg-white border border-gray-200 rounded-lg p-6 space-y-4">
                      <div>
                        <p className="font-semibold text-gray-900">{section.title}</p>
                        {section.description && <p className="text-sm text-gray-500">{section.description}</p>}
                      </div>
                      <div
                        className={
                          section.layout === 'two-column'
                            ? 'grid grid-cols-1 md:grid-cols-2 gap-6'
                            : 'space-y-5'
                        }
                      >
                        {section.fields.map((field) => (
                          <div key={field.id} className="flex flex-col gap-2">
                            <label className="text-sm font-medium text-gray-700">{field.label}</label>
                            {field.description && <p className="text-xs text-gray-500">{field.description}</p>}
                            {renderField(field, payload[field.id], handleFieldChange, handleMatrixToggle)}
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}

                  <div className="grid lg:grid-cols-2 gap-6">
                    <div className="bg-white border border-gray-200 rounded-lg p-6 space-y-4">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="font-semibold text-gray-900">Recommended Data Model</p>
                          <p className="text-sm text-gray-500">Tables / collections backing this module.</p>
                        </div>
                      </div>
                      <div className="space-y-4">
                        {activeModule.dataModels.map((model) => (
                          <div key={model.name} className="border border-gray-100 rounded-md p-4 space-y-2">
                            <p className="text-sm font-semibold text-gray-900">{model.name}</p>
                            <p className="text-xs text-gray-500">{model.description}</p>
                            <ul className="text-xs text-gray-600 space-y-1">
                              {model.fields.map((field) => (
                                <li key={`${model.name}-${field}`} className="flex items-start gap-2">
                                  <span className="text-gray-400">•</span>
                                  <span>{field}</span>
                                </li>
                              ))}
                            </ul>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="bg-white border border-gray-200 rounded-lg p-6 space-y-4">
                      <div>
                        <p className="font-semibold text-gray-900">API Endpoints</p>
                        <p className="text-sm text-gray-500">Use these routes to integrate the settings module.</p>
                      </div>
                      <div className="space-y-3">
                        {activeModule.endpoints.map((endpoint) => (
                          <div
                            key={`${endpoint.method}-${endpoint.path}`}
                            className="border border-gray-100 rounded-md px-4 py-3"
                          >
                            <div className="flex items-center gap-2">
                              <span className="text-xs font-semibold uppercase tracking-wide text-blue-600">
                                {endpoint.method}
                              </span>
                              <code className="text-xs text-gray-700">{endpoint.path}</code>
                            </div>
                            <p className="text-xs text-gray-500 mt-1">{endpoint.description}</p>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>

                  {renderExtras(extras)}

                  <div className="bg-white border border-gray-200 rounded-lg p-6 space-y-4">
                    <div className="flex items-center justify-between">
                      <p className="font-semibold text-gray-900">Audit Log</p>
                      <span className="text-xs text-gray-500">Latest {activeState?.auditLog.length || 0} entries</span>
                    </div>
                    {activeState?.auditLog?.length ? (
                      <div className="space-y-3">
                        {activeState.auditLog.map((entry) => (
                          <div key={entry.id} className="flex items-start justify-between gap-4">
                            <div>
                              <p className="text-sm font-medium text-gray-900">{entry.summary}</p>
                              <p className="text-xs text-gray-500">
                                {entry.actor} &middot; {new Date(entry.createdAt).toLocaleString()}
                              </p>
                            </div>
                            <span className="text-[10px] uppercase tracking-wide text-gray-500 border border-gray-200 px-2 py-0.5 rounded-full">
                              {entry.action}
                            </span>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-sm text-gray-500">No audit entries recorded yet.</p>
                    )}
                  </div>
                </>
              )}
            </>
          )}
        </section>
      </div>
    </div>
  );
}

const toStringArray = (value: unknown): string[] => (Array.isArray(value) ? value.map((item) => String(item)) : []);

const toStringValue = (value: unknown) =>
  typeof value === 'string' ? value : value === null || value === undefined ? '' : String(value);

const toNumberValue = (value: unknown): number | '' => {
  if (typeof value === 'number' && Number.isFinite(value)) {
    return value;
  }
  if (typeof value === 'string' && value.trim() !== '') {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : '';
  }
  return '';
};

const normalizeMatrixValue = (value: unknown): Record<string, string[]> => {
  if (!value || typeof value !== 'object') {
    return {};
  }
  return Object.entries(value as Record<string, unknown>).reduce<Record<string, string[]>>((acc, [key, entry]) => {
    if (Array.isArray(entry)) {
      acc[key] = entry.map((item) => String(item));
    }
    return acc;
  }, {});
};

function renderField(
  field: SettingsField,
  value: unknown,
  onChange: (fieldId: string, value: unknown) => void,
  onMatrixToggle: (fieldId: string, eventKey: string, channel: string) => void
) {
  switch (field.type) {
    case 'text':
    case 'password': {
      const stringValue = toStringValue(value);
      return (
        <input
          type={field.type}
          className="rounded-md border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          placeholder={field.placeholder}
          value={stringValue}
          onChange={(event) => onChange(field.id, event.target.value)}
        />
      );
    }
    case 'number': {
      const numberValue = toNumberValue(value);
      return (
        <input
          type="number"
          className="rounded-md border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          placeholder={field.placeholder}
          value={numberValue}
          onChange={(event) => onChange(field.id, event.target.value === '' ? '' : Number(event.target.value))}
        />
      );
    }
    case 'textarea':
      const textareaValue = toStringValue(value);
      return (
        <textarea
          rows={3}
          className="rounded-md border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          placeholder={field.placeholder}
          value={textareaValue}
          onChange={(event) => onChange(field.id, event.target.value)}
        />
      );
    case 'toggle': {
      const isEnabled = Boolean(value);
      return (
        <label className="inline-flex items-center gap-2 cursor-pointer">
          <input
            type="checkbox"
            className="h-4 w-4 text-blue-600 rounded border-gray-300"
            checked={isEnabled}
            onChange={(event) => onChange(field.id, event.target.checked)}
          />
          <span className="text-sm text-gray-600">{isEnabled ? 'Enabled' : 'Disabled'}</span>
        </label>
      );
    }
    case 'select':
      const selectValue = toStringValue(value);
      return (
        <select
          className="rounded-md border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
          value={selectValue}
          onChange={(event) => onChange(field.id, event.target.value)}
        >
          <option value="">Select option</option>
          {field.options?.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      );
    case 'multiselect': {
      const selectedValues = toStringArray(value);
      return (
        <select
          multiple
          className="rounded-md border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white min-h-[90px]"
          value={selectedValues}
          onChange={(event) => {
            const selected = Array.from(event.target.selectedOptions).map((option) => option.value);
            onChange(field.id, selected);
          }}
        >
          {field.options?.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      );
    }
    case 'matrix': {
      const matrixValue = normalizeMatrixValue(value);
      const events = Object.keys(matrixValue);
      if (!events.length) {
        return <p className="text-sm text-gray-500">No events configured yet.</p>;
      }
      return (
        <div className="overflow-x-auto border border-gray-200 rounded-md">
          <table className="min-w-full text-sm">
            <thead className="bg-gray-50 text-gray-500">
              <tr>
                <th className="text-left font-medium px-3 py-2">Event</th>
                {notificationChannels.map((channel) => (
                  <th key={channel} className="text-center font-medium px-3 py-2 capitalize">
                    {channel}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {events.map((eventKey) => (
                <tr key={eventKey} className="border-t border-gray-100">
                  <td className="px-3 py-2 text-gray-700">{eventKey}</td>
                  {notificationChannels.map((channel) => (
                    <td key={`${eventKey}-${channel}`} className="px-3 py-2 text-center">
                      <input
                        type="checkbox"
                        className="h-4 w-4 text-blue-600 rounded border-gray-300"
                        checked={Boolean(matrixValue[eventKey]?.includes(channel))}
                        onChange={() => onMatrixToggle(field.id, eventKey, channel)}
                      />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
    }
    default:
      return <span className="text-sm text-gray-500">Unsupported field type</span>;
  }
}

function renderExtras(extras: SettingsExtras) {
  const hasSessions = Array.isArray(extras.sessions) && extras.sessions.length > 0;
  const hasSecurity = Array.isArray(extras.securityEvents) && extras.securityEvents.length > 0;
  const hasBackups = Array.isArray(extras.backupHistory) && extras.backupHistory.length > 0;

  if (!hasSessions && !hasSecurity && !hasBackups) {
    return null;
  }

  return (
    <div className="grid lg:grid-cols-3 gap-6">
      {hasSessions && (
        <div className="bg-white border border-gray-200 rounded-lg p-6 space-y-4">
          <p className="font-semibold text-gray-900">Login Devices</p>
          <div className="space-y-3">
            {extras.sessions?.map((session) => (
              <div key={session.id} className="border border-gray-100 rounded-md px-3 py-2 text-sm">
                <p className="font-medium text-gray-900">{session.device}</p>
                <p className="text-gray-600">{session.location || session.ip_address}</p>
                <p className="text-xs text-gray-500">
                  Last active {session.last_active ? new Date(session.last_active).toLocaleString() : 'Unknown'}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      {hasSecurity && (
        <div className="bg-white border border-gray-200 rounded-lg p-6 space-y-4">
          <p className="font-semibold text-gray-900">Security Events</p>
          <div className="space-y-3 text-sm">
            {extras.securityEvents?.map((event) => (
              <div key={event.id} className="flex items-center justify-between border border-gray-100 rounded-md px-3 py-2">
                <div>
                  <p className="font-medium text-gray-900">{event.event_type}</p>
                  <p className="text-xs text-gray-500">{new Date(event.created_at).toLocaleString()}</p>
                </div>
                <span className="text-xs px-2 py-1 rounded-full bg-gray-100 text-gray-600 uppercase tracking-wide">
                  {event.severity}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {hasBackups && (
        <div className="bg-white border border-gray-200 rounded-lg p-6 space-y-4">
          <p className="font-semibold text-gray-900">Backup History</p>
          <div className="space-y-3 text-sm">
            {extras.backupHistory?.map((backup) => (
              <div key={backup.id} className="border border-gray-100 rounded-md px-3 py-2">
                <p className="font-medium text-gray-900">{backup.status}</p>
                <p className="text-xs text-gray-500">{new Date(backup.run_at).toLocaleString()}</p>
                <p className="text-xs text-gray-500">{backup.size_mb ? `${backup.size_mb} MB` : 'Size pending'}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
