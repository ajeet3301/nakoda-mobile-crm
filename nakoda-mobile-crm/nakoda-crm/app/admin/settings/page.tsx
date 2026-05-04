'use client';
import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';

interface Setting {
  _id: string;
  key: string;
  value: string;
  label: string;
  category: string;
}

const CATEGORY_LABELS: Record<string, { label: string; emoji: string }> = {
  whatsapp: { label: 'WhatsApp', emoji: '💬' },
  ai:       { label: 'AI / Bot', emoji: '🤖' },
  routing:  { label: 'Lead Routing', emoji: '🔀' },
  general:  { label: 'General', emoji: '⚙️' },
};

export default function SettingsPage() {
  const router = useRouter();
  const [settings, setSettings] = useState<Setting[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [localValues, setLocalValues] = useState<Record<string, string>>({});

  const getToken = () => (typeof window !== 'undefined' ? localStorage.getItem('nakoda_token') || '' : '');

  const fetchSettings = useCallback(async () => {
    try {
      const res = await fetch('/api/settings', {
        headers: { Authorization: `Bearer ${getToken()}` },
      });
      if (res.status === 403) { router.push('/login'); return; }
      const data = await res.json();
      setSettings(data.settings || []);
      const vals: Record<string, string> = {};
      (data.settings || []).forEach((s: Setting) => { vals[s.key] = s.value; });
      setLocalValues(vals);
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  }, [router]);

  useEffect(() => { fetchSettings(); }, [fetchSettings]);

  async function handleSaveAll() {
    setSaving(true);
    try {
      const updates = Object.entries(localValues).map(([key, value]) => ({ key, value }));
      await fetch('/api/settings', {
        method: 'POST',
        headers: { Authorization: `Bearer ${getToken()}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ updates }),
      });
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    } catch (e) { console.error(e); }
    finally { setSaving(false); }
  }

  const grouped = settings.reduce<Record<string, Setting[]>>((acc, s) => {
    if (!acc[s.category]) acc[s.category] = [];
    acc[s.category].push(s);
    return acc;
  }, {});

  if (loading) {
    return (
      <div className="p-8 space-y-4">
        {Array.from({ length: 8 }).map((_, i) => (
          <div key={i} className="nakoda-card h-16 animate-pulse bg-nakoda-cream-dark" />
        ))}
      </div>
    );
  }

  return (
    <div className="p-8 max-w-3xl">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="font-display font-bold text-3xl text-nakoda-charcoal">⚙️ Settings</h1>
          <p className="text-nakoda-warm-gray text-sm mt-1">Configure your CRM and AI bot behavior</p>
        </div>
        <button
          onClick={handleSaveAll}
          disabled={saving}
          className={`nakoda-btn-primary text-sm ${saved ? 'bg-green-600' : ''}`}
        >
          {saved ? '✓ Saved!' : saving ? 'Saving...' : 'Save All Changes'}
        </button>
      </div>

      <div className="space-y-8">
        {Object.entries(CATEGORY_LABELS).map(([cat, meta]) => {
          const catSettings = grouped[cat] || [];
          if (catSettings.length === 0) return null;
          return (
            <div key={cat}>
              <h2 className="font-display font-semibold text-nakoda-charcoal text-xl mb-4 flex items-center gap-2">
                <span>{meta.emoji}</span> {meta.label}
              </h2>
              <div className="space-y-3">
                {catSettings.map((s) => {
                  const isBool = s.value === 'true' || s.value === 'false';
                  const isNumber = !isNaN(Number(s.value)) && s.value !== '';
                  const isLong = s.value?.length > 80 || s.key.includes('keywords');

                  return (
                    <div key={s.key} className="nakoda-card">
                      <div className="flex items-start justify-between gap-4">
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-semibold text-nakoda-charcoal">{s.label}</p>
                          <p className="text-xs font-mono text-nakoda-warm-gray mt-0.5">{s.key}</p>
                        </div>
                        <div className="flex-shrink-0 w-64">
                          {isBool ? (
                            <label className="flex items-center gap-3 cursor-pointer justify-end">
                              <span className="text-xs text-nakoda-warm-gray">
                                {localValues[s.key] === 'true' ? 'Enabled' : 'Disabled'}
                              </span>
                              <div
                                onClick={() =>
                                  setLocalValues((prev) => ({
                                    ...prev,
                                    [s.key]: prev[s.key] === 'true' ? 'false' : 'true',
                                  }))
                                }
                                className={`relative w-11 h-6 rounded-full cursor-pointer transition-colors duration-200 ${
                                  localValues[s.key] === 'true' ? 'bg-nakoda-red' : 'bg-nakoda-cream-dark'
                                }`}
                              >
                                <div
                                  className={`absolute top-1 w-4 h-4 bg-white rounded-full shadow transition-transform duration-200 ${
                                    localValues[s.key] === 'true' ? 'translate-x-6' : 'translate-x-1'
                                  }`}
                                />
                              </div>
                            </label>
                          ) : isLong ? (
                            <textarea
                              value={localValues[s.key] || ''}
                              onChange={(e) =>
                                setLocalValues((prev) => ({ ...prev, [s.key]: e.target.value }))
                              }
                              rows={3}
                              className="w-full border border-nakoda-cream-dark rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-nakoda-red/30 resize-none font-mono"
                            />
                          ) : (
                            <input
                              type={isNumber ? 'number' : 'text'}
                              value={localValues[s.key] || ''}
                              onChange={(e) =>
                                setLocalValues((prev) => ({ ...prev, [s.key]: e.target.value }))
                              }
                              className="w-full border border-nakoda-cream-dark rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-nakoda-red/30"
                            />
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>

      {/* Environment variables reminder */}
      <div className="mt-10 bg-nakoda-gold/10 border border-nakoda-gold/30 rounded-2xl p-5">
        <p className="font-semibold text-nakoda-charcoal text-sm mb-3">
          🔐 Secrets must be in environment variables
        </p>
        <p className="text-xs text-nakoda-warm-gray mb-3">
          These values must be set in your Vercel dashboard under Settings → Environment Variables:
        </p>
        <div className="grid grid-cols-2 gap-1 font-mono text-xs text-nakoda-charcoal">
          {[
            'MONGODB_URI', 'OPENAI_API_KEY', 'WHATSAPP_PHONE_NUMBER_ID',
            'WHATSAPP_ACCESS_TOKEN', 'WHATSAPP_VERIFY_TOKEN', 'JWT_SECRET',
            'SMTP_USER', 'SMTP_PASS', 'CATALOG_PDF_URL', 'ADMIN_EMAIL',
          ].map((v) => (
            <span key={v} className="bg-nakoda-cream rounded px-2 py-0.5">{v}</span>
          ))}
        </div>
      </div>
    </div>
  );
}
