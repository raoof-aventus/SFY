export type SettingsFieldOption = {
  label: string;
  value: string;
};

export type SettingsField = {
  id: string;
  label: string;
  type: 'text' | 'textarea' | 'select' | 'multiselect' | 'toggle' | 'number' | 'password' | 'matrix';
  placeholder?: string;
  description?: string;
  options?: SettingsFieldOption[];
};

export type SettingsSection = {
  id: string;
  title: string;
  description?: string;
  layout?: 'single' | 'two-column';
  fields: SettingsField[];
};

export type SettingsDataModel = {
  name: string;
  type: string;
  description: string;
  fields: string[];
};

export type SettingsEndpoint = {
  method: string;
  path: string;
  description: string;
};

export type SettingsAction = {
  id: string;
  label: string;
  kind?: 'primary' | 'secondary';
};

export type SettingsModuleBlueprint = {
  id: string;
  title: string;
  description: string;
  category: string;
  icon: string;
  defaults: Record<string, unknown>;
  dataModels: SettingsDataModel[];
  endpoints: SettingsEndpoint[];
  sections: SettingsSection[];
  actions?: SettingsAction[];
};

export type SettingsAuditEntry = {
  id: number;
  actor: string;
  action: string;
  summary: string;
  createdAt: string;
};

export type SettingsModuleState = {
  payload: Record<string, unknown>;
  status: string;
  lastUpdated: string | null;
  updatedBy: string | null;
  auditLog: SettingsAuditEntry[];
  extras?: SettingsExtras;
};

export type SettingsModuleSummary = {
  moduleKey: string;
  title: string;
  category: string;
  status: string;
  updatedAt: string | null;
  updatedBy: string | null;
};

export type SettingsSession = {
  id: string | number;
  device: string;
  location?: string | null;
  ip_address?: string | null;
  last_active?: string | null;
};

export type SettingsSecurityEvent = {
  id: string | number;
  event_type: string;
  created_at: string;
  severity: string;
};

export type SettingsBackupEntry = {
  id: string | number;
  status: string;
  run_at: string;
  size_mb?: number | null;
};

export type SettingsExtras = Record<string, unknown> & {
  sessions?: SettingsSession[];
  securityEvents?: SettingsSecurityEvent[];
  backupHistory?: SettingsBackupEntry[];
};

export type SettingsModuleResponse = SettingsModuleState & {
  moduleKey: string;
  title: string;
  description: string;
};
