import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Lock, Mail } from 'lucide-react';
import { useAuth } from '../../lib/auth';
import logo from '../../assets/logo.png';

const DEMO_ACCOUNTS = [
  { role: 'SuperAdmin', email: 'superadmin@sfy.com', password: 'supersecure' },
  { role: 'Manager', email: 'manager@sfy.com', password: 'managerpass' },
  { role: 'Support', email: 'support@sfy.com', password: 'supportpass' },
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
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-indigo-900 to-slate-900 flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-5xl grid gap-8 rounded-[32px] bg-white/5 p-2 shadow-2xl shadow-black/40 backdrop-blur-md sm:p-4 lg:grid-cols-2">
        <div className="hidden rounded-[28px] bg-emerald-950/90 p-10 text-center text-white lg:flex lg:flex-col lg:items-center lg:justify-center"style={{backgroundColor:"#f4efdc"}}>
          <div className="flex flex-col items-center gap-6"style={{}}>
            <img src={logo} alt="Stories For You" className="w-40" />
            <div>
              <p className="text-xl font-semibold tracking-wide uppercase text-emerald-200"style={{color: "rgba(45, 59, 53, 1)"}}>Stories For You</p>
              <p className="text-sm text-emerald-100/80"style={{color: "rgba(45, 59, 53, 1)"}}>Admin Control Center</p>
            </div>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="bg-white rounded-[28px] p-10 shadow-xl space-y-6">
          <div className="flex items-center gap-4 lg:hidden">
            <img src={logo} alt="Stories For You" className="w-16" />
            <div>
              <p className="text-base font-semibold text-gray-900 uppercase tracking-wide">Stories For You</p>
              <p className="text-sm text-gray-500">Admin Control Center</p>
            </div>
          </div>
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
        </form>
      </div>
    </div>
  );
}
