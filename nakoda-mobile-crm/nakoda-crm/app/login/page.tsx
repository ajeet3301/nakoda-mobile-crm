'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';

type LoginMode = 'sales' | 'admin';

export default function LoginPage() {
  const router = useRouter();
  const [mode, setMode] = useState<LoginMode>('sales');
  const [staffId, setStaffId] = useState('sales_1');
  const [password, setPassword] = useState('');
  const [adminEmail, setAdminEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function handleSalesLogin(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'sales_login', staffId, password }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Login failed');
      localStorage.setItem('nakoda_token', data.token);
      localStorage.setItem('nakoda_user', JSON.stringify(data.user));
      router.push(`/sales/${staffId}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Login failed');
    } finally {
      setLoading(false);
    }
  }

  async function handleRequestOTP(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'request_otp', email: adminEmail }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to send OTP');
      setOtpSent(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed');
    } finally {
      setLoading(false);
    }
  }

  async function handleVerifyOTP(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'verify_otp', email: adminEmail, otp }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Invalid OTP');
      localStorage.setItem('nakoda_token', data.token);
      localStorage.setItem('nakoda_user', JSON.stringify(data.user));
      router.push('/admin');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-nakoda-cream relative overflow-hidden">
      {/* Background decoration */}
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-0 left-0 w-96 h-96 bg-nakoda-red/5 rounded-full blur-3xl -translate-x-1/2 -translate-y-1/2" />
        <div className="absolute bottom-0 right-0 w-96 h-96 bg-nakoda-gold/10 rounded-full blur-3xl translate-x-1/2 translate-y-1/2" />
      </div>

      <div className="w-full max-w-md mx-4 relative z-10 animate-fade-in-up">
        {/* Logo */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-nakoda-gradient shadow-xl mb-4">
            <span className="text-white font-display font-bold text-2xl">N</span>
          </div>
          <h1 className="font-display font-bold text-3xl text-nakoda-charcoal">Nakoda Mobile</h1>
          <p className="text-nakoda-warm-gray text-sm mt-1">AI Sales & CRM Portal</p>
        </div>

        {/* Tab switcher */}
        <div className="flex bg-nakoda-cream-dark rounded-2xl p-1 mb-6">
          {(['sales', 'admin'] as LoginMode[]).map((m) => (
            <button
              key={m}
              onClick={() => { setMode(m); setError(''); }}
              className={`flex-1 py-2.5 rounded-xl text-sm font-semibold transition-all duration-200 ${
                mode === m
                  ? 'bg-nakoda-gradient text-white shadow-md'
                  : 'text-nakoda-warm-gray hover:text-nakoda-charcoal'
              }`}
            >
              {m === 'sales' ? '👤 Sales Login' : '🛡️ Admin Login'}
            </button>
          ))}
        </div>

        <div className="nakoda-card">
          {/* Sales Login */}
          {mode === 'sales' && (
            <form onSubmit={handleSalesLogin} className="space-y-5">
              <div>
                <label className="text-sm font-semibold text-nakoda-charcoal block mb-2">
                  Select Your Profile
                </label>
                <select
                  value={staffId}
                  onChange={(e) => setStaffId(e.target.value)}
                  className="w-full border border-nakoda-cream-dark rounded-xl px-4 py-3 text-sm bg-nakoda-cream focus:outline-none focus:ring-2 focus:ring-nakoda-red/30"
                >
                  <option value="sales_1">⚡ Manjur — Power & Charging</option>
                  <option value="sales_2">🎧 Sapna — Audio & Protection</option>
                  <option value="sales_3">🏆 Anju — OEM & Key Accounts</option>
                </select>
              </div>
              <div>
                <label className="text-sm font-semibold text-nakoda-charcoal block mb-2">
                  Password
                </label>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  required
                  className="w-full border border-nakoda-cream-dark rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-nakoda-red/30"
                />
              </div>
              {error && <p className="text-red-600 text-sm bg-red-50 rounded-lg px-4 py-2">{error}</p>}
              <button type="submit" disabled={loading} className="nakoda-btn-primary w-full">
                {loading ? 'Signing in...' : 'Sign In →'}
              </button>
            </form>
          )}

          {/* Admin OTP Login */}
          {mode === 'admin' && (
            <>
              {!otpSent ? (
                <form onSubmit={handleRequestOTP} className="space-y-5">
                  <div>
                    <label className="text-sm font-semibold text-nakoda-charcoal block mb-2">
                      Admin Email
                    </label>
                    <input
                      type="email"
                      value={adminEmail}
                      onChange={(e) => setAdminEmail(e.target.value)}
                      placeholder="admin@nakodamobile.in"
                      required
                      className="w-full border border-nakoda-cream-dark rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-nakoda-red/30"
                    />
                  </div>
                  {error && <p className="text-red-600 text-sm bg-red-50 rounded-lg px-4 py-2">{error}</p>}
                  <button type="submit" disabled={loading} className="nakoda-btn-primary w-full">
                    {loading ? 'Sending...' : 'Send OTP →'}
                  </button>
                </form>
              ) : (
                <form onSubmit={handleVerifyOTP} className="space-y-5">
                  <p className="text-sm text-nakoda-warm-gray bg-nakoda-cream rounded-xl p-4">
                    ✅ OTP sent to <strong>{adminEmail}</strong>. Check your inbox.
                  </p>
                  <div>
                    <label className="text-sm font-semibold text-nakoda-charcoal block mb-2">
                      Enter OTP
                    </label>
                    <input
                      type="text"
                      value={otp}
                      onChange={(e) => setOtp(e.target.value)}
                      placeholder="6-digit code"
                      maxLength={6}
                      required
                      className="w-full border border-nakoda-cream-dark rounded-xl px-4 py-3 text-sm font-mono text-center text-2xl tracking-widest focus:outline-none focus:ring-2 focus:ring-nakoda-red/30"
                    />
                  </div>
                  {error && <p className="text-red-600 text-sm bg-red-50 rounded-lg px-4 py-2">{error}</p>}
                  <div className="flex gap-3">
                    <button type="button" onClick={() => { setOtpSent(false); setError(''); }} className="nakoda-btn-ghost flex-1 text-sm">
                      ← Back
                    </button>
                    <button type="submit" disabled={loading} className="nakoda-btn-primary flex-1 text-sm">
                      {loading ? 'Verifying...' : 'Verify & Enter'}
                    </button>
                  </div>
                </form>
              )}
            </>
          )}
        </div>

        <p className="text-center text-xs text-nakoda-warm-gray mt-6">
          VZOT Wholesale Mobile Accessories • Secure Portal v1.0
        </p>
      </div>
    </div>
  );
}
