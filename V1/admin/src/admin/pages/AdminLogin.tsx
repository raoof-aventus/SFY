import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Lock, Mail } from 'lucide-react';
import { useAuth } from '../../lib/auth';

const DEMO_ACCOUNTS = [
  { role: 'SuperAdmin', email: 'superadmin@sfy.com', password: 'supersecure' },
  { role: 'Manager', email: 'manager@sfy.com', password: 'managerpass' },
  { role: 'Support', email: 'support@sfy.com', password: 'supportpass' },
  { role: 'Finance', email: 'finance@sfy.com', password: 'financepass' },
];

export default function AdminLogin() {
  const navigate = useNavigate();
  const { admin, login, firstFeature, loading } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!loading && admin && firstFeature) {
      navigate(`/${firstFeature}`, { replace: true });
    }
  }, [admin, firstFeature, loading, navigate]);

  const demoList = useMemo(() => DEMO_ACCOUNTS, []);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError('');
    setSubmitting(true);

    try {
      const destination = await login(email, password);
      navigate(`/${destination ?? 'dashboard'}`, { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to log in with those credentials.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-indigo-900 to-slate-900 flex items-center justify-center px-4">
      <div className="max-w-5xl w-full grid grid-cols-1 lg:grid-cols-2 gap-10">
        <div className="bg-white/10 border border-white/20 rounded-2xl p-10 text-white shadow-2xl backdrop-blur">
          <p className="uppercase text-sm tracking-[0.3em] text-indigo-200 mb-3">Secure Console</p>
          <h1 className="text-4xl font-semibold mb-6 leading-tight">SFY Admin Access Control</h1>
          <p className="text-indigo-100 mb-6">
            Each administrator is mapped to a role and feature set inside the backend. After login you will only see the modules
            your role can access, ensuring a true permission-based experience.
          </p>
          <div className="space-y-4">
            {demoList.map((hint) => (
              <div key={hint.email} className="border border-white/20 rounded-xl p-4">
                <p className="text-xs uppercase tracking-wide text-indigo-200">{hint.role}</p>
                <p className="font-semibold">{hint.email}</p>
                <p className="text-sm text-indigo-200">Password: {hint.password}</p>
              </div>
            ))}
          </div>
        </div>

        <form onSubmit={handleSubmit} className="bg-white rounded-2xl shadow-2xl p-10 space-y-6">
          <div>
            <h2 className="text-3xl font-semibold text-gray-900">Admin Login</h2>
            <p className="text-gray-500 mt-2">Enter your admin email and password to continue.</p>
          </div>

          <div className="space-y-4">
            <label className="block">
              <span className="text-sm font-medium text-gray-700">Email</span>
              <div className="mt-1 flex items-center gap-2 rounded-xl border border-gray-200 px-4 py-3 focus-within:ring-2 focus-within:ring-indigo-500">
                <Mail className="text-gray-400" size={18} />
                <input
                  type="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  required
                  placeholder="you@sfy.com"
                  className="w-full bg-transparent text-gray-900 placeholder:text-gray-400 focus:outline-none"
                />
              </div>
            </label>

            <label className="block">
              <span className="text-sm font-medium text-gray-700">Password</span>
              <div className="mt-1 flex items-center gap-2 rounded-xl border border-gray-200 px-4 py-3 focus-within:ring-2 focus-within:ring-indigo-500">
                <Lock className="text-gray-400" size={18} />
                <input
                  type="password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  required
                  placeholder="********"
                  className="w-full bg-transparent text-gray-900 placeholder:text-gray-400 focus:outline-none"
                />
              </div>
            </label>
          </div>

          {error && (
            <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-xl bg-indigo-600 py-3 text-white font-semibold shadow-lg shadow-indigo-500/30 transition hover:bg-indigo-500 disabled:opacity-60"
          >
            {submitting ? 'Signing in...' : 'Sign in'}
          </button>

          <div className="space-y-3 border-t pt-6 text-sm text-gray-600">
            <p className="text-xs uppercase tracking-[0.3em] text-gray-500">Why role-based?</p>
            <p>
              Each role is mapped to backend permissions and the navigation you see is generated from the live configuration. No
              more hardcoded panels-everything honors the secure token issued after login.
            </p>
          </div>
        </form>
      </div>
    </div>
  );
}
