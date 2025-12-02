import { request } from './apiClient';
import type {
  ActiveUserRecord,
  AdminUserRecord,
  BannerPayload,
  BannerRecord,
  BlogPostPayload,
  BlogPostRecord,
  CampaignRecord,
  CouponRecord,
  DashboardOverview,
  OccasionPayload,
  OccasionRecord,
  OrderDetails,
  OrderStatusHistoryEntry,
  OrderSummary,
  PaymentRecord,
  RefundRecord,
  SalesDataPoint,
  SupportMessage,
  SupportTicketRecord,
  TrafficSource,
  UserActivityEntry,
} from '../types/admin';
import type { SettingsModuleResponse, SettingsModuleSummary } from '../admin/pages/settings/types';

export type Period = 'daily' | 'weekly' | 'monthly';

export interface AdminFeatureAccess {
  id: string;
  label: string;
  path: string;
  description?: string;
  icon?: string;
  order?: number;
}

export interface AdminPermission {
  id: number;
  name: string;
  resource: string;
  action: string;
  description?: string;
  metadata?: Record<string, unknown> | null;
}

export interface AdminRoleSummary {
  id: number;
  name: string;
  description?: string;
  is_system_role?: number;
  created_at?: string;
  permissions?: AdminPermission[];
}

export interface AdminUserSummary {
  id: number;
  full_name: string;
  email: string;
  is_active: number;
  last_login?: string | null;
  created_at?: string;
  roles?: { id: number; name: string; description?: string }[];
  admin_user_roles?: { admin_roles?: { id: number; name: string; description?: string } }[];
}

export interface AdminSessionPayload {
  token: string;
  expiresAt: string;
  admin: {
    id: number;
    name: string;
    email: string;
    isActive: boolean;
    lastLogin?: string | null;
  };
  roles: AdminRoleSummary[];
  permissions: AdminPermission[];
  features: AdminFeatureAccess[];
}

export const adminAuthApi = {
  login(payload: { email: string; password: string }) {
    return request<AdminSessionPayload>('/admin/auth/login', { method: 'POST', body: payload });
  },
  logout() {
    return request('/admin/auth/logout', { method: 'POST' });
  },
  getSession() {
    return request<AdminSessionPayload>('/admin/auth/session');
  },
};

const withFilters = (filters?: Record<string, string | number | boolean | undefined>) =>
  filters ? Object.fromEntries(Object.entries(filters).filter(([, value]) => value !== undefined && value !== '')) : undefined;

const defaultAdminScopes =
  (import.meta.env.VITE_ADMIN_SCOPES || '')
    .split(',')
    .map((scope: string) => scope.trim())
    .filter(Boolean);

const scopeHeaders = (scopes: string[]) => {
  const merged = [...defaultAdminScopes, ...scopes];
  const unique = Array.from(new Set(merged));
  return {
    'x-admin-scopes': unique.join(','),
  };
};

export const dashboardApi = {
  getOverview() {
    return request<DashboardOverview>('/dashboard/overview');
  },
  getSalesData(period: Period) {
    return request<SalesDataPoint[]>('/dashboard/sales', { params: { period } });
  },
  getTrafficSources() {
    return request<TrafficSource[]>('/dashboard/traffic-sources');
  },
};

export const dataApi = {
  listPublicUsers(filters?: { search?: string; city?: string; limit?: number }) {
    return request('/data/users', { params: withFilters(filters) });
  },
  listAdminUsers(filters?: { status?: string; search?: string; limit?: number }) {
    return request<AdminUserRecord[]>('/data/admin/users', {
      params: withFilters(filters),
      headers: scopeHeaders(['data:read']),
    });
  },
  listOrders(filters?: { status?: string; search?: string; limit?: number }) {
    return request<OrderSummary[]>('/data/admin/orders', {
      params: withFilters(filters),
      headers: scopeHeaders(['data:orders']),
    });
  },
  getUserActivity(userId: string, options?: { limit?: number }) {
    return request<UserActivityEntry[]>(`/data/admin/users/${userId}/activity`, {
      params: withFilters({ limit: options?.limit }),
      headers: scopeHeaders(['data:activity']),
    });
  },
};

