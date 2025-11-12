import { useEffect, useMemo, useState } from 'react';
import { ArrowRight, Clock, LogOut, Package2, UsersRound, Bookmark } from 'lucide-react';
import { clearUserSession, loadUserSession, saveUserSession, StoredUserSession } from '../utils/userSession';
import { resolveApiUrl } from '../utils/apiBase';

type DashboardTab = 'orders' | 'profile' | 'saved';

type UserDashboardProps = {
  onNavigateHome: () => void;
  onLogout?: () => void;
};

type OrderRecord = {
  id: number;
  userId: number;
  orderNumber: string;
  status: string;
  totalAmount: number;
  currency: string;
  itemsJson?: string | null;
  shippingAddress?: string | null;
  notes?: string | null;
  createdAt: string;
};

type SavedProject = {
  id: number;
  albumId: number;
  pageNumber: number;
  payload?: string;
  albumTitle?: string | null;
  createdAt: string;
};

const userProfileBaseUrl = resolveApiUrl('/api/user-profile', import.meta.env.VITE_USER_PROFILE_BASE_URL);
const ordersBaseUrl = resolveApiUrl('/api/orders', import.meta.env.VITE_ORDERS_BASE_URL);
const autosavesBaseUrl = resolveApiUrl('/api/album-autosaves', import.meta.env.VITE_AUTOSAVES_BASE_URL);

const statusChipColor: Record<string, string> = {
  pending: 'bg-amber-100 text-amber-800',
  processing: 'bg-sky-100 text-sky-800',
  shipped: 'bg-blue-100 text-blue-800',
  delivered: 'bg-emerald-100 text-emerald-800',
  cancelled: 'bg-rose-100 text-rose-800',
};

const formatDate = (value?: string) => {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleString();
};

const parseItems = (itemsJson?: string | null): string => {
  if (!itemsJson) return '—';
  try {
    const parsed = JSON.parse(itemsJson);
    if (Array.isArray(parsed)) {
      return `${parsed.length} item${parsed.length === 1 ? '' : 's'}`;
    }
    if (typeof parsed === 'object') {
      return Object.keys(parsed).length ? `${Object.keys(parsed).length} item(s)` : '—';
    }
    return String(parsed);
  } catch {
    return itemsJson;
  }
};

const getInitialDashboardTab = (): DashboardTab => {
  if (typeof window === 'undefined') {
    return 'orders';
  }
  const stored = window.sessionStorage.getItem('dashboardTab');
  if (stored === 'orders' || stored === 'profile' || stored === 'saved') {
    window.sessionStorage.removeItem('dashboardTab');
    return stored;
  }
  return 'orders';
};

