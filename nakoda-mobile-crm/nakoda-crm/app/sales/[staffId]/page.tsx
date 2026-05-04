'use client';
import { useState, useEffect, useRef, useCallback } from 'react';
import { formatDistanceToNow } from 'date-fns';

interface Customer {
  _id: string;
  phoneNumber: string;
  whatsappName: string;
  ownerName: string | null;
  shopName: string | null;
  city: string | null;
  productInterest: string | null;
  leadTemperature: 'hot' | 'warm' | 'cold';
  status: string;
  assignedDesk: string | null;
  qualificationScore: number;
  unreadCount: number;
  botActive: boolean;
  lastMessageAt: string;
  isHandedOff: boolean;
  handoffSummary: string | null;
  catalogSent: boolean;
}

interface Message {
  _id: string;
  direction: 'inbound' | 'outbound';
  sender: string;
  senderName: string;
  text: string;
  timestamp: string;
  mediaType?: string;
}

const TEMP_COLORS = {
  hot: { bg: 'bg-red-50', border: 'border-red-200', text: 'text-nakoda-red', dot: 'bg-red-500', label: '🔥 Hot' },
  warm: { bg: 'bg-amber-50', border: 'border-amber-200', text: 'text-amber-700', dot: 'bg-amber-400', label: '🌡️ Warm' },
  cold: { bg: 'bg-blue-50', border: 'border-blue-200', text: 'text-blue-600', dot: 'bg-blue-400', label: '❄️ Cold' },
};

const STATUS_LABELS: Record<string, string> = {
  new: 'New',
  ai_qualifying: 'AI Qualifying',
  pending_handoff: 'Pending Handoff',
  active: 'Active',
  closed: 'Closed',
  lost: 'Lost',
};