export const userApi = {
  getUsers(filters?: { status?: string; search?: string }) {
    return request('/users', { params: withFilters(filters) });
  },
  getActiveUsers() {
    return request<ActiveUserRecord[]>('/users/active');
  },
  async updateUserStatus(userId: string, status: string) {
    await request(`/users/${userId}/status`, { method: 'PATCH', body: { status } });
    return true;
  },
  getUserActivity(userId: string) {
    return request(`/users/${userId}/activity`);
  },
  async addAdminNote(userId: string, adminId: string, note: string) {
    await request(`/users/${userId}/notes`, { method: 'POST', body: { adminId, note } });
    return true;
  },
};

export const orderApi = {
  getOrders(filters?: { status?: string; search?: string }) {
    return request<OrderSummary[]>('/orders', { params: withFilters(filters) });
  },
  getOrderDetails(orderId: string) {
    return request<OrderDetails>(`/orders/${orderId}`);
  },
  async updateOrderStatus(orderId: string, status: string, notes?: string, adminId?: string) {
    await request(`/orders/${orderId}/status`, { method: 'PATCH', body: { status, notes, adminId } });
    return true;
  },
  getOrderStatusHistory(orderId: string) {
    return request<OrderStatusHistoryEntry[]>(`/orders/${orderId}/status-history`);
  },
};

export const paymentApi = {
  getPayments(filters?: { status?: string }) {
    return request<PaymentRecord[]>('/payments', { params: withFilters(filters) });
  },
  getRefunds(filters?: { status?: string }) {
    return request<RefundRecord[]>('/payments/refunds', { params: withFilters(filters) });
  },
  async processRefund(refundId: string, status: string, adminId: string) {
    await request(`/payments/refunds/${refundId}/status`, { method: 'PATCH', body: { status, adminId } });
    return true;
  },
};

export const productApi = {
  getProducts(filters?: { category?: string; search?: string }) {
    return request('/products', { params: withFilters(filters) });
  },
  createProduct(product: Record<string, unknown>) {
    return request('/products', { method: 'POST', body: product });
  },
  async updateProduct(productId: string, updates: Record<string, unknown>) {
    await request(`/products/${productId}`, { method: 'PUT', body: updates });
    return true;
  },
  async deleteProduct(productId: string) {
    await request(`/products/${productId}`, { method: 'DELETE' });
    return true;
  },
  getCategories() {
    return request('/categories');
  },
  async updateInventory(productId: string, stockQuantity: number) {
    await request(`/inventory/${productId}`, { method: 'PATCH', body: { stockQuantity } });
    return true;
  },
};

export const supportApi = {
  getTickets(filters?: { status?: string; category?: string }) {
    return request<SupportTicketRecord[]>('/support/tickets', { params: withFilters(filters) });
  },
  getTicketMessages(ticketId: string) {
    return request<SupportMessage[]>(`/support/tickets/${ticketId}/messages`);
  },
  async sendMessage(ticketId: string, senderId: string, message: string, senderType: 'user' | 'admin') {
    await request(`/support/tickets/${ticketId}/messages`, { method: 'POST', body: { senderId, senderType, message } });
    return true;
  },
  async updateTicketStatus(ticketId: string, status: string) {
    await request(`/support/tickets/${ticketId}/status`, { method: 'PATCH', body: { status } });
    return true;
  },
  async assignTicket(ticketId: string, adminId: string) {
    await request(`/support/tickets/${ticketId}/assign`, { method: 'PATCH', body: { adminId } });
    return true;
  },
};

