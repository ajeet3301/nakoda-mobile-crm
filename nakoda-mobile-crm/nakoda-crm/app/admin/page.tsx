'use client';
import { useState, useEffect, useRef, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { formatDistanceToNow } from 'date-fns';

interface Stats {
  total: number; hot: number; warm: number; cold: number;
  pending: number; handedOff: number; newToday: number;
  byDesk: { _id: string; count: number }[];
}
interface Customer {
  _id: string; phoneNumber: string; whatsappName: string; ownerName: string | null;
  shopName: string | null; city: string | null; productInterest: string | null;
  leadTemperature: 'hot' | 'warm' | 'cold'; status: string; assignedDesk: string | null;
  qualificationScore: number; unreadCount: number; botActive: boolean;
  lastMessageAt: string; isHandedOff: boolean; handoffSummary: string | null;
  catalogSent: boolean; isOEM: boolean | null; quantity: string | null;
}
interface Product {
  _id: string; name: string; sku: string; category: string; subcategory: string;
  description: string; retailPrice: number; wholesalePrice: number; oemPrice: number | null;
  moq: number; stock: number; isActive: boolean; isFeatured: boolean; tags: string[];
}
interface StaffMember {
  staffId: string; name: string; email: string; role: string; desk: string;
  isActive: boolean; lastLoginAt: string | null;
}

const DESK_LABELS: Record<string, { label: string; staff: string; emoji: string; color: string }> = {
  power_charging:   { label: 'Power & Charging',   staff: 'Manjur', emoji: '⚡', color: 'text-yellow-700 bg-yellow-50 border-yellow-200' },
  audio_protection: { label: 'Audio & Protection', staff: 'Sapna',  emoji: '🎧', color: 'text-blue-700 bg-blue-50 border-blue-200' },
  oem_key_accounts: { label: 'OEM & Key Accounts', staff: 'Anju',   emoji: '🏆', color: 'text-purple-700 bg-purple-50 border-purple-200' },
};
const CATEGORY_LABELS: Record<string, string> = {
  power_charging: '⚡ Power & Charging', audio: '🎧 Audio',
  protection: '🛡️ Protection', oem: '🏷️ OEM', accessories: '🔧 Accessories',
};
const DESK_DISPLAY: Record<string, string> = {
  power_charging: '⚡ Power & Charging', audio_protection: '🎧 Audio & Protection',
  oem_key_accounts: '🏆 OEM & Key Accounts', admin: '🛡️ Admin',
};
const STATUS_LABELS: Record<string, string> = {
  new: 'New', ai_qualifying: 'AI Qualifying', pending_handoff: '⏳ Pending',
  active: '✅ Active', closed: 'Closed', lost: 'Lost',
};

export default function AdminDashboard() {
  const router = useRouter();
  const [stats, setStats] = useState<Stats | null>(null);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'overview' | 'leads' | 'products' | 'staff'>('overview');
  const [leadsFilter, setLeadsFilter] = useState('all');
  const pollRef = useRef<NodeJS.Timeout | null>(null);

  const getToken = useCallback(() =>
    typeof window !== 'undefined' ? localStorage.getItem('nakoda_token') || '' : '', []);

  const fetchData = useCallback(async () => {
    try {
      const res = await fetch('/api/leads?limit=200', { headers: { Authorization: `Bearer ${getToken()}` } });
      const data = await res.json();
      if (data.customers) setCustomers(data.customers);
      if (data.stats) setStats(data.stats);
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  }, [getToken]);

  useEffect(() => {
    const stored = localStorage.getItem('nakoda_user');
    if (!stored || JSON.parse(stored).role !== 'admin') { router.push('/login'); return; }
    fetchData();
    pollRef.current = setInterval(fetchData, 10000);
    return () => { if (pollRef.current) clearInterval(pollRef.current); };
  }, [fetchData, router]);

  async function handleLogout() {
    await fetch('/api/auth', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'logout' }) });
    localStorage.clear(); router.push('/login');
  }

  const TAB_NAV = [
    { id: 'overview' as const, emoji: '📊', label: 'Overview' },
    { id: 'leads'    as const, emoji: '🎯', label: 'All Leads' },
    { id: 'products' as const, emoji: '📦', label: 'Products' },
    { id: 'staff'    as const, emoji: '👥', label: 'Staff' },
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
          {TAB_NAV.map((item) => (
            <button key={item.id} onClick={() => setActiveTab(item.id)}
              className={`sidebar-link w-full ${activeTab === item.id ? 'active' : ''}`}>
              <span className="text-lg">{item.emoji}</span>
              <span className="text-sm font-medium">{item.label}</span>
            </button>
          ))}
        </nav>
        <div className="px-4 pb-3">
          <div className="flex items-center gap-2 bg-white/10 rounded-xl px-3 py-2">
            <div className="w-2 h-2 rounded-full bg-green-400 animate-pulse" />
            <span className="text-white/70 text-xs">Live • 10s refresh</span>
          </div>
        </div>
        <div className="p-4 border-t border-white/10">
          <div className="bg-white/10 rounded-xl p-3 mb-3">
            <p className="text-white font-semibold text-sm">Administrator</p>
            <p className="text-white/60 text-xs mt-0.5">Full Access</p>
          </div>
          <button onClick={handleLogout} className="w-full text-white/60 hover:text-white text-xs py-2 rounded-lg hover:bg-white/10 transition-colors">Sign Out</button>
        </div>
      </aside>

      <main className="flex-1 overflow-y-auto scrollbar-thin">
        <div className="p-8">
          <div className="flex items-center justify-between mb-8">
            <div>
              <h1 className="font-display font-bold text-3xl text-nakoda-charcoal">
                {TAB_NAV.find((t) => t.id === activeTab)?.emoji}{' '}
                {activeTab === 'overview' ? 'Dashboard Overview' : activeTab === 'leads' ? 'Lead Management' : activeTab === 'products' ? 'Product Catalog' : 'Staff Management'}
              </h1>
              <p className="text-nakoda-warm-gray text-sm mt-1">
                {new Date().toLocaleDateString('en-IN', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
              </p>
            </div>
            <button onClick={fetchData} className="nakoda-btn-ghost text-sm px-4">↻ Refresh</button>
          </div>

          {activeTab === 'overview' && <OverviewTab stats={stats} customers={customers} loading={loading} onSwitchLeads={() => setActiveTab('leads')} />}
          {activeTab === 'leads' && <LeadsTab customers={customers} filter={leadsFilter} setFilter={setLeadsFilter} loading={loading} getToken={getToken} onRefresh={fetchData} />}
          {activeTab === 'products' && <ProductsTab getToken={getToken} />}
          {activeTab === 'staff' && <StaffTab getToken={getToken} />}
        </div>
      </main>
    </div>
  );
}

function OverviewTab({ stats, customers, loading, onSwitchLeads }: { stats: Stats | null; customers: Customer[]; loading: boolean; onSwitchLeads: () => void }) {
  if (loading || !stats) return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-5">
      {Array.from({ length: 4 }).map((_, i) => <div key={i} className="nakoda-card h-28 animate-pulse bg-nakoda-cream-dark" />)}
    </div>
  );

  const hotLeads = customers.filter((c) => c.leadTemperature === 'hot').slice(0, 6);
  const pendingHandoff = customers.filter((c) => c.status === 'pending_handoff').slice(0, 5);

  return (
    <div className="space-y-8">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-5">
        {[
          { label: 'Total Leads',     value: stats.total,   icon: '👥', bg: 'bg-white',       text: 'text-nakoda-charcoal', sub: `+${stats.newToday} today` },
          { label: 'Hot Leads',       value: stats.hot,     icon: '🔥', bg: 'bg-red-50',       text: 'text-nakoda-red',     sub: 'Ready to buy' },
          { label: 'Pending Handoff', value: stats.pending, icon: '⏳', bg: 'bg-amber-50',     text: 'text-amber-700',      sub: 'Needs human' },
          { label: 'Handed Off',      value: stats.handedOff, icon: '🤝', bg: 'bg-emerald-50', text: 'text-emerald-700',   sub: 'With sales team' },
        ].map((s) => (
          <div key={s.label} className={`${s.bg} rounded-2xl border border-nakoda-cream-dark p-6 shadow-sm`}>
            <div className="flex items-start justify-between mb-3">
              <p className="text-nakoda-warm-gray text-xs font-medium">{s.label}</p>
              <span className="text-2xl">{s.icon}</span>
            </div>
            <p className={`font-display font-bold text-4xl ${s.text}`}>{s.value}</p>
            <p className="text-nakoda-warm-gray text-xs mt-2">{s.sub}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="nakoda-card">
          <h3 className="font-display font-semibold text-nakoda-charcoal mb-5">Lead Temperature</h3>
          <div className="space-y-4">
            {[
              { label: '🔥 Hot',  value: stats.hot,  color: 'bg-nakoda-red',  tc: 'text-nakoda-red' },
              { label: '🌡️ Warm', value: stats.warm, color: 'bg-amber-400',   tc: 'text-amber-600' },
              { label: '❄️ Cold', value: stats.cold, color: 'bg-blue-400',    tc: 'text-blue-600' },
            ].map((row) => {
              const pct = stats.total > 0 ? Math.round((row.value / stats.total) * 100) : 0;
              return (
                <div key={row.label}>
                  <div className="flex justify-between text-sm mb-1.5">
                    <span className="font-medium text-nakoda-charcoal">{row.label}</span>
                    <span className={`font-bold ${row.tc}`}>{row.value} ({pct}%)</span>
                  </div>
                  <div className="bg-nakoda-cream-dark rounded-full h-3">
                    <div className={`h-3 rounded-full ${row.color} transition-all duration-700`} style={{ width: `${pct}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="nakoda-card">
          <h3 className="font-display font-semibold text-nakoda-charcoal mb-5">Desk Assignment</h3>
          <div className="space-y-3">
            {Object.entries(DESK_LABELS).map(([key, info]) => {
              const count = stats.byDesk.find((d) => d._id === key)?.count || 0;
              const pct = stats.total > 0 ? Math.round((count / stats.total) * 100) : 0;
              const [tc, bg, bc] = info.color.split(' ');
              return (
                <div key={key} className={`flex items-center gap-4 p-3 rounded-xl border ${bg} ${bc}`}>
                  <span className="text-xl">{info.emoji}</span>
                  <div className="flex-1 min-w-0">
                    <p className={`text-xs font-semibold ${tc}`}>{info.staff}</p>
                    <p className="text-xs text-nakoda-warm-gray truncate">{info.label}</p>
                  </div>
                  <div className="text-right">
                    <p className="font-bold text-nakoda-charcoal">{count}</p>
                    <p className="text-xs text-nakoda-warm-gray">{pct}%</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {pendingHandoff.length > 0 && (
        <div className="bg-amber-50 border border-amber-200 rounded-2xl p-5">
          <div className="flex items-center gap-3 mb-4">
            <span className="text-2xl">⚠️</span>
            <div>
              <h3 className="font-semibold text-amber-800">Pending Handoffs ({pendingHandoff.length})</h3>
              <p className="text-xs text-amber-600">These leads are ready for human sales agents</p>
            </div>
          </div>
          <div className="grid gap-2">
            {pendingHandoff.map((c) => {
              const di = c.assignedDesk ? DESK_LABELS[c.assignedDesk] : null;
              return (
                <div key={c._id} className="bg-white rounded-xl p-3 flex items-center justify-between border border-amber-100">
                  <div>
                    <p className="font-semibold text-sm text-nakoda-charcoal">{c.ownerName || c.whatsappName}</p>
                    <p className="text-xs text-nakoda-warm-gray">{c.shopName} {c.city ? `· ${c.city}` : ''}</p>
                  </div>
                  <div className="text-right">
                    {di && <span className={`status-badge border text-xs ${di.color}`}>{di.emoji} {di.staff}</span>}
                    <p className="text-xs text-nakoda-warm-gray mt-1">{formatDistanceToNow(new Date(c.lastMessageAt), { addSuffix: true })}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      <div>
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-display font-semibold text-nakoda-charcoal text-xl">🔥 Hot Leads</h2>
          <button onClick={onSwitchLeads} className="text-nakoda-red text-sm font-medium hover:underline">View All →</button>
        </div>
        {hotLeads.length === 0 ? (
          <div className="nakoda-card text-center py-8 text-nakoda-warm-gray">No hot leads yet</div>
        ) : (
          <div className="grid gap-3 lg:grid-cols-2">
            {hotLeads.map((c) => (
              <div key={c._id} className="bg-white rounded-2xl border border-red-100 p-4 flex items-center justify-between shadow-sm hover:shadow-md transition-shadow">
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-full bg-nakoda-red/10 flex items-center justify-center font-bold text-nakoda-red">
                    {(c.ownerName || c.whatsappName || '?')[0].toUpperCase()}
                  </div>
                  <div>
                    <p className="font-semibold text-nakoda-charcoal text-sm">{c.ownerName || c.whatsappName}</p>
                    <p className="text-xs text-nakoda-warm-gray">{c.shopName || c.phoneNumber}</p>
                    {c.productInterest && <p className="text-xs text-nakoda-red mt-0.5">{c.productInterest}</p>}
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <div className="text-right">
                    <p className="text-xs text-nakoda-warm-gray">Score</p>
                    <p className="font-bold text-nakoda-red">{c.qualificationScore}%</p>
                  </div>
                  {c.unreadCount > 0 && (
                    <span className="bg-nakoda-red text-white text-xs font-bold rounded-full w-6 h-6 flex items-center justify-center animate-pulse-ring">
                      {c.unreadCount > 9 ? '9+' : c.unreadCount}
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function LeadsTab({ customers, filter, setFilter, loading, getToken, onRefresh }: {
  customers: Customer[]; filter: string; setFilter: (f: string) => void;
  loading: boolean; getToken: () => string; onRefresh: () => void;
}) {
  const [search, setSearch] = useState('');
  const filtered = customers.filter((c) => {
    const mf = filter === 'all' || c.leadTemperature === filter || c.status === filter || c.assignedDesk === filter;
    if (!mf) return false;
    if (!search) return true;
    const t = search.toLowerCase();
    return c.whatsappName?.toLowerCase().includes(t) || c.ownerName?.toLowerCase().includes(t) || c.shopName?.toLowerCase().includes(t) || c.phoneNumber.includes(t);
  });

  async function updateStatus(phoneNumber: string, status: string) {
    await fetch('/api/leads', { method: 'PATCH', headers: { Authorization: `Bearer ${getToken()}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ phoneNumber, updates: { status } }) });
    onRefresh();
  }

  const FILTERS = [
    { value: 'all',              label: 'All' },
    { value: 'hot',              label: '🔥 Hot' },
    { value: 'warm',             label: '🌡️ Warm' },
    { value: 'cold',             label: '❄️ Cold' },
    { value: 'pending_handoff',  label: '⏳ Pending' },
    { value: 'active',           label: '✅ Active' },
    { value: 'power_charging',   label: '⚡ Manjur' },
    { value: 'audio_protection', label: '🎧 Sapna' },
    { value: 'oem_key_accounts', label: '🏆 Anju' },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap gap-3 items-center">
        <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="🔍 Search..." className="flex-1 min-w-48 bg-white border border-nakoda-cream-dark rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-nakoda-red/20" />
        <div className="flex flex-wrap gap-1.5">
          {FILTERS.map((f) => (
            <button key={f.value} onClick={() => setFilter(f.value)} className={`px-3 py-2 rounded-xl text-xs font-semibold transition-all whitespace-nowrap ${filter === f.value ? 'bg-nakoda-red text-white shadow-md' : 'bg-white border border-nakoda-cream-dark text-nakoda-warm-gray hover:text-nakoda-charcoal'}`}>
              {f.label}
            </button>
          ))}
        </div>
      </div>
      <p className="text-xs text-nakoda-warm-gray">{filtered.length} leads</p>
      {loading ? <p className="text-center py-8 text-nakoda-warm-gray">Loading...</p> : filtered.length === 0 ? (
        <div className="nakoda-card text-center py-12 text-nakoda-warm-gray">No leads match this filter</div>
      ) : (
        <div className="bg-white rounded-2xl border border-nakoda-cream-dark overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[900px]">
              <thead className="bg-nakoda-cream border-b border-nakoda-cream-dark">
                <tr>
                  {['Customer','Contact','Interest','Desk','Score','Bot','Status','Actions'].map((h) => (
                    <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-nakoda-warm-gray uppercase tracking-wide">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-nakoda-cream-dark">
                {filtered.map((c) => {
                  const di = c.assignedDesk ? DESK_LABELS[c.assignedDesk] : null;
                  return (
                    <tr key={c._id} className="hover:bg-nakoda-cream/40 transition-colors">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0 ${c.leadTemperature === 'hot' ? 'bg-red-50 text-nakoda-red' : c.leadTemperature === 'warm' ? 'bg-amber-50 text-amber-700' : 'bg-blue-50 text-blue-700'}`}>
                            {(c.ownerName || c.whatsappName || '?')[0].toUpperCase()}
                          </div>
                          <div>
                            <p className="font-medium text-sm text-nakoda-charcoal">{c.ownerName || c.whatsappName}</p>
                            {c.shopName && <p className="text-xs text-nakoda-warm-gray">{c.shopName}</p>}
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-xs text-nakoda-warm-gray"><p>{c.phoneNumber}</p>{c.city && <p>{c.city}</p>}</td>
                      <td className="px-4 py-3 text-xs text-nakoda-charcoal max-w-[140px]"><p className="truncate">{c.productInterest || '—'}</p>{c.quantity && <p className="text-nakoda-warm-gray">Qty: {c.quantity}</p>}</td>
                      <td className="px-4 py-3">{di ? <span className={`status-badge border text-xs ${di.color}`}>{di.emoji} {di.staff}</span> : <span className="text-xs text-nakoda-warm-gray">—</span>}</td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-1.5">
                          <div className="w-14 bg-nakoda-cream-dark rounded-full h-1.5"><div className="h-1.5 rounded-full bg-nakoda-gradient" style={{ width: `${c.qualificationScore}%` }} /></div>
                          <span className="text-xs font-bold text-nakoda-red w-8">{c.qualificationScore}%</span>
                        </div>
                      </td>
                      <td className="px-4 py-3">{c.botActive ? <span className="status-badge bg-purple-50 text-purple-700 border border-purple-200 text-xs">🤖 AI</span> : <span className="status-badge bg-green-50 text-green-700 border border-green-200 text-xs">👤 Human</span>}</td>
                      <td className="px-4 py-3"><span className={`status-badge border text-xs ${c.leadTemperature === 'hot' ? 'bg-red-50 text-nakoda-red border-red-200' : c.leadTemperature === 'warm' ? 'bg-amber-50 text-amber-700 border-amber-200' : 'bg-blue-50 text-blue-700 border-blue-200'}`}>{c.status.replace(/_/g, ' ')}</span></td>
                      <td className="px-4 py-3">
                        <select value={c.status} onChange={(e) => updateStatus(c.phoneNumber, e.target.value)} className="text-xs border border-nakoda-cream-dark rounded-lg px-2 py-1.5 focus:outline-none bg-white">
                          {Object.entries(STATUS_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                        </select>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

function ProductsTab({ getToken }: { getToken: () => string }) {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editProduct, setEditProduct] = useState<Product | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [searchProd, setSearchProd] = useState('');
  const [catFilter, setCatFilter] = useState('all');
  const emptyForm = { name: '', sku: '', category: 'power_charging', subcategory: '', description: '', retailPrice: '', wholesalePrice: '', oemPrice: '', moq: '1', stock: '0', isActive: true, isFeatured: false, tags: '' };
  const [form, setForm] = useState(emptyForm);

  const fetchProducts = useCallback(async () => {
    try {
      const r = await fetch('/api/products?activeOnly=false', { headers: { Authorization: `Bearer ${getToken()}` } });
      const d = await r.json(); setProducts(d.products || []);
    } catch { /**/ } finally { setLoading(false); }
  }, [getToken]);

  useEffect(() => { fetchProducts(); }, [fetchProducts]);

  function openEdit(p: Product) {
    setEditProduct(p);
    setForm({ name: p.name, sku: p.sku, category: p.category, subcategory: p.subcategory || '', description: p.description || '', retailPrice: String(p.retailPrice), wholesalePrice: String(p.wholesalePrice), oemPrice: p.oemPrice ? String(p.oemPrice) : '', moq: String(p.moq), stock: String(p.stock), isActive: p.isActive, isFeatured: p.isFeatured, tags: p.tags?.join(', ') || '' });
    setShowForm(true); setError('');
  }

  function resetForm() { setEditProduct(null); setForm(emptyForm); setShowForm(false); setError(''); }

  async function handleSave() {
    if (!form.name || !form.sku || !form.retailPrice || !form.wholesalePrice) { setError('Name, SKU, Retail & Wholesale Price required.'); return; }
    setSaving(true); setError('');
    try {
      const payload = { ...form, retailPrice: parseFloat(form.retailPrice), wholesalePrice: parseFloat(form.wholesalePrice), oemPrice: form.oemPrice ? parseFloat(form.oemPrice) : null, moq: parseInt(form.moq) || 1, stock: parseInt(form.stock) || 0, tags: form.tags.split(',').map((t) => t.trim()).filter(Boolean) };
      const url = '/api/products';
      const method = editProduct ? 'PATCH' : 'POST';
      const body = editProduct ? JSON.stringify({ productId: editProduct._id, ...payload }) : JSON.stringify(payload);
      const res = await fetch(url, { method, headers: { Authorization: `Bearer ${getToken()}`, 'Content-Type': 'application/json' }, body });
      if (!res.ok) { const d = await res.json(); throw new Error(d.error); }
      resetForm(); fetchProducts();
    } catch (e) { setError(e instanceof Error ? e.message : 'Save failed'); }
    finally { setSaving(false); }
  }

  async function patch(productId: string, updates: object) {
    await fetch('/api/products', { method: 'PATCH', headers: { Authorization: `Bearer ${getToken()}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ productId, ...updates }) });
    fetchProducts();
  }

  const displayed = products.filter((p) => {
    const mc = catFilter === 'all' || p.category === catFilter;
    const ms = !searchProd || p.name.toLowerCase().includes(searchProd.toLowerCase()) || p.sku.toLowerCase().includes(searchProd.toLowerCase());
    return mc && ms;
  });

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap gap-3 items-center">
        <input value={searchProd} onChange={(e) => setSearchProd(e.target.value)} placeholder="Search products or SKU..." className="flex-1 min-w-48 bg-white border border-nakoda-cream-dark rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-nakoda-red/20" />
        <div className="flex gap-1.5 flex-wrap">
          {['all', ...Object.keys(CATEGORY_LABELS)].map((cat) => (
            <button key={cat} onClick={() => setCatFilter(cat)} className={`px-3 py-2 rounded-xl text-xs font-semibold transition-all whitespace-nowrap ${catFilter === cat ? 'bg-nakoda-red text-white' : 'bg-white border border-nakoda-cream-dark text-nakoda-warm-gray hover:text-nakoda-charcoal'}`}>
              {cat === 'all' ? 'All' : CATEGORY_LABELS[cat]}
            </button>
          ))}
        </div>
        <button onClick={() => { resetForm(); setShowForm(true); }} className="nakoda-btn-primary text-sm whitespace-nowrap">+ Add Product</button>
      </div>
      <p className="text-xs text-nakoda-warm-gray">{displayed.length} of {products.length} products</p>

      {showForm && (
        <div className="nakoda-card border-2 border-nakoda-red/30 shadow-lg">
          <div className="flex items-center justify-between mb-5">
            <h3 className="font-display font-semibold text-nakoda-charcoal text-lg">{editProduct ? `✏️ Edit: ${editProduct.name}` : '➕ Add New Product'}</h3>
            <button onClick={resetForm} className="text-nakoda-warm-gray hover:text-nakoda-charcoal text-xl">✕</button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="md:col-span-2">
              <label className="text-xs font-semibold text-nakoda-charcoal block mb-1.5">Product Name *</label>
              <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="e.g. 65W GaN Fast Charger" className="w-full border border-nakoda-cream-dark rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-nakoda-red/30" />
            </div>
            <div>
              <label className="text-xs font-semibold text-nakoda-charcoal block mb-1.5">SKU *</label>
              <input value={form.sku} onChange={(e) => setForm({ ...form, sku: e.target.value.toUpperCase() })} placeholder="NM-CHG-65W-001" className="w-full border border-nakoda-cream-dark rounded-xl px-3 py-2.5 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-nakoda-red/30" />
            </div>
            <div>
              <label className="text-xs font-semibold text-nakoda-charcoal block mb-1.5">Category *</label>
              <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className="w-full border border-nakoda-cream-dark rounded-xl px-3 py-2.5 text-sm focus:outline-none">
                {Object.entries(CATEGORY_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </select>
            </div>
            <div>
              <label className="text-xs font-semibold text-nakoda-charcoal block mb-1.5">Subcategory</label>
              <input value={form.subcategory} onChange={(e) => setForm({ ...form, subcategory: e.target.value })} placeholder="e.g. Wall Charger" className="w-full border border-nakoda-cream-dark rounded-xl px-3 py-2.5 text-sm focus:outline-none" />
            </div>
            <div>
              <label className="text-xs font-semibold text-nakoda-charcoal block mb-1.5">Retail Price (₹) *</label>
              <input type="number" value={form.retailPrice} onChange={(e) => setForm({ ...form, retailPrice: e.target.value })} className="w-full border border-nakoda-cream-dark rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-nakoda-red/30" />
            </div>
            <div>
              <label className="text-xs font-semibold text-nakoda-charcoal block mb-1.5">Wholesale Price (₹) *</label>
              <input type="number" value={form.wholesalePrice} onChange={(e) => setForm({ ...form, wholesalePrice: e.target.value })} className="w-full border border-nakoda-cream-dark rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-nakoda-red/30" />
            </div>
            <div>
              <label className="text-xs font-semibold text-nakoda-charcoal block mb-1.5">OEM Price (₹)</label>
              <input type="number" value={form.oemPrice} onChange={(e) => setForm({ ...form, oemPrice: e.target.value })} className="w-full border border-nakoda-cream-dark rounded-xl px-3 py-2.5 text-sm focus:outline-none" />
            </div>
            <div>
              <label className="text-xs font-semibold text-nakoda-charcoal block mb-1.5">MOQ</label>
              <input type="number" value={form.moq} onChange={(e) => setForm({ ...form, moq: e.target.value })} className="w-full border border-nakoda-cream-dark rounded-xl px-3 py-2.5 text-sm focus:outline-none" />
            </div>
            <div>
              <label className="text-xs font-semibold text-nakoda-charcoal block mb-1.5">Stock</label>
              <input type="number" value={form.stock} onChange={(e) => setForm({ ...form, stock: e.target.value })} className="w-full border border-nakoda-cream-dark rounded-xl px-3 py-2.5 text-sm focus:outline-none" />
            </div>
            <div>
              <label className="text-xs font-semibold text-nakoda-charcoal block mb-1.5">Tags (comma separated)</label>
              <input value={form.tags} onChange={(e) => setForm({ ...form, tags: e.target.value })} placeholder="type-c, fast charge, 65w" className="w-full border border-nakoda-cream-dark rounded-xl px-3 py-2.5 text-sm focus:outline-none" />
            </div>
            <div className="md:col-span-2">
              <label className="text-xs font-semibold text-nakoda-charcoal block mb-1.5">Description</label>
              <textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} rows={3} className="w-full border border-nakoda-cream-dark rounded-xl px-3 py-2.5 text-sm focus:outline-none resize-none" />
            </div>
            <div className="md:col-span-2 flex items-center gap-8">
              <label className="flex items-center gap-2.5 cursor-pointer">
                <input type="checkbox" checked={form.isActive} onChange={(e) => setForm({ ...form, isActive: e.target.checked })} className="w-4 h-4 accent-nakoda-red" />
                <span className="text-sm font-medium text-nakoda-charcoal">Active</span>
              </label>
              <label className="flex items-center gap-2.5 cursor-pointer">
                <input type="checkbox" checked={form.isFeatured} onChange={(e) => setForm({ ...form, isFeatured: e.target.checked })} className="w-4 h-4 accent-amber-500" />
                <span className="text-sm font-medium text-nakoda-charcoal">★ Featured</span>
              </label>
            </div>
          </div>
          {error && <p className="text-red-600 text-sm bg-red-50 rounded-xl px-4 py-3 mt-4">{error}</p>}
          <div className="flex gap-3 mt-6">
            <button onClick={resetForm} className="nakoda-btn-ghost text-sm">Cancel</button>
            <button onClick={handleSave} disabled={saving} className="nakoda-btn-primary text-sm">{saving ? 'Saving...' : editProduct ? '✓ Update' : '✓ Add Product'}</button>
          </div>
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-4">
          {Array.from({ length: 6 }).map((_, i) => <div key={i} className="nakoda-card h-44 animate-pulse bg-nakoda-cream-dark" />)}
        </div>
      ) : displayed.length === 0 ? (
        <div className="nakoda-card text-center py-12"><p className="text-4xl mb-3">📦</p><p className="text-nakoda-warm-gray">No products yet.</p></div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-4">
          {displayed.map((p) => (
            <div key={p._id} className={`nakoda-card hover:shadow-md transition-all duration-200 ${!p.isActive ? 'opacity-50' : ''}`}>
              <div className="flex items-start justify-between mb-3">
                <div className="flex-1 min-w-0 pr-2">
                  <p className="font-semibold text-nakoda-charcoal text-sm leading-tight">{p.name}</p>
                  <p className="text-xs text-nakoda-warm-gray font-mono mt-0.5">{p.sku}</p>
                  <p className="text-xs text-nakoda-warm-gray mt-0.5">{CATEGORY_LABELS[p.category]}</p>
                </div>
                <div className="flex flex-col gap-1 flex-shrink-0">
                  {p.isFeatured && <span className="text-xs bg-amber-50 text-yellow-700 rounded-full px-2 py-0.5">★</span>}
                  <span className={`text-xs rounded-full px-2 py-0.5 ${p.isActive ? 'bg-green-50 text-green-700' : 'bg-gray-100 text-gray-500'}`}>{p.isActive ? '● Live' : '○ Off'}</span>
                </div>
              </div>
              <div className="grid grid-cols-3 gap-2 mb-3">
                <div className="bg-nakoda-cream rounded-xl p-2 text-center"><p className="text-xs text-nakoda-warm-gray">Retail</p><p className="text-sm font-bold text-nakoda-charcoal">₹{p.retailPrice.toLocaleString()}</p></div>
                <div className="bg-red-50 rounded-xl p-2 text-center"><p className="text-xs text-nakoda-warm-gray">Wholesale</p><p className="text-sm font-bold text-nakoda-red">₹{p.wholesalePrice.toLocaleString()}</p></div>
                <div className="bg-nakoda-cream rounded-xl p-2 text-center"><p className="text-xs text-nakoda-warm-gray">Stock</p><p className={`text-sm font-bold ${p.stock < 10 ? 'text-red-500' : 'text-nakoda-charcoal'}`}>{p.stock}</p></div>
              </div>
              <div className="flex gap-2 text-xs text-nakoda-warm-gray mb-3">
                <span className="bg-nakoda-cream rounded-full px-2 py-0.5">MOQ: {p.moq}</span>
                {p.oemPrice && <span className="bg-purple-50 text-purple-700 rounded-full px-2 py-0.5">OEM: ₹{p.oemPrice.toLocaleString()}</span>}
              </div>
              {p.tags?.length > 0 && (
                <div className="flex flex-wrap gap-1 mb-3">
                  {p.tags.slice(0, 4).map((tag) => <span key={tag} className="bg-nakoda-cream text-nakoda-warm-gray text-xs rounded-full px-2 py-0.5">{tag}</span>)}
                </div>
              )}
              <div className="flex gap-2">
                <button onClick={() => openEdit(p)} className="flex-1 nakoda-btn-ghost text-xs py-2">✏️ Edit</button>
                <button onClick={() => patch(p._id, { isFeatured: !p.isFeatured })} className={`px-3 py-2 rounded-xl text-xs border transition-colors ${p.isFeatured ? 'bg-amber-50 border-amber-200 text-amber-700' : 'bg-white border-nakoda-cream-dark text-nakoda-warm-gray'}`}>★</button>
                <button onClick={() => patch(p._id, { isActive: !p.isActive })} className="px-3 py-2 rounded-xl text-xs border border-nakoda-cream-dark hover:bg-nakoda-cream transition-colors text-nakoda-warm-gray">{p.isActive ? 'Hide' : 'Show'}</button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function StaffTab({ getToken }: { getToken: () => string }) {
  const [staff, setStaff] = useState<StaffMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<string | null>(null);
  const [newPassword, setNewPassword] = useState('');
  const [saving, setSaving] = useState(false);

  const fetchStaff = useCallback(async () => {
    try {
      const r = await fetch('/api/staff', { headers: { Authorization: `Bearer ${getToken()}` } });
      const d = await r.json(); setStaff(d.staff || []);
    } catch { /**/ } finally { setLoading(false); }
  }, [getToken]);

  useEffect(() => { fetchStaff(); }, [fetchStaff]);

  async function updatePassword(staffId: string) {
    if (newPassword.length < 6) { alert('Min 6 characters'); return; }
    setSaving(true);
    try {
      await fetch('/api/staff', { method: 'PATCH', headers: { Authorization: `Bearer ${getToken()}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ staffId, password: newPassword }) });
      setEditing(null); setNewPassword('');
    } finally { setSaving(false); }
  }

  async function toggleActive(staffId: string, current: boolean) {
    await fetch('/api/staff', { method: 'PATCH', headers: { Authorization: `Bearer ${getToken()}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ staffId, isActive: !current }) });
    fetchStaff();
  }

  if (loading) return <p className="text-center py-8 text-nakoda-warm-gray">Loading staff...</p>;

  return (
    <div className="space-y-4 max-w-3xl">
      {staff.map((s) => (
        <div key={s.staffId} className={`nakoda-card ${!s.isActive ? 'opacity-60' : ''}`}>
          <div className="flex items-start justify-between gap-4 flex-wrap">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-nakoda-gradient flex items-center justify-center text-white font-bold text-xl flex-shrink-0">{s.name[0]}</div>
              <div>
                <div className="flex items-center gap-2">
                  <p className="font-semibold text-nakoda-charcoal">{s.name}</p>
                  {!s.isActive && <span className="text-xs bg-gray-100 text-gray-500 rounded-full px-2 py-0.5">Inactive</span>}
                </div>
                <p className="text-xs text-nakoda-warm-gray">{s.email}</p>
                <p className="text-xs text-nakoda-warm-gray mt-0.5">{DESK_DISPLAY[s.desk] || s.desk}</p>
                {s.lastLoginAt && <p className="text-xs text-nakoda-warm-gray mt-0.5">Last login: {new Date(s.lastLoginAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</p>}
              </div>
            </div>
            <div className="flex gap-2 items-center flex-wrap">
              {editing === s.staffId ? (
                <>
                  <input type="password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} placeholder="New password (min 6)" className="border border-nakoda-cream-dark rounded-xl px-3 py-1.5 text-sm focus:outline-none w-44" />
                  <button onClick={() => updatePassword(s.staffId)} disabled={saving} className="nakoda-btn-primary text-xs px-3 py-1.5">{saving ? '...' : 'Save'}</button>
                  <button onClick={() => { setEditing(null); setNewPassword(''); }} className="nakoda-btn-ghost text-xs px-3 py-1.5">Cancel</button>
                </>
              ) : (
                <>
                  <button onClick={() => setEditing(s.staffId)} className="nakoda-btn-ghost text-xs">🔑 Change Password</button>
                  {s.role !== 'admin' && <button onClick={() => toggleActive(s.staffId, s.isActive)} className="text-xs border border-nakoda-cream-dark rounded-xl px-3 py-1.5 hover:bg-nakoda-cream transition-colors text-nakoda-warm-gray">{s.isActive ? 'Deactivate' : 'Activate'}</button>}
                </>
              )}
            </div>
          </div>
        </div>
      ))}
      <div className="bg-nakoda-gold/10 border border-nakoda-gold/30 rounded-2xl p-5 mt-6">
        <p className="text-sm font-semibold text-nakoda-charcoal mb-3">🔀 Lead Routing Logic</p>
        <div className="space-y-2 text-xs text-nakoda-warm-gray">
          <p>⚡ <strong className="text-nakoda-charcoal">Manjur (sales_1)</strong> — Chargers, cables, power banks, adapters</p>
          <p>🎧 <strong className="text-nakoda-charcoal">Sapna (sales_2)</strong> — Earphones, speakers, screen guards, cases</p>
          <p>🏆 <strong className="text-nakoda-charcoal">Anju (sales_3)</strong> — OEM/private label, distributors, large orders, key accounts</p>
        </div>
      </div>
    </div>
  );
}
