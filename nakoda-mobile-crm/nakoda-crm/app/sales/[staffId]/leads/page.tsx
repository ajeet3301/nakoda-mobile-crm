'use client';
import { useState, useEffect, useCallback } from 'react';
import { formatDistanceToNow } from 'date-fns';

interface Customer {
  _id: string; phoneNumber: string; whatsappName: string; ownerName: string | null;
  shopName: string | null; city: string | null; productInterest: string | null;
  leadTemperature: 'hot' | 'warm' | 'cold'; status: string; assignedDesk: string | null;
  qualificationScore: number; unreadCount: number; botActive: boolean; lastMessageAt: string;
}

const TEMP_COLORS = {
  hot:  { bg: 'bg-red-50',    border: 'border-red-200',    text: 'text-nakoda-red',  dot: 'bg-red-500',  label: '🔥 Hot'  },
  warm: { bg: 'bg-amber-50',  border: 'border-amber-200',  text: 'text-amber-700',   dot: 'bg-amber-400',label: '🌡️ Warm' },
  cold: { bg: 'bg-blue-50',   border: 'border-blue-200',   text: 'text-blue-600',    dot: 'bg-blue-400', label: '❄️ Cold' },
};

export default function SalesLeadsPage({ params }: { params: { staffId: string } }) {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('all');

  const getToken = () => localStorage.getItem('nakoda_token') || '';

  const fetchLeads = useCallback(async () => {
    try {
      const res = await fetch(`/api/leads?limit=200`, { headers: { Authorization: `Bearer ${getToken()}` } });
      const data = await res.json();
      if (data.customers) setCustomers(data.customers);
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { fetchLeads(); }, [fetchLeads]);

  const filtered = customers.filter((c) => {
    const mf = filter === 'all' || c.leadTemperature === filter || c.status === filter;
    if (!mf) return false;
    if (!search) return true;
    const t = search.toLowerCase();
    return c.whatsappName?.toLowerCase().includes(t) || c.ownerName?.toLowerCase().includes(t) || c.shopName?.toLowerCase().includes(t) || c.phoneNumber.includes(t);
  });

  return (
    <div className="flex flex-col h-full">
      <div className="bg-white border-b border-nakoda-cream-dark px-6 py-5">
        <h1 className="font-display font-bold text-2xl text-nakoda-charcoal mb-4">🎯 My Leads</h1>
        <div className="flex gap-3 flex-wrap">
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search..." className="flex-1 min-w-48 bg-nakoda-cream border border-nakoda-cream-dark rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-nakoda-red/20" />
          {['all','hot','warm','cold','pending_handoff','active'].map((f) => (
            <button key={f} onClick={() => setFilter(f)} className={`px-3 py-2 rounded-xl text-xs font-semibold transition-all whitespace-nowrap ${filter === f ? 'bg-nakoda-red text-white' : 'bg-nakoda-cream border border-nakoda-cream-dark text-nakoda-warm-gray hover:text-nakoda-charcoal'}`}>
              {f === 'all' ? 'All' : f.replace('_',' ').replace(/\b\w/g,c=>c.toUpperCase())}
            </button>
          ))}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto scrollbar-thin p-6">
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {Array.from({length:6}).map((_,i) => <div key={i} className="nakoda-card h-36 animate-pulse bg-nakoda-cream-dark" />)}
          </div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-16 text-nakoda-warm-gray">No leads found</div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {filtered.map((c) => {
              const temp = TEMP_COLORS[c.leadTemperature];
              return (
                <div key={c._id} className={`nakoda-card hover:shadow-md transition-all ${temp.bg} border-2 ${temp.border}`}>
                  <div className="flex items-start justify-between mb-3">
                    <div>
                      <p className="font-semibold text-nakoda-charcoal">{c.ownerName || c.whatsappName}</p>
                      {c.shopName && <p className="text-xs text-nakoda-warm-gray">{c.shopName}</p>}
                      {c.city && <p className="text-xs text-nakoda-warm-gray">{c.city}</p>}
                    </div>
                    <div className="flex flex-col items-end gap-1">
                      <span className={`status-badge ${temp.bg} ${temp.text} border ${temp.border} text-xs`}>
                        <span className={`w-1.5 h-1.5 rounded-full ${temp.dot}`} />{temp.label}
                      </span>
                      {c.unreadCount > 0 && (
                        <span className="bg-nakoda-red text-white text-xs font-bold rounded-full w-5 h-5 flex items-center justify-center">{c.unreadCount}</span>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 mb-3">
                    <div className="flex-1 bg-white/60 rounded-full h-1.5">
                      <div className="h-1.5 rounded-full bg-nakoda-gradient" style={{ width: `${c.qualificationScore}%` }} />
                    </div>
                    <span className={`text-xs font-bold ${temp.text}`}>{c.qualificationScore}%</span>
                  </div>
                  <div className="flex items-center justify-between text-xs text-nakoda-warm-gray">
                    <span>{c.phoneNumber}</span>
                    <span>{formatDistanceToNow(new Date(c.lastMessageAt), { addSuffix: true })}</span>
                  </div>
                  {c.productInterest && (
                    <p className="text-xs font-medium text-nakoda-charcoal mt-2 bg-white/70 rounded-lg px-2 py-1">{c.productInterest}</p>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
