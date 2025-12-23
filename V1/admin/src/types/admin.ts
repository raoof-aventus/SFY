export interface ChartDatum {
  label: string;
  value: number;
}

export interface SalesDataPoint {
  date: string;
  total_revenue: number;
}

export interface TrafficSource {
  country: string;
  state: string;
  user_count: number;
}

export interface LowStockProduct {
  product_id: string | number;
  stock_quantity: number;
  products?: {
    name?: string | null;
  } | null;
}

export interface DashboardOverview {
  totalUsers: number;
  activeUsers: number;
  newUsersToday: number;
  totalOrders: number;
  revenueToday: number;
  pendingOrders: number;
  lowStockAlerts: number;
  lowStockProducts: LowStockProduct[];
}

export type AdminUserStatus = 'active' | 'inactive' | 'blocked' | string;

export interface AdminUserRecord {
  id: string | number;
  full_name: string;
  email: string;
  status: AdminUserStatus;
  is_online?: boolean;
  is_active?: number;
  location_city?: string | null;
  location_state?: string | null;
  device_type?: string | null;
  created_at: string;
  mobile_no?: string | null;
  last_seen_at?: string | null;
}

export interface ActiveUserRecord
  extends Pick<
    AdminUserRecord,
    'id' | 'full_name' | 'email' | 'device_type' | 'location_city' | 'location_state'
  > {
  last_seen_at?: string | null;
}

export type UserActivityMetadata = string | Record<string, unknown> | null;

export interface UserActivityEntry {
  id: string | number;
  activity?: string | null;
  activity_type?: string | null;
  createdAt?: string | null;
  created_at?: string | null;
  metadata?: UserActivityMetadata;
}

export type OrderStatus =
  | 'pending'
  | 'confirmed'
  | 'processing'
  | 'shipped'
  | 'delivered'
  | 'cancelled'
  | 'refunded'
  | string;

export interface OrderSummary {
  id: string | number;
  order_number: string;
  status: OrderStatus;
  total_amount?: number | string | null;
  currency?: string | null;
  paymentStatus?: string | null;
  hasSuccessfulPayment?: boolean;
  orderStatus?: string;
  created_at: string;
  customer_name?: string | null;
  customer_email?: string | null;
}

export interface OrderItem {
  id: string | number;
  product_name: string;
  quantity: number;
  unit_price?: number | string | null;
  total_price?: number | string | null;
}

export interface OrderAddress {
  name?: string | null;
  addressLine1?: string | null;
  addressLine2?: string | null;
  street?: string | null;
  landmark?: string | null;
  city?: string | null;
  state?: string | null;
  postalCode?: string | null;
  zip?: string | null;
  pincode?: string | null;
}

export interface OrderDetails {
  id: string | number;
  total?: number | string | null;
  currency?: string | null;
  shipping_address?: OrderAddress | string | null;
  order_items?: OrderItem[];
  users?: {
    full_name?: string | null;
    email?: string | null;
  } | null;
  notes?: string | null;
  itemsJson?: string | null;
  order_number?: string;
  status?: OrderStatus;
  orderStatus?: string;
  paymentStatus?: string | null;
  hasSuccessfulPayment?: boolean;
}

export interface OrderStatusHistoryEntry {
  id: string | number;
  status: OrderStatus;
  created_at: string;
  changed_by?: string | null;
  notes?: string | null;
}

export interface PaymentRecord {
  id: string | number;
  transaction_id?: string | null;
  orders?: {
    order_number?: string | null;
    users?: {
      full_name?: string | null;
    } | null;
  } | null;
  payment_gateway?: string | null;
  amount: string | number;
  status: string;
  currency?: string | null;
  created_at: string;
}

export interface RefundRecord {
  id: string | number;
  orders?: PaymentRecord['orders'];
  payments?: {
    transaction_id?: string | null;
  } | null;
  amount: string | number;
  reason?: string | null;
  status: string;
  created_at: string;
}

export interface CampaignRecord {
  id: string | number;
  name: string;
  type: string;
  status: string;
  audience_size?: number;
  metadata?: Record<string, unknown> | string | null;
  sent_count?: number;
  open_count?: number;
  click_count?: number;
  created_at: string;
}

export interface CouponRecord {
  id: string | number;
  code: string;
  description?: string | null;
  discount_type: 'percentage' | 'amount' | string;
  discount_value: number;
  status?: 'active' | 'expired' | 'scheduled' | string;
  usage_count?: number;
  usage_limit?: number | null;
  valid_from?: string | null;
  valid_to?: string | null;
  created_at?: string;
}

export interface SupportTicketRecord {
  id: string | number;
  ticket_number: string;
  subject: string;
  category: string;
  users?: {
    full_name?: string | null;
  } | null;
  priority: 'low' | 'medium' | 'high' | 'urgent' | string;
  status: 'open' | 'in_progress' | 'resolved' | 'closed' | string;
  created_at: string;
}

export interface SupportMessage {
  id: string | number;
  sender_type: 'user' | 'admin';
  sender_id?: string | number | null;
  message: string;
  created_at: string;
}

export interface BannerRecord {
  id: number;
  title: string;
  image_url: string;
  link_url?: string | null;
  display_order: number;
  is_active: boolean | number;
  position?: string | null;
  valid_until?: string | null;
}

export type BlogPostStatus = 'draft' | 'published' | 'archived';

export interface BlogPostRecord {
  id: number;
  title: string;
  content: string;
  status: BlogPostStatus;
  author_id?: number | null;
  admin_users?: {
    full_name: string;
  } | null;
  created_at?: string;
  updated_at?: string;
}

export interface OccasionGalleryImage {
  id: number;
  image_url: string;
  display_order: number;
}

export interface OccasionFaq {
  id: number;
  question: string;
  answer: string;
  display_order: number;
}

export interface OccasionRecord {
  id: number;
  title: string;
  slug: string;
  banner_heading: string;
  banner_content: string;
  banner_image_url: string;
  about_heading: string;
  about_content: string;
  meta_title?: string | null;
  primary_cta_label?: string | null;
  gallery_images: OccasionGalleryImage[];
  faqs: OccasionFaq[];
  created_at?: string;
  updated_at?: string;
}

export type BannerPayload = Pick<BannerRecord, 'title' | 'image_url' | 'link_url' | 'display_order' | 'is_active'>;

export interface BlogPostPayload {
  title: string;
  content: string;
  status: BlogPostStatus;
  author_id?: number | null;
}

export interface OccasionPayload {
  title: string;
  slug: string;
  banner_heading: string;
  banner_content: string;
  banner_image_url: string;
  about_heading: string;
  about_content: string;
  gallery_images: string[];
  faqs: {
    question: string;
    answer: string;
  }[];
  meta_title?: string;
  primary_cta_label?: string;
}