export default function SalesInboxPage({ params }: { params: { staffId: string } }) {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [selected, setSelected] = useState<Customer | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [replyText, setReplyText] = useState('');
  const [sending, setSending] = useState(false);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<string>('all');
  const chatEndRef = useRef<HTMLDivElement>(null);
  const pollRef = useRef<NodeJS.Timeout | null>(null);

  const getToken = () => localStorage.getItem('nakoda_token') || '';

  const fetchLeads = useCallback(async () => {
    try {
      const params_filter = filter !== 'all' ? `&temperature=${filter}` : '';
      const res = await fetch(`/api/leads?search=${search}${params_filter}`, {
        headers: { Authorization: `Bearer ${getToken()}` },
      });
      const data = await res.json();
      if (data.customers) setCustomers(data.customers);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [search, filter]);

  const fetchChat = useCallback(async (phoneNumber: string) => {
    try {
      const res = await fetch(`/api/leads?phoneNumber=${phoneNumber}`, {
        headers: { Authorization: `Bearer ${getToken()}` },
      });
      const data = await res.json();
      if (data.messages) setMessages(data.messages);
      if (data.customer) {
        setSelected(data.customer);
        // Mark as read
        await fetch('/api/leads', {
          method: 'PATCH',
          headers: { Authorization: `Bearer ${getToken()}`, 'Content-Type': 'application/json' },
          body: JSON.stringify({ phoneNumber, markRead: true }),
        });
        // Update unread in list
        setCustomers((prev) =>
          prev.map((c) => (c.phoneNumber === phoneNumber ? { ...c, unreadCount: 0 } : c))
        );
      }
    } catch (err) {
      console.error(err);
    }
  }, []);

  useEffect(() => {
    fetchLeads();
    pollRef.current = setInterval(fetchLeads, 8000);
    return () => { if (pollRef.current) clearInterval(pollRef.current); };
  }, [fetchLeads]);

  useEffect(() => {
    if (selected) {
      const interval = setInterval(() => fetchChat(selected.phoneNumber), 5000);
      return () => clearInterval(interval);
    }
  }, [selected?.phoneNumber, fetchChat]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  async function handleSend() {
    if (!selected || !replyText.trim() || sending) return;
    setSending(true);
    try {
      await fetch('/api/send-message', {
        method: 'POST',
        headers: { Authorization: `Bearer ${getToken()}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ phoneNumber: selected.phoneNumber, text: replyText }),
      });
      setReplyText('');
      await fetchChat(selected.phoneNumber);
    } catch (err) {
      console.error(err);
    } finally {
      setSending(false);
    }
  }

  async function updateStatus(phoneNumber: string, status: string) {
    await fetch('/api/leads', {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${getToken()}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ phoneNumber, updates: { status } }),
    });
    fetchLeads();
    if (selected?.phoneNumber === phoneNumber) fetchChat(phoneNumber);
  }

  const filteredCustomers = customers.filter((c) => {
    const term = search.toLowerCase();
    if (!term) return true;
    return (
      c.whatsappName?.toLowerCase().includes(term) ||
      c.ownerName?.toLowerCase().includes(term) ||
      c.shopName?.toLowerCase().includes(term) ||
      c.phoneNumber.includes(term)
    );
  });

  return (
    <div className="flex h-full overflow-hidden">
      {/* Left: Customer list */}
      <div className="w-80 flex-shrink-0 border-r border-nakoda-cream-dark bg-white flex flex-col">
        {/* Header */}
        <div className="p-4 border-b border-nakoda-cream-dark">
          <h1 className="font-display font-semibold text-nakoda-charcoal text-lg mb-3">Inbox</h1>
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search customers..."
            className="w-full bg-nakoda-cream rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-nakoda-red/20"
          />
          {/* Filter tabs */}
          <div className="flex gap-1 mt-3">
            {['all', 'hot', 'warm', 'cold'].map((f) => (
              <button
                key={f}
                onClick={() => setFilter(f)}
                className={`flex-1 py-1.5 rounded-lg text-xs font-medium transition-all ${
                  filter === f ? 'bg-nakoda-red text-white' : 'text-nakoda-warm-gray hover:bg-nakoda-cream'
                }`}
              >
                {f === 'all' ? 'All' : f === 'hot' ? '🔥' : f === 'warm' ? '🌡️' : '❄️'}
              </button>
            ))}
          </div>
        </div>

        {/* List */}
        <div className="flex-1 overflow-y-auto scrollbar-thin">
          {loading ? (
            <div className="p-8 text-center text-nakoda-warm-gray text-sm">Loading...</div>
          ) : filteredCustomers.length === 0 ? (
            <div className="p-8 text-center text-nakoda-warm-gray text-sm">No leads found</div>
          ) : (
            filteredCustomers.map((c) => {
              const temp = TEMP_COLORS[c.leadTemperature];
              const isActive = selected?.phoneNumber === c.phoneNumber;
              return (
                <button
                  key={c._id}
                  onClick={() => { setSelected(c); fetchChat(c.phoneNumber); }}
                  className={`w-full text-left p-4 border-b border-nakoda-cream-dark hover:bg-nakoda-cream transition-colors ${
                    isActive ? 'bg-nakoda-red/5 border-l-2 border-l-nakoda-red' : ''
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      {/* Avatar */}
                      <div className={`w-9 h-9 rounded-full flex-shrink-0 flex items-center justify-center text-sm font-bold ${temp.bg} ${temp.text}`}>
                        {(c.ownerName || c.whatsappName || '?')[0].toUpperCase()}
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-nakoda-charcoal truncate">
                          {c.ownerName || c.whatsappName}
                        </p>
                        {c.shopName && (
                          <p className="text-xs text-nakoda-warm-gray truncate">{c.shopName}</p>
                        )}
                      </div>
                    </div>
                    <div className="flex flex-col items-end gap-1 flex-shrink-0">
                      {c.unreadCount > 0 && (
                        <span className="bg-nakoda-red text-white text-xs font-bold rounded-full w-5 h-5 flex items-center justify-center">
                          {c.unreadCount > 9 ? '9+' : c.unreadCount}
                        </span>
                      )}
                      <span className="text-xs text-nakoda-warm-gray">
                        {formatDistanceToNow(new Date(c.lastMessageAt), { addSuffix: false })}
                      </span>
                    </div>
                  </div>

                  <div className="mt-2 flex items-center gap-2 flex-wrap">
                    <span className={`status-badge ${temp.bg} ${temp.text} border ${temp.border}`}>
                      <span className={`w-1.5 h-1.5 rounded-full ${temp.dot}`} />
                      {temp.label}
                    </span>
                    {c.botActive ? (
                      <span className="status-badge bg-purple-50 text-purple-700 border border-purple-200">🤖 AI Active</span>
                    ) : (
                      <span className="status-badge bg-green-50 text-green-700 border border-green-200">👤 Human</span>
                    )}
                  </div>
                </button>
              );
            })
          )}
        </div>
      </div>

      {/* Right: Chat + Profile */}
      {selected ? (
        <div className="flex-1 flex overflow-hidden">
          {/* Chat panel */}
          <div className="flex-1 flex flex-col overflow-hidden">
            {/* Chat header */}
            <div className="bg-white border-b border-nakoda-cream-dark px-6 py-4 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-nakoda-red/10 flex items-center justify-center font-bold text-nakoda-red">
                  {(selected.ownerName || selected.whatsappName || '?')[0].toUpperCase()}
                </div>
                <div>
                  <p className="font-semibold text-nakoda-charcoal">{selected.ownerName || selected.whatsappName}</p>
                  <p className="text-xs text-nakoda-warm-gray">{selected.phoneNumber} {selected.city ? `• ${selected.city}` : ''}</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <select
                  value={selected.status}
                  onChange={(e) => updateStatus(selected.phoneNumber, e.target.value)}
                  className="text-xs border border-nakoda-cream-dark rounded-lg px-3 py-1.5 focus:outline-none focus:ring-1 focus:ring-nakoda-red/30"
                >
                  {Object.entries(STATUS_LABELS).map(([k, v]) => (
                    <option key={k} value={k}>{v}</option>
                  ))}
                </select>
              </div>
            </div>

            {/* Handoff notice */}
            {selected.handoffSummary && (
              <div className="bg-nakoda-gold/10 border-b border-nakoda-gold/30 px-6 py-3">
                <p className="text-xs font-semibold text-nakoda-charcoal mb-1">📋 AI Handoff Summary</p>
                <p className="text-xs text-nakoda-warm-gray">{selected.handoffSummary}</p>
              </div>
            )}

            {/* Messages */}
            <div className="flex-1 overflow-y-auto scrollbar-thin p-6 space-y-4 bg-nakoda-cream/50">
              {messages.map((msg) => (
                <div
                  key={msg._id}
                  className={`flex ${msg.direction === 'outbound' ? 'justify-end' : 'justify-start'}`}
                >
                  <div className="max-w-[75%]">
                    {msg.direction === 'inbound' && (
                      <p className="text-xs text-nakoda-warm-gray mb-1 ml-2">{msg.senderName}</p>
                    )}
                    <div
                      className={
                        msg.direction === 'inbound'
                          ? 'chat-bubble-in'
                          : msg.sender === 'bot'
                          ? 'chat-bubble-bot'
                          : 'chat-bubble-out'
                      }
                    >
                      {msg.sender === 'bot' && (
                        <p className="text-xs opacity-70 mb-1">🤖 Nakoda AI</p>
                      )}
                      <p className="whitespace-pre-wrap">{msg.text}</p>
                    </div>
                    <p className={`text-xs text-nakoda-warm-gray mt-1 ${msg.direction === 'outbound' ? 'text-right mr-2' : 'ml-2'}`}>
                      {new Date(msg.timestamp).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}
                    </p>
                  </div>
                </div>
              ))}
              <div ref={chatEndRef} />
            </div>

            {/* Reply box */}
            <div className="bg-white border-t border-nakoda-cream-dark p-4">
              {selected.botActive && (
                <div className="text-xs text-purple-700 bg-purple-50 rounded-lg px-3 py-2 mb-3">
                  🤖 AI bot is active. Your message will also be sent; the AI will also continue responding.
                </div>
              )}
              <div className="flex gap-3">
                <textarea
                  value={replyText}
                  onChange={(e) => setReplyText(e.target.value)}
                  onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSend(); } }}
                  placeholder="Type a reply... (Enter to send, Shift+Enter for new line)"
                  rows={2}
                  className="flex-1 border border-nakoda-cream-dark rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-nakoda-red/30 resize-none"
                />
                <button
                  onClick={handleSend}
                  disabled={!replyText.trim() || sending}
                  className="nakoda-btn-primary px-6 self-end disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {sending ? '...' : 'Send'}
                </button>
              </div>
            </div>
          </div>

          {/* Profile sidebar */}
          <div className="w-72 flex-shrink-0 border-l border-nakoda-cream-dark bg-white overflow-y-auto scrollbar-thin p-5 space-y-5">
            <h3 className="font-display font-semibold text-nakoda-charcoal text-base">Customer Profile</h3>

            {/* Score */}
            <div className="nakoda-card p-4">
              <p className="text-xs text-nakoda-warm-gray mb-2">Qualification Score</p>
              <div className="flex items-center gap-3">
                <div className="flex-1 bg-nakoda-cream-dark rounded-full h-2">
                  <div
                    className="h-2 rounded-full bg-nakoda-gradient transition-all"
                    style={{ width: `${selected.qualificationScore}%` }}
                  />
                </div>
                <span className="text-sm font-bold text-nakoda-red">{selected.qualificationScore}%</span>
              </div>
            </div>

            {/* Details */}
            <div className="space-y-3">
              {[
                { label: 'WhatsApp', value: selected.whatsappName },
                { label: 'Owner', value: selected.ownerName },
                { label: 'Shop/Company', value: selected.shopName },
                { label: 'City', value: selected.city },
                { label: 'Phone', value: selected.phoneNumber },
                { label: 'Product Interest', value: selected.productInterest },
              ].map(({ label, value }) => value ? (
                <div key={label}>
                  <p className="text-xs text-nakoda-warm-gray">{label}</p>
                  <p className="text-sm font-medium text-nakoda-charcoal mt-0.5">{value}</p>
                </div>
              ) : null)}
            </div>

            {/* OEM Status */}
            {selected.productInterest && (
              <div className="bg-nakoda-cream rounded-xl p-3">
                <p className="text-xs font-semibold text-nakoda-charcoal">Interest</p>
                <p className="text-sm text-nakoda-warm-gray mt-1">{selected.productInterest}</p>
              </div>
            )}

            {/* Catalog */}
            <div className={`rounded-xl p-3 ${selected.catalogSent ? 'bg-green-50' : 'bg-nakoda-cream'}`}>
              <p className="text-xs font-semibold text-nakoda-charcoal">
                {selected.catalogSent ? '✅ Catalog Sent' : '📄 Catalog Not Sent'}
              </p>
            </div>
          </div>
        </div>
      ) : (
        <div className="flex-1 flex items-center justify-center">
          <div className="text-center">
            <p className="text-4xl mb-4">💬</p>
            <p className="font-display font-semibold text-nakoda-charcoal text-xl">Select a conversation</p>
            <p className="text-nakoda-warm-gray text-sm mt-2">Choose a customer from the left to start chatting</p>
          </div>
        </div>
      )}
    </div>
  );
}
