import { useEffect, useState, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../utils/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../hooks/useToast';

export default function Chat() {
  const { listingId, otherUserId } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const { toast, ToastContainer } = useToast();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const bottomRef = useRef(null);

  const fetchThread = async () => {
    try {
      const r = await api.get(`/messages/${listingId}/${otherUserId}`);
      setData(r.data);
    } catch { toast('Could not load messages', 'error'); }
    finally { setLoading(false); }
  };

  useEffect(() => { fetchThread(); }, [listingId, otherUserId]);

  // Poll for new messages every 5s
  useEffect(() => {
    const iv = setInterval(fetchThread, 5000);
    return () => clearInterval(iv);
  }, [listingId, otherUserId]);

  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [data?.messages?.length]);

  const send = async () => {
    if (!input.trim()) return;
    setSending(true);
    try {
      await api.post('/messages', { listing_id: parseInt(listingId), receiver_id: parseInt(otherUserId), body: input.trim() });
      setInput('');
      await fetchThread();
    } catch (err) {
      toast(err.response?.data?.error || 'Failed to send', 'error');
    } finally { setSending(false); }
  };

  if (loading) return <div className="spinner" />;
  if (!data) return <div className="page center muted">Conversation not found.</div>;

  const { messages, listing, other_user } = data;

  return (
    <div className="page fade-up" style={{ padding: '16px 20px' }}>
      <ToastContainer />
      {/* Header */}
      <div className="flex gap-12 mb-16">
        <button className="btn btn-ghost btn-sm" onClick={() => navigate('/messages')}>← Back</button>
        <div>
          <div style={{ fontWeight: 700 }}>{other_user?.display_name}</div>
          {listing && (
            <div className="muted" style={{ fontSize: 12, cursor: 'pointer' }} onClick={() => navigate(`/listing/${listing.listing_id}`)}>
              Re: {listing.title} · <strong style={{ color: 'var(--blue)' }}>£{listing.price}</strong>
            </div>
          )}
        </div>
      </div>

      <div className="chat-wrap">
        <div className="chat-msgs">
          {messages.length === 0 && <div className="center muted" style={{ padding: 40 }}>No messages yet. Say hello!</div>}
          {messages.map(m => {
            const mine = m.sender_id === user.user_id;
            return (
              <div key={m.message_id} style={{ display: 'flex', justifyContent: mine ? 'flex-end' : 'flex-start' }}>
                <div className={`bubble ${mine ? 'mine' : 'theirs'}`}>
                  {!mine && <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--blue)', marginBottom: 4 }}>{m.sender_name}</div>}
                  {m.body}
                  <div className="time">{new Date(m.sent_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</div>
                </div>
              </div>
            );
          })}
          <div ref={bottomRef} />
        </div>

        <div className="chat-input-row">
          <input
            placeholder="Type a message…"
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && !e.shiftKey && send()}
            disabled={sending}
          />
          <button className="btn btn-blue" onClick={send} disabled={sending || !input.trim()}>
            {sending ? '…' : 'Send'}
          </button>
        </div>
      </div>
    </div>
  );
}
