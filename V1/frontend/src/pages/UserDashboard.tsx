import { ArrowRight, Bookmark, Package2, UsersRound } from 'lucide-react';
import { Link } from 'react-router-dom';
import useProtectedSession from '../hooks/useProtectedSession';
import type { ComponentType } from 'react';

type UserDashboardProps = {
  onNavigateHome: () => void;
  onLogout?: () => void;
};

type DashboardSection = {
  key: 'orders' | 'profile' | 'saved';
  title: string;
  description: string;
  path: string;
  icon: ComponentType<{ size?: number }>;
  accent: string;
};

const dashboardSections: DashboardSection[] = [
  {
    key: 'orders',
    title: 'Orders',
    description: 'Review every placed order, status updates, and totals.',
    path: '/dashboard/orders',
    icon: Package2,
    accent: 'bg-[#e5f6ff] text-[#1b5d8d]',
  },
  {
    key: 'profile',
    title: 'User Profile',
    description: 'Update your contact details and shipping address.',
    path: '/dashboard/profile',
    icon: UsersRound,
    accent: 'bg-[#f0f7ed] text-[#15452b]',
  },
  {
    key: 'saved',
    title: 'Saved Projects',
    description: 'Continue designing albums from your autosaved pages.',
    path: '/dashboard/saved',
    icon: Bookmark,
    accent: 'bg-[#fff5e7] text-[#8a4c08]',
  },
];

const UserDashboardPage = ({ onNavigateHome, onLogout }: UserDashboardProps) => {
  const session = useProtectedSession(onNavigateHome);

  if (!session) {
    return null;
  }

  const accountLabel = session.name || session.mobile_no || 'Your account';

  return (
    <main className="bg-[#f5f1e8] px-4 py-10 sm:px-6">
      <div className="mx-auto max-w-5xl space-y-8">
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-[#e2e7e4] pb-4">
          <div>
            <p className="text-sm uppercase tracking-wide text-[#6a6f89]">Account Dashboard</p>
            <p className="text-xl font-semibold text-[#1a1b1f]">
              Welcome back, <span className="text-[#1a4d3a]">{accountLabel}</span>
            </p>
            <p className="text-sm text-[#6a6f89]">Pick a section to continue managing your stories.</p>
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={onNavigateHome}
              className="rounded-full border border-[#d7e3db] px-4 py-2 text-sm font-semibold text-[#1a4d3a] hover:bg-[#f5f1e8]"
            >
              Continue shopping
            </button>
            {onLogout && (
              <button
                type="button"
                onClick={onLogout}
                className="rounded-full border border-[#b9382d] px-4 py-2 text-sm font-semibold text-[#b9382d] hover:bg-[#fee2e2]"
              >
                Logout
              </button>
            )}
          </div>
        </header>

        <section className="grid gap-6 sm:grid-cols-2">
          {dashboardSections.map(({ key, title, description, path, icon: Icon, accent }) => (
            <article key={key} className="rounded-3xl border border-[#e2e7e4] bg-white p-6 shadow-sm transition hover:-translate-y-0.5">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className={`inline-flex h-12 w-12 items-center justify-center rounded-2xl ${accent}`}>
                    <Icon size={20} />
                  </div>
                  <div>
                    <p className="text-base font-semibold text-[#1a1b1f]">{title}</p>
                    <p className="text-sm text-[#6a6f89]">{description}</p>
                  </div>
                </div>
                <Link
                  to={path}
                  className="inline-flex items-center gap-2 rounded-full border border-[#e2e7e4] px-4 py-2 text-xs font-semibold text-[#1a1b1f] transition hover:border-[#1a1b1f] hover:text-[#1a1b1f]"
                >
                  Go
                  <ArrowRight size={14} />
                </Link>
              </div>
            </article>
          ))}
        </section>

        <section className="space-y-3 rounded-3xl border border-dashed border-[#d7cfc1] bg-white p-6 text-[#1a1b1f]">
          <h2 className="text-xl font-semibold">Need help?</h2>
          <p className="text-sm text-[#6a6f89]">
            Reach out to our support team from the contact page and we can update your account or help with existing orders.
          </p>
          <button
            type="button"
            onClick={onNavigateHome}
            className="inline-flex items-center justify-center rounded-full bg-[#1a4d3a] px-6 py-2 text-sm font-semibold text-white shadow-lg hover:bg-[#123526]"
          >
            Browse collections
            <ArrowRight size={16} />
          </button>
        </section>
      </div>
    </main>
  );
};

export default UserDashboardPage;
