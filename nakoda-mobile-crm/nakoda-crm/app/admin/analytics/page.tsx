'use client';
import { useState, useEffect, useCallback } from 'react';
import {
  LineChart, Line, BarChart, Bar, XAxis, YAxis,
  CartesianGrid, Tooltip, ResponsiveContainer, Legend,
  FunnelChart, Funnel, LabelList,
} from 'recharts';

interface AnalyticsData {
  range: string;
  dailyLeads: { _id: string; count: number; hot: number; warm: number; cold: number }[];
  dailyMessages: { _id: string; total: number; inbound: number; outbound: number; botSent: number }[];
  funnel: { totalLeads: number; qualified: number; handedOff: number; active: number; closed: number };
  deskPerf: { _id: string; total: number; hot: number; closed: number; avgScore: number }[];
  cityDist: { _id: string; count: number }[];
  productDist: { _id: string; count: number }[];
  oemSplit: { _id: boolean; count: number }[];
}

const DESK_NAMES: Record<string, string> = {
  power_charging: '⚡ Power',
  audio_protection: '🎧 Audio',
  oem_key_accounts: '🏆 OEM',
};

export default function AnalyticsPage() {
  const [data, setData] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [range, setRange] = useState('7d');

  const getToken = () => (typeof window !== 'undefined' ? localStorage.getItem('nakoda_token') || '' : '');

  const fetchAnalytics = useCallback(async (r: string) => {
    setLoading(true);
    try {
      const res = await fetch(`/api/analytics?range=${r}`, {
        headers: { Authorization: `Bearer ${getToken()}` },
      });
      const json = await res.json();
      setData(json);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchAnalytics(range); }, [range, fetchAnalytics]);

  const funnelData = data
    ? [
        { name: 'Total Leads',  value: data.funnel.totalLeads, fill: '#8B0000' },
        { name: 'Qualified',    value: data.funnel.qualified,  fill: '#B22222' },
        { name: 'Handed Off',   value: data.funnel.handedOff,  fill: '#C9A84C' },
        { name: 'Active',       value: data.funnel.active,     fill: '#722F37' },
        { name: 'Closed',       value: data.funnel.closed,     fill: '#2C9B5A' },
      ]
    : [];

  if (loading) {
    return (
      <div className="p-8 space-y-6">
        <div className="h-8 w-64 bg-nakoda-cream-dark rounded-xl animate-pulse" />
        <div className="grid grid-cols-3 gap-5">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="nakoda-card h-48 animate-pulse bg-nakoda-cream-dark" />
          ))}
        </div>
      </div>
    );
  }

  if (!data) return null;

  const oemYes = data.oemSplit.find((o) => o._id === true)?.count || 0;
  const oemNo  = data.oemSplit.find((o) => o._id === false)?.count || 0;
  const oemTotal = oemYes + oemNo;

  return (
    <div className="p-8 space-y-8">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display font-bold text-3xl text-nakoda-charcoal">📈 Analytics</h1>
          <p className="text-nakoda-warm-gray text-sm mt-1">Performance overview for Nakoda Mobile</p>
        </div>
        <div className="flex gap-2">
          {['7d', '30d', '90d'].map((r) => (
            <button
              key={r}
              onClick={() => setRange(r)}
              className={`px-4 py-2 rounded-xl text-sm font-semibold transition-all ${
                range === r ? 'bg-nakoda-red text-white shadow-md' : 'bg-white border border-nakoda-cream-dark text-nakoda-warm-gray hover:text-nakoda-charcoal'
              }`}
            >
              {r === '7d' ? 'Last 7 days' : r === '30d' ? 'Last 30 days' : 'Last 90 days'}
            </button>
          ))}
        </div>
      </div>

      {/* Funnel KPIs */}
      <div className="grid grid-cols-5 gap-3">
        {funnelData.map((f, i) => (
          <div key={f.name} className="nakoda-card text-center py-5">
            <p className="text-xs text-nakoda-warm-gray mb-2">{f.name}</p>
            <p className="font-display font-bold text-3xl text-nakoda-charcoal">{f.value}</p>
            {i > 0 && funnelData[i - 1].value > 0 && (
              <p className="text-xs text-nakoda-warm-gray mt-1">
                {Math.round((f.value / funnelData[i - 1].value) * 100)}% of prev
              </p>
            )}
          </div>
        ))}
      </div>

      {/* Daily Leads Chart */}
      <div className="nakoda-card">
        <h3 className="font-display font-semibold text-nakoda-charcoal text-lg mb-5">
          Daily New Leads
        </h3>
        <ResponsiveContainer width="100%" height={240}>
          <BarChart data={data.dailyLeads}>
            <CartesianGrid strokeDasharray="3 3" stroke="#F5EDE0" />
            <XAxis dataKey="_id" tick={{ fontSize: 11, fill: '#8C7B6E' }} />
            <YAxis tick={{ fontSize: 11, fill: '#8C7B6E' }} />
            <Tooltip
              contentStyle={{ background: '#fff', border: '1px solid #F5EDE0', borderRadius: '12px', fontSize: 12 }}
            />
            <Legend />
            <Bar dataKey="hot"  name="🔥 Hot"  stackId="a" fill="#8B0000" radius={[0,0,0,0]} />
            <Bar dataKey="warm" name="🌡️ Warm" stackId="a" fill="#F59E0B" radius={[0,0,0,0]} />
            <Bar dataKey="cold" name="❄️ Cold" stackId="a" fill="#60A5FA" radius={[4,4,0,0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Message Volume */}
      <div className="nakoda-card">
        <h3 className="font-display font-semibold text-nakoda-charcoal text-lg mb-5">
          Daily Message Volume
        </h3>
        <ResponsiveContainer width="100%" height={220}>
          <LineChart data={data.dailyMessages}>
            <CartesianGrid strokeDasharray="3 3" stroke="#F5EDE0" />
            <XAxis dataKey="_id" tick={{ fontSize: 11, fill: '#8C7B6E' }} />
            <YAxis tick={{ fontSize: 11, fill: '#8C7B6E' }} />
            <Tooltip
              contentStyle={{ background: '#fff', border: '1px solid #F5EDE0', borderRadius: '12px', fontSize: 12 }}
            />
            <Legend />
            <Line type="monotone" dataKey="inbound"  name="📥 Inbound"  stroke="#8B0000" strokeWidth={2} dot={false} />
            <Line type="monotone" dataKey="outbound" name="📤 Outbound" stroke="#C9A84C" strokeWidth={2} dot={false} />
            <Line type="monotone" dataKey="botSent"  name="🤖 Bot"      stroke="#722F37" strokeWidth={1.5} strokeDasharray="4 2" dot={false} />
          </LineChart>
        </ResponsiveContainer>
      </div>

      {/* Bottom grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Desk performance */}
        <div className="nakoda-card">
          <h3 className="font-display font-semibold text-nakoda-charcoal mb-4">Desk Performance</h3>
          <div className="space-y-4">
            {data.deskPerf.map((d) => (
              <div key={d._id} className="border border-nakoda-cream-dark rounded-xl p-3">
                <p className="text-sm font-semibold text-nakoda-charcoal mb-2">{DESK_NAMES[d._id] || d._id}</p>
                <div className="grid grid-cols-3 gap-2 text-center text-xs">
                  <div>
                    <p className="text-nakoda-warm-gray">Total</p>
                    <p className="font-bold text-nakoda-charcoal">{d.total}</p>
                  </div>
                  <div>
                    <p className="text-nakoda-warm-gray">Hot</p>
                    <p className="font-bold text-nakoda-red">{d.hot}</p>
                  </div>
                  <div>
                    <p className="text-nakoda-warm-gray">Avg Score</p>
                    <p className="font-bold text-nakoda-charcoal">{Math.round(d.avgScore)}%</p>
                  </div>
                </div>
              </div>
            ))}
            {data.deskPerf.length === 0 && (
              <p className="text-nakoda-warm-gray text-sm text-center py-4">No desk data yet</p>
            )}
          </div>
        </div>

        {/* Top cities */}
        <div className="nakoda-card">
          <h3 className="font-display font-semibold text-nakoda-charcoal mb-4">Top Cities</h3>
          <div className="space-y-2">
            {data.cityDist.slice(0, 8).map((c, i) => {
              const maxCount = data.cityDist[0]?.count || 1;
              const pct = Math.round((c.count / maxCount) * 100);
              return (
                <div key={c._id}>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="font-medium text-nakoda-charcoal">
                      {i + 1}. {c._id}
                    </span>
                    <span className="text-nakoda-warm-gray">{c.count}</span>
                  </div>
                  <div className="bg-nakoda-cream-dark rounded-full h-1.5">
                    <div
                      className="h-1.5 rounded-full bg-nakoda-gradient"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
            {data.cityDist.length === 0 && (
              <p className="text-nakoda-warm-gray text-sm text-center py-4">No city data yet</p>
            )}
          </div>
        </div>

        {/* OEM split + product interest */}
        <div className="space-y-5">
          {/* OEM Split */}
          <div className="nakoda-card">
            <h3 className="font-display font-semibold text-nakoda-charcoal mb-4">OEM vs Brand</h3>
            <div className="flex gap-3">
              <div className="flex-1 bg-purple-50 rounded-xl p-3 text-center">
                <p className="text-xs text-nakoda-warm-gray mb-1">OEM / Private Label</p>
                <p className="font-bold text-2xl text-purple-700">{oemYes}</p>
                {oemTotal > 0 && (
                  <p className="text-xs text-nakoda-warm-gray mt-1">{Math.round((oemYes / oemTotal) * 100)}%</p>
                )}
              </div>
              <div className="flex-1 bg-nakoda-cream rounded-xl p-3 text-center">
                <p className="text-xs text-nakoda-warm-gray mb-1">Brand / Retail</p>
                <p className="font-bold text-2xl text-nakoda-charcoal">{oemNo}</p>
                {oemTotal > 0 && (
                  <p className="text-xs text-nakoda-warm-gray mt-1">{Math.round((oemNo / oemTotal) * 100)}%</p>
                )}
              </div>
            </div>
          </div>

          {/* Top product interests */}
          <div className="nakoda-card flex-1">
            <h3 className="font-display font-semibold text-nakoda-charcoal mb-4">Product Interest</h3>
            <div className="space-y-2">
              {data.productDist.slice(0, 6).map((p) => (
                <div key={p._id} className="flex items-center justify-between text-xs">
                  <span className="font-medium text-nakoda-charcoal truncate pr-2 max-w-[75%]">{p._id}</span>
                  <span className="bg-nakoda-red/10 text-nakoda-red font-bold rounded-full px-2 py-0.5 flex-shrink-0">
                    {p.count}
                  </span>
                </div>
              ))}
              {data.productDist.length === 0 && (
                <p className="text-nakoda-warm-gray text-sm text-center py-4">No data yet</p>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
