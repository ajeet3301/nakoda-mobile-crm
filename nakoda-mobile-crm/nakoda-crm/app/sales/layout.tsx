'use client';
import { useEffect, useState } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import Link from 'next/link';

const DESK_LABELS: Record<string, string> = {
  power_charging: '⚡ Power & Charging',
  audio_protection: '🎧 Audio & Protection',
  oem_key_accounts: '🏆 OEM & Key Accounts',
  admin: '🛡️ Admin',
};

export default function SalesLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [user, setUser] = useState<{ name: string; role: string; desk: string } | null>(null);

  useEffect(() => {
    const stored = localStorage.getItem('nakoda_user');
    if (!stored) { router.push('/login'); return; }
    const u = JSON.parse(stored);
    setUser(u);
    // Route guard
    const staffId = u.staffId || u.role;
    if (pathname !== `/sales/${staffId}` && !pathname.startsWith('/sales/')) {
      router.push(`/sales/${staffId}`);
    }
  }, [router, pathname]);

  async function handleLogout() {
    await fetch('/api/auth', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'logout' }) });
    localStorage.removeItem('nakoda_token');
    localStorage.removeItem('nakoda_user');
    router.push('/login');
  }

  if (!user) return null;

  return (
    <div className="flex h-screen bg-nakoda-cream overflow-hidden">
      {/* Sidebar */}
      <aside className="w-64 bg-nakoda-gradient flex-shrink-0 flex flex-col shadow-2xl">
        {/* Brand */}
        <div className="p-6 border-b border-white/10">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-white/20 flex items-center justify-center">
              <span className="text-white font-display font-bold text-lg">N</span>
            </div>
            <div>
              <p className="text-white font-display font-semibold leading-tight">Nakoda Mobile</p>
              <p className="text-white/60 text-xs">CRM Portal</p>
            </div>
          </div>
        </div>

        {/* Nav */}
        <nav className="flex-1 p-4 space-y-1">
          <Link href={`/sales/${user.role}`} className={`sidebar-link ${pathname === `/sales/${user.role}` ? 'active' : ''}`}>
            <span className="text-lg">💬</span>
            <span className="text-sm font-medium">My Inbox</span>
          </Link>
          <Link href={`/sales/${user.role}/leads`} className={`sidebar-link ${pathname.includes('/leads') ? 'active' : ''}`}>
            <span className="text-lg">🎯</span>
            <span className="text-sm font-medium">All Leads</span>
          </Link>
          <Link href={`/sales/${user.role}/products`} className={`sidebar-link ${pathname.includes('/products') ? 'active' : ''}`}>
            <span className="text-lg">📦</span>
            <span className="text-sm font-medium">Products</span>
          </Link>
        </nav>

        {/* User card */}
        <div className="p-4 border-t border-white/10">
          <div className="bg-white/10 rounded-xl p-3 mb-3">
            <p className="text-white font-semibold text-sm">{user.name}</p>
            <p className="text-white/60 text-xs mt-0.5">{DESK_LABELS[user.desk] || user.desk}</p>
          </div>
          <button onClick={handleLogout} className="w-full text-white/60 hover:text-white text-xs py-2 rounded-lg hover:bg-white/10 transition-colors">
            Sign Out
          </button>
        </div>
      </aside>

      {/* Main content */}
      <main className="flex-1 overflow-hidden flex flex-col">
        {children}
      </main>
    </div>
  );
}
