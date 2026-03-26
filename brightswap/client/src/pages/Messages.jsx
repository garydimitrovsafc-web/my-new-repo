import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../utils/api';

const EMOJI = { Textbooks: '📚', Electronics: '🖥️', Furniture: '🪑', Clothing: '🧥', Stationery: '✏️', Sports: '⚽', Other: '📦' };

export default function Messages() {
  const navigate = useNavigate();
  const [convs, setConvs] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/messages')
      .then(r => setConvs(r.data.conversations))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="spinner" />;

  return (
    <div className="page fade-up">
      <h2 style={{ fontSize: 22, fontWeight: 800, marginBottom: 20 }}>Messages</h2>
      {convs.length === 0
        ? <div className="center muted" style={{ padding: 60 }}>No conversations yet. Browse a listing and message a seller.</div>
        : (
          <div className="card" style={{ overflow: 'hidden' }}>
            {convs.map((c, i) => (
              <div key={`${c.listing_id}-${c.other_user_id}`}
                className="conv-item"
                style={{ borderBottom: i < convs.length - 1 ? '1px solid var(--border)' : 'none' }}
                onClick={() => navigate(`/messages/${c.listing_id}/${c.other_user_id}`)}>
                <div className="conv-avatar">
                  {c.listing_thumbnail && c.listing_thumbnail !== 'placeholder.jpg'
                    ? <img src={`/uploads/${c.listing_thumbnail}`} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: 10 }} />
                    : EMOJI[c.category_name] || '📦'
                  }
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontWeight: 700, fontSize: 14 }}>{c.other_user_name}</div>
                  <div className="muted" style={{ fontSize: 12, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {c.listing_title} · £{c.listing_price}
                  </div>
                  {c.last_message_body && (
                    <div className="muted" style={{ fontSize: 12, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', marginTop: 2 }}>
                      {c.last_message_body}
                    </div>
                  )}
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 6, flexShrink: 0 }}>
                  <span className="muted" style={{ fontSize: 11 }}>{c.last_message_at ? new Date(c.last_message_at).toLocaleDateString() : ''}</span>
                  {c.unread_count > 0 && (
                    <span style={{ background: 'var(--red)', color: '#fff', borderRadius: 10, fontSize: 11, fontWeight: 700, padding: '1px 7px' }}>{c.unread_count}</span>
                  )}
                </div>
              </div>
            ))}
          </div>
        )
      }
    </div>
  );
}
