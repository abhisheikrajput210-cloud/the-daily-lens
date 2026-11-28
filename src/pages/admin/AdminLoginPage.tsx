import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { Lock, ShieldCheck } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

export function AdminLoginPage() {
  const { isAdmin, authMode, loginWithSupabase, loginDemo } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState(authMode === 'demo' ? 'admin@newsadda.in' : '');
  const [password, setPassword] = useState(authMode === 'demo' ? 'newsadda-admin' : '');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  if (isAdmin) {
    return <Navigate to="/admin" replace />;
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      if (authMode === 'supabase') {
        await loginWithSupabase(email, password);
      } else {
        await loginDemo(email, password);
      }
      navigate('/admin');
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-md px-4 py-16 sm:px-6">
      <div className="rounded-2xl border border-slate-200 bg-white p-8">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#EA580C] text-slate-950">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-2xl font-extrabold text-[#0F172A]">Admin Desk</h1>
            <p className="text-xs text-slate-400">
              {authMode === 'supabase' ? 'Supabase Authentication' : 'Local Demo Mode'}
            </p>
          </div>
        </div>

        {authMode === 'demo' && (
          <div className="mt-5 rounded-lg border border-amber-500/30 bg-orange-50 p-3 text-xs text-amber-300">
            <strong>Local Demo Mode:</strong> Supabase keys are not configured. Use the pre-filled demo credentials (<code>admin@newsadda.in</code> / <code>newsadda-admin</code>).
          </div>
        )}

        {error && (
          <div className="mt-4 rounded-lg border border-red-500/40 bg-red-50 p-3 text-xs text-red-700">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label htmlFor="admin-email" className="block text-xs font-medium text-slate-600">
              Email Address
            </label>
            <input
              id="admin-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-[#0F172A] focus:border-blue-500 focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="admin-password" className="block text-xs font-medium text-slate-600">
              Password
            </label>
            <input
              id="admin-password"
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-[#0F172A] focus:border-blue-500 focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#EA580C] px-4 py-2.5 text-sm font-bold text-slate-950 hover:bg-amber-400 disabled:opacity-50"
          >
            <Lock className="h-4 w-4" />
            {submitting ? 'Signing in...' : 'Sign In to Admin Desk'}
          </button>
        </form>
      </div>
    </div>
  );
}

