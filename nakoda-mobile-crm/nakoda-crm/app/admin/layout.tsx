'use client';
import { useEffect, useState } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import Link from 'next/link';

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const stored = localStorage.getItem('nakoda_user');
    if (!stored || JSON.parse(stored).role !== 'admin') {
      router.push('/login');
    } else {
      setReady(true);
    }
  }, [router]);

  if (!ready) return null;

  // Main dashboard (/admin) has its own embedded sidebar — just render
  if (pathname === '/admin') return <>{children}</>;

  // Sub-pages get a shared nav shell
  async function handleLogout() {
    await fetch('/api/auth', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'logout' }),
    });
    localStorage.clear();
    router.push('/login');
  }

  const NAV = [
    { href: '/admin',           emoji: '📊', label: 'Dashboard' },
    { href: '/admin/analytics', emoji: '📈', label: 'Analytics' },
    { href: '/admin/settings',  emoji: '⚙️', label: 'Settings' },
  ];

  return (
    <div className="flex h-screen overflow-hidden bg-nakoda-cream">
      <aside className="w-64 bg-nakoda-gradient flex-shrink-0 flex flex-col shadow-2xl">
        <div className="p-6 border-b border-white/10">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-white/20 flex items-center justify-center">
              <span className="text-white font-display font-bold text-lg">N</span>
            </div>
            <div>
              <p className="text-white font-display font-semibold leading-tight">Nakoda Mobile</p>
              <p className="text-white/60 text-xs">Admin Portal</p>
            </div>
          </div>
        </div>
        <nav className="flex-1 p-4 space-y-1">
          {NAV.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={`sidebar-link ${pathname === item.href ? 'active' : ''}`}
            >
              <span className="text-lg">{item.emoji}</span>
              <span className="text-sm font-medium">{item.label}</span>
            </Link>
          ))}
        </nav>
        <div className="p-4 border-t border-white/10">
          <button
            onClick={handleLogout}
            className="w-full text-white/60 hover:text-white text-xs py-2 rounded-lg hover:bg-white/10 transition-colors"
          >
            Sign Out
          </button>
        </div>
      </aside>
      <main className="flex-1 overflow-y-auto scrollbar-thin">{children}</main>
    </div>
  );
}
