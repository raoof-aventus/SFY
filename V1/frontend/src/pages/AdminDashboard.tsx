import { ShieldCheck, LogOut, Home, Smartphone } from 'lucide-react';
import { StoredAdminSession } from '../utils/adminSession';
import QuestionnaireAnalytics from './admin/QuestionnaireAnalytics';

type AdminDashboardPageProps = {
  session: StoredAdminSession | null;
  onNavigateHome: () => void;
  onLogout: () => void;
  onNavigateLogin: () => void;
};

const AdminDashboardPage = ({ session, onNavigateHome, onLogout, onNavigateLogin }: AdminDashboardPageProps) => {
  if (!session) {
    return (
      <div className="min-h-screen bg-[#f5efe1] px-4 py-20 text-center">
        <div className="mx-auto max-w-lg rounded-[32px] bg-white px-8 py-12 shadow-[0_25px_80px_rgba(0,0,0,0.08)]">
          <ShieldCheck className="mx-auto h-12 w-12 text-[#1a4d3a]" />
          <h1 className="mt-6 text-2xl font-serif text-[#1a4d3a]">Admin session required</h1>
          <p className="mt-4 text-sm text-[#5f6f65]">
            Please authenticate with your registered mobile number to access the Stories For You admin controls.
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <button
              type="button"
              onClick={onNavigateHome}
              className="flex-1 rounded-full border border-[#1a4d3a] px-5 py-3 text-sm font-semibold text-[#1a4d3a] transition hover:bg-[#1a4d3a] hover:text-white"
            >
              Back to Home
            </button>
            <button
              type="button"
              onClick={onNavigateLogin}
              className="flex-1 rounded-full bg-[#1a4d3a] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#0f3322]"
            >
              Go to Admin Login
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f5efe1] px-4 py-16">
      <div className="mx-auto flex max-w-4xl flex-col gap-6">
        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={onNavigateHome}
            className="flex items-center gap-2 text-sm font-semibold text-[#1a4d3a] transition hover:text-[#0f3322]"
          >
            <Home className="h-4 w-4" />
            Back to Home
          </button>
          <button
            type="button"
            onClick={onLogout}
            className="flex items-center gap-2 rounded-full border border-[#b9382d] px-4 py-2 text-sm font-semibold text-[#b9382d] transition hover:bg-[#b9382d] hover:text-white"
          >
            <LogOut className="h-4 w-4" />
            Logout
          </button>
        </div>

        <section className="rounded-[32px] bg-white px-6 py-10 shadow-[0_25px_80px_rgba(0,0,0,0.08)] sm:px-12">
          <div className="flex flex-col items-center gap-4 text-center">
            <ShieldCheck className="h-12 w-12 text-[#1a4d3a]" />
            <h1 className="text-3xl font-serif text-[#1a4d3a]">Stories For You Admin</h1>
            <p className="text-sm text-[#5f6f65]">
              Welcome back, {session.name || 'Admin'}. Manage orders, customer stories, and editorial content securely.
            </p>
          </div>
            <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2">
              <div className="rounded-3xl border border-[#e2e7e4] bg-[#f7f3eb] px-6 py-5">
              <p className="text-xs font-semibold uppercase tracking-wide text-[#5f6f65]">Signed in as</p>
              <p className="mt-2 text-lg font-semibold text-[#1a4d3a]">{session.name ?? 'Admin User'}</p>
              <div className="mt-5 flex items-center gap-2 text-sm text-[#5f6f65]">
                <Smartphone className="h-4 w-4" />
                <span>+91 {session.mobile_no}</span>
              </div>
              {session.role && (
                <div className="mt-3 inline-flex rounded-full bg-[#e8f5ef] px-3 py-1 text-xs font-semibold text-[#1a4d3a]">
                  {session.role}
                </div>
              )}
            </div>
            <div className="rounded-3xl border border-dashed border-[#d7cbb4] px-6 py-5 text-sm text-[#5f6f65]">
              <p className="text-xs font-semibold uppercase tracking-wide text-[#5f6f65]">Next steps</p>
              <ul className="mt-4 space-y-2">
                <li>• Review pending story submissions</li>
                <li>• Approve new product listings</li>
                <li>• Coordinate logistics and customer outreach</li>
              </ul>
            </div>
          </div>
        </section>
        <div className="mx-auto mt-8 max-w-4xl">
          <QuestionnaireAnalytics session={session} />
        </div>
      </div>
    </div>
  );
};

export default AdminDashboardPage;
