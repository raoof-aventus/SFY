export type SettingsFieldOption = {
  label: string;
  value: string;
};

export type SettingsField = {
  id: string;
  label: string;
  type: "text" | "textarea" | "select" | "multiselect" | "toggle" | "number" | "password" | "matrix";
  placeholder?: string;
  description?: string;
  options?: SettingsFieldOption[];
};

export type SettingsSection = {
  id: string;
  title: string;
  description?: string;
  layout?: "single" | "two-column";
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
  kind?: "primary" | "secondary";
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
  payload: Record<string, any>;
  status: string;
  lastUpdated: string | null;
  updatedBy: string | null;
  auditLog: SettingsAuditEntry[];
  extras?: Record<string, any>;
};

export type SettingsModuleSummary = {
  moduleKey: string;
  title: string;
  category: string;
  status: string;
  updatedAt: string | null;
  updatedBy: string | null;
};