const UserDashboardPage = ({ onNavigateHome, onLogout }: UserDashboardProps) => {
  const [activeTab, setActiveTab] = useState<DashboardTab>(getInitialDashboardTab);
  const [session, setSession] = useState<StoredUserSession | null>(null);

  const [profileDetails, setProfileDetails] = useState<StoredUserSession | null>(null);
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [projects, setProjects] = useState<SavedProject[]>([]);

  const [profileError, setProfileError] = useState<string | null>(null);
  const [ordersError, setOrdersError] = useState<string | null>(null);
  const [projectsError, setProjectsError] = useState<string | null>(null);

  const [isLoadingProfile, setLoadingProfile] = useState(false);
  const [isLoadingOrders, setLoadingOrders] = useState(false);
  const [isLoadingProjects, setLoadingProjects] = useState(false);

  useEffect(() => {
    const stored = loadUserSession();
    if (!stored) {
      onNavigateHome();
      return;
    }
    setSession(stored);
  }, [onNavigateHome]);

  useEffect(() => {
    if (!session?.id) return;
    const controller = new AbortController();
    const fetchProfile = async () => {
      setLoadingProfile(true);
      setProfileError(null);
      try {
        const response = await fetch(`${userProfileBaseUrl}/${session.id}`, { signal: controller.signal });
        if (!response.ok) {
          throw new Error('Unable to load your profile.');
        }
        const data = await response.json();
        setProfileDetails(data);
        saveUserSession(data);
      } catch (error) {
        const isAbort =
          (error instanceof DOMException && error.name === 'AbortError') ||
          (error instanceof Error && error.name === 'AbortError');
        if (!isAbort) {
          setProfileError(error instanceof Error ? error.message : 'Failed to load profile.');
        }
      } finally {
        setLoadingProfile(false);
      }
    };
    fetchProfile();
    return () => controller.abort();
  }, [session?.id]);

  useEffect(() => {
    if (!session?.id) return;
    const controller = new AbortController();
    const fetchOrders = async () => {
      setLoadingOrders(true);
      setOrdersError(null);
      try {
        const response = await fetch(`${ordersBaseUrl}?userId=${session.id}`, { signal: controller.signal });
        if (!response.ok) {
          throw new Error('Unable to fetch your orders.');
        }
        const data = await response.json();
        setOrders(data);
      } catch (error) {
        const isAbort =
          (error instanceof DOMException && error.name === 'AbortError') ||
          (error instanceof Error && error.name === 'AbortError');
        if (!isAbort) {
          setOrdersError(error instanceof Error ? error.message : 'Failed to load orders.');
        }
      } finally {
        setLoadingOrders(false);
      }
    };
    fetchOrders();
    return () => controller.abort();
  }, [session?.id]);

  useEffect(() => {
    if (!session?.id) return;
    const controller = new AbortController();
    const fetchProjects = async () => {
      setLoadingProjects(true);
      setProjectsError(null);
      try {
        const response = await fetch(`${autosavesBaseUrl}?userId=${session.id}`, { signal: controller.signal });
        if (!response.ok) {
          throw new Error('Unable to fetch your saved projects.');
        }
        const data = await response.json();
        setProjects(data);
      } catch (error) {
        const isAbort =
          (error instanceof DOMException && error.name === 'AbortError') ||
          (error instanceof Error && error.name === 'AbortError');
        if (!isAbort) {
          setProjectsError(error instanceof Error ? error.message : 'Failed to load saved projects.');
        }
      } finally {
        setLoadingProjects(false);
      }
    };
    fetchProjects();
    return () => controller.abort();
  }, [session?.id]);

  const handleLogout = () => {
    clearUserSession();
    onLogout?.();
  };

  const sectionTitle = useMemo(() => {
    if (activeTab === 'orders') return 'Orders';
    if (activeTab === 'saved') return 'Saved projects';
    return 'User profile';
  }, [activeTab]);

  const renderOrders = () => {
    if (isLoadingOrders) {
      return <p className="text-sm text-[#5f6f65]">Loading your orders...</p>;
    }
    if (ordersError) {
      return <p className="text-sm text-[#b9382d]">{ordersError}</p>;
    }
    if (!orders.length) {
      return (
        <div className="rounded-3xl border border-dashed border-[#d7cfc1] p-10 text-center">
          <p className="text-lg font-semibold text-[#1a1b1f]">You have not placed any orders yet.</p>
          <p className="mt-2 text-sm text-[#6a6f89]">When you create an album, it will show up here.</p>
          <button
            type="button"
            onClick={onNavigateHome}
            className="mt-6 inline-flex items-center justify-center rounded-full bg-[#121b16] px-6 py-3 text-white text-sm font-semibold shadow-lg hover:-translate-y-0.5 transition-transform"
          >
            Start shopping
            <ArrowRight size={18} className="ml-2" />
          </button>
        </div>
      );
    }
    return (
      <div className="space-y-4">
        {orders.map((order) => (
          <article key={order.id} className="rounded-3xl border border-[#e2e7e4] bg-white p-6 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-sm uppercase tracking-wide text-[#6a6f89]">Order</p>
                <p className="text-lg font-semibold text-[#1a1b1f]">#{order.orderNumber}</p>
              </div>
              <span
                className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold ${
                  statusChipColor[order.status] || 'bg-gray-100 text-gray-700'
                }`}
              >
                {order.status}
              </span>
            </div>
            <div className="mt-4 grid grid-cols-1 gap-3 text-sm text-[#1a1b1f] sm:grid-cols-3">
              <p>
                <span className="text-[#6a6f89]">Placed on</span>
                <br />
                {formatDate(order.createdAt)}
              </p>
              <p>
                <span className="text-[#6a6f89]">Items</span>
                <br />
                {parseItems(order.itemsJson)}
              </p>
              <p>
                <span className="text-[#6a6f89]">Total</span>
                <br />
                {new Intl.NumberFormat('en-IN', { style: 'currency', currency: order.currency || 'INR' }).format(
                  Number(order.totalAmount || 0)
                )}
              </p>
            </div>
          </article>
        ))}
      </div>
    );
  };

  const renderProfile = () => {
    if (isLoadingProfile) {
      return <p className="text-sm text-[#5f6f65]">Loading profile...</p>;
    }
    if (profileError) {
      return <p className="text-sm text-[#b9382d]">{profileError}</p>;
    }
    const profile = profileDetails || session;
    if (!profile) {
      return <p className="text-sm text-[#5f6f65]">No profile data found.</p>;
    }
    return (
      <div className="space-y-4 rounded-3xl border border-[#e2e7e4] bg-white p-6 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#f1eee6]">
            <UsersRound className="text-[#1a4d3a]" />
          </div>
          <div>
            <p className="text-lg font-semibold text-[#1a1b1f]">{profile.name}</p>
            <p className="text-sm text-[#6a6f89]">{profile.mobile_no}</p>
          </div>
        </div>
        <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <dt className="text-xs uppercase tracking-wide text-[#6a6f89]">Email</dt>
            <dd className="text-sm text-[#1a1b1f]">{profile.email_id || '—'}</dd>
          </div>
          <div>
            <dt className="text-xs uppercase tracking-wide text-[#6a6f89]">City</dt>
            <dd className="text-sm text-[#1a1b1f]">{profile.city || '—'}</dd>
          </div>
          <div>
            <dt className="text-xs uppercase tracking-wide text-[#6a6f89]">Pincode</dt>
            <dd className="text-sm text-[#1a1b1f]">{profile.pincode || '—'}</dd>
          </div>
          <div>
            <dt className="text-xs uppercase tracking-wide text-[#6a6f89]">Address</dt>
            <dd className="text-sm text-[#1a1b1f]">{profile.address || '—'}</dd>
          </div>
        </dl>
        <p className="text-xs text-[#6a6f89]">
          Created on <span className="font-semibold">{formatDate(profile.created_at)}</span>
        </p>
      </div>
    );
  };

  const renderSavedProjects = () => {
    if (isLoadingProjects) {
      return <p className="text-sm text-[#5f6f65]">Loading saved projects...</p>;
    }
    if (projectsError) {
      return <p className="text-sm text-[#b9382d]">{projectsError}</p>;
    }
    if (!projects.length) {
      return (
        <div className="rounded-3xl border border-dashed border-[#d7cfc1] p-10 text-center">
          <p className="text-lg font-semibold text-[#1a1b1f]">No saved projects yet.</p>
          <p className="mt-2 text-sm text-[#6a6f89]">
            Your autosaved album pages will appear here when you start designing.
          </p>
          <button
            type="button"
            onClick={onNavigateHome}
            className="mt-6 inline-flex items-center justify-center rounded-full bg-[#1a4d3a] px-6 py-3 text-white text-sm font-semibold shadow-lg hover:-translate-y-0.5 transition-transform"
          >
            Continue designing
            <ArrowRight size={18} className="ml-2" />
          </button>
        </div>
      );
    }
    return (
      <div className="space-y-4">
        {projects.map((project) => (
          <article key={project.id} className="rounded-3xl border border-[#e2e7e4] bg-white p-5 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-sm text-[#6a6f89]">Album</p>
                <p className="text-base font-semibold text-[#1a1b1f]">{project.albumTitle || `#${project.albumId}`}</p>
              </div>
              <div className="inline-flex items-center gap-2 rounded-full bg-[#f1eee6] px-3 py-1 text-xs text-[#1a4d3a]">
                <Clock size={12} />
                Saved {formatDate(project.createdAt)}
              </div>
            </div>
            <p className="mt-3 text-sm text-[#6a6f89]">Page {project.pageNumber}</p>
          </article>
        ))}
      </div>
    );
  };

  const renderContent = () => {
    if (!session) {
      return null;
    }
    if (activeTab === 'orders') return renderOrders();
    if (activeTab === 'saved') return renderSavedProjects();
    return renderProfile();
  };

  return (
    <main className="bg-[#f5f1e8] px-4 py-10 sm:px-6">
      <div className="mx-auto max-w-5xl space-y-8">
        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-[#e2e7e4] pb-4">
          <nav className="flex flex-wrap items-center gap-6 text-sm font-semibold text-[#6a6f89]">
            {[
              { key: 'orders', label: 'Orders', icon: Package2 },
              { key: 'profile', label: 'User Profile', icon: UsersRound },
              { key: 'saved', label: 'Saved projects', icon: Bookmark },
            ].map(({ key, label, icon: Icon }) => (
              <button
                key={key}
                type="button"
                onClick={() => setActiveTab(key as DashboardTab)}
                className={`inline-flex items-center gap-2 border-b-2 pb-2 transition-colors ${
                  activeTab === key ? 'border-[#1a1b1f] text-[#1a1b1f]' : 'border-transparent hover:text-[#1a1b1f]'
                }`}
              >
                <Icon size={16} />
                {label}
              </button>
            ))}
          </nav>
          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center gap-2 text-sm font-semibold text-[#b9382d] hover:text-[#8c2a1f]"
          >
            <LogOut size={16} />
            Logout
          </button>
        </header>

        <section className="space-y-4">
          <h2 className="text-2xl font-semibold text-[#1a1b1f]">{sectionTitle}</h2>
          {renderContent()}
        </section>
      </div>
    </main>
  );
};

export default UserDashboardPage;