export const marketingApi = {
  getCampaigns(filters?: { type?: string; status?: string }) {
    return request<CampaignRecord[]>('/marketing/campaigns', { params: withFilters(filters) });
  },
  createCampaign(campaign: Record<string, unknown>) {
    return request('/marketing/campaigns', { method: 'POST', body: campaign });
  },
  getCoupons() {
    return request<CouponRecord[]>('/marketing/coupons');
  },
  createCoupon(coupon: Record<string, unknown>) {
    return request('/marketing/coupons', { method: 'POST', body: coupon });
  },
};

export const cmsApi = {
  getBanners() {
    return request<BannerRecord[]>('/cms/banners');
  },
  createBanner(banner: BannerPayload) {
    return request('/cms/banners', { method: 'POST', body: banner });
  },
  async updateBanner(bannerId: string, updates: BannerPayload) {
    await request(`/cms/banners/${bannerId}`, { method: 'PUT', body: updates });
    return true;
  },
  async deleteBanner(bannerId: string) {
    await request(`/cms/banners/${bannerId}`, { method: 'DELETE' });
    return true;
  },
  getPages() {
    return request('/cms/pages');
  },
  getBlogPosts() {
    return request<BlogPostRecord[]>('/cms/blog-posts');
  },
  createBlogPost(post: BlogPostPayload) {
    return request('/cms/blog-posts', { method: 'POST', body: post });
  },
  updateBlogPost(postId: number | string, post: BlogPostPayload) {
    return request(`/cms/blog-posts/${postId}`, { method: 'PUT', body: post });
  },
  async deleteBlogPost(postId: number | string) {
    await request(`/cms/blog-posts/${postId}`, { method: 'DELETE' });
    return true;
  },
  getOccasions() {
    return request<OccasionRecord[]>('/cms/occasions');
  },
  getOccasionBySlug(slug: string) {
    return request<OccasionRecord>(`/cms/occasions/${slug}`);
  },
  createOccasion(payload: OccasionPayload) {
    return request('/cms/occasions', { method: 'POST', body: payload });
  },
  updateOccasion(occasionId: number | string, payload: OccasionPayload) {
    return request(`/cms/occasions/${occasionId}`, { method: 'PUT', body: payload });
  },
  async deleteOccasion(occasionId: number | string) {
    await request(`/cms/occasions/${occasionId}`, { method: 'DELETE' });
    return true;
  },
  uploadOccasionAsset(payload: { fileName: string; data: string }) {
    return request<{ url?: string }>('/cms/occasions/uploads', { method: 'POST', body: payload });
  },
};

export const adminApi = {
  getAdminUsers() {
    return request<AdminUserSummary[]>('/admin/users');
  },
  getRoles() {
    return request<AdminRoleSummary[]>('/admin/roles');
  },
  getPermissions() {
    return request<AdminPermission[]>('/admin/permissions');
  },
  async assignRole(adminUserId: string, roleId: string) {
    await request(`/admin/users/${adminUserId}/roles`, { method: 'POST', body: { roleId } });
    return true;
  },
};

export const settingsApi = {
  listModules() {
    return request<SettingsModuleSummary[]>('/settings/modules', { headers: scopeHeaders(['settings:read']) });
  },
  getModule(moduleKey: string) {
    return request<SettingsModuleResponse>(`/settings/${moduleKey}`, { headers: scopeHeaders(['settings:read']) });
  },
  updateModule(moduleKey: string, payload: Record<string, unknown>) {
    return request<SettingsModuleResponse>(`/settings/${moduleKey}`, {
      method: 'PUT',
      body: { payload },
      headers: scopeHeaders(['settings:write']),
    });
  },
  triggerAction(moduleKey: string, actionId: string, payload?: Record<string, unknown>) {
    return request(`/settings/${moduleKey}/actions`, {
      method: 'POST',
      body: { actionId, payload },
      headers: scopeHeaders(['settings:test']),
    });
  },
};
