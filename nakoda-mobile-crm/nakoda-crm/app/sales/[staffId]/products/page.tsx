'use client';
import { useState, useEffect, useCallback } from 'react';

interface Product {
  _id: string; name: string; sku: string; category: string; description: string;
  retailPrice: number; wholesalePrice: number; oemPrice: number | null;
  moq: number; stock: number; isFeatured: boolean; tags: string[];
}

const CATEGORY_LABELS: Record<string, string> = {
  power_charging: '⚡ Power & Charging', audio: '🎧 Audio',
  protection: '🛡️ Protection', oem: '🏷️ OEM', accessories: '🔧 Accessories',
};

export default function SalesProductsPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [cat, setCat] = useState('all');

  const fetchProducts = useCallback(async () => {
    try {
      const token = localStorage.getItem('nakoda_token') || '';
      const r = await fetch('/api/products', { headers: { Authorization: `Bearer ${token}` } });
      const d = await r.json();
      setProducts(d.products || []);
    } catch { /**/ } finally { setLoading(false); }
  }, []);

  useEffect(() => { fetchProducts(); }, [fetchProducts]);

  const displayed = products.filter((p) => {
    const mc = cat === 'all' || p.category === cat;
    const ms = !search || p.name.toLowerCase().includes(search.toLowerCase()) || p.sku.toLowerCase().includes(search.toLowerCase());
    return mc && ms;
  });

  return (
    <div className="flex flex-col h-full">
      <div className="bg-white border-b border-nakoda-cream-dark px-6 py-5">
        <h1 className="font-display font-bold text-2xl text-nakoda-charcoal mb-4">📦 Product Catalog</h1>
        <div className="flex gap-3 flex-wrap">
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search products..." className="flex-1 min-w-48 bg-nakoda-cream border border-nakoda-cream-dark rounded-xl px-4 py-2.5 text-sm focus:outline-none" />
          <div className="flex gap-1.5 flex-wrap">
            {['all', ...Object.keys(CATEGORY_LABELS)].map((c) => (
              <button key={c} onClick={() => setCat(c)} className={`px-3 py-2 rounded-xl text-xs font-semibold transition-all ${cat === c ? 'bg-nakoda-red text-white' : 'bg-nakoda-cream border border-nakoda-cream-dark text-nakoda-warm-gray'}`}>
                {c === 'all' ? 'All' : CATEGORY_LABELS[c]}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto scrollbar-thin p-6">
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {Array.from({length:6}).map((_,i) => <div key={i} className="nakoda-card h-44 animate-pulse bg-nakoda-cream-dark" />)}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {displayed.map((p) => (
              <div key={p._id} className="nakoda-card hover:shadow-md transition-all">
                <div className="flex items-start justify-between mb-3">
                  <div className="flex-1 min-w-0 pr-2">
                    <p className="font-semibold text-nakoda-charcoal text-sm">{p.name}</p>
                    <p className="text-xs font-mono text-nakoda-warm-gray">{p.sku}</p>
                    <p className="text-xs text-nakoda-warm-gray">{CATEGORY_LABELS[p.category]}</p>
                  </div>
                  <div className="flex flex-col gap-1">
                    {p.isFeatured && <span className="text-xs bg-amber-50 text-yellow-700 rounded-full px-2 py-0.5">★ Featured</span>}
                    <span className={`text-xs rounded-full px-2 py-0.5 ${p.stock > 0 ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-700'}`}>
                      {p.stock > 0 ? `${p.stock} in stock` : 'Out of stock'}
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2 mb-3">
                  <div className="bg-nakoda-cream rounded-xl p-2 text-center">
                    <p className="text-xs text-nakoda-warm-gray">Wholesale</p>
                    <p className="text-base font-bold text-nakoda-red">₹{p.wholesalePrice.toLocaleString()}</p>
                  </div>
                  <div className="bg-nakoda-cream rounded-xl p-2 text-center">
                    <p className="text-xs text-nakoda-warm-gray">MOQ</p>
                    <p className="text-base font-bold text-nakoda-charcoal">{p.moq}</p>
                  </div>
                </div>

                {p.oemPrice && (
                  <div className="bg-purple-50 rounded-xl p-2 text-center mb-3">
                    <p className="text-xs text-purple-600">OEM Price: <strong>₹{p.oemPrice.toLocaleString()}</strong></p>
                  </div>
                )}

                {p.description && (
                  <p className="text-xs text-nakoda-warm-gray line-clamp-2 mb-2">{p.description}</p>
                )}

                {p.tags?.length > 0 && (
                  <div className="flex flex-wrap gap-1">
                    {p.tags.slice(0,4).map((t) => <span key={t} className="text-xs bg-nakoda-cream text-nakoda-warm-gray rounded-full px-2 py-0.5">{t}</span>)}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
