import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../utils/api';
import { useToast } from '../hooks/useToast';

const EMOJI = { Textbooks: '📚', Electronics: '🖥️', Furniture: '🪑', Clothing: '🧥', Stationery: '✏️', Sports: '⚽', Other: '📦' };

export default function MyListings() {
  const navigate = useNavigate();
  const { toast, ToastContainer } = useToast();
  const [listings, setListings] = useState([]);
  const [favourites, setFavourites] = useState([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState('active');

  useEffect(() => {
    Promise.all([
      api.get('/listings/user/me'),
      api.get('/listings/user/favourites'),
    ]).then(([mine, favs]) => {
      setListings(mine.data.listings);
      setFavourites(favs.data.listings);
    }).finally(() => setLoading(false));
  }, []);

  const markSold = async (id) => {
    try {
      await api.patch(`/listings/${id}`, { status: 'sold' });
      setListings(prev => prev.map(l => l.listing_id === id ? { ...l, status: 'sold' } : l));
      toast('Marked as sold');
    } catch { toast('Failed to update', 'error'); }
  };

  const deleteListing = async (id) => {
    if (!confirm('Delete this listing? This cannot be undone.')) return;
    try {
      await api.delete(`/listings/${id}`);
      setListings(prev => prev.filter(l => l.listing_id !== id));
      toast('Listing deleted');
    } catch { toast('Failed to delete', 'error'); }
  };

  const unfavourite = async (id) => {
    try {
      await api.post(`/listings/${id}/favourite`);
      setFavourites(prev => prev.filter(l => l.listing_id !== id));
      toast('Removed from favourites');
    } catch { toast('Failed', 'error'); }
  };

  if (loading) return <div className="spinner" />;

  const active = listings.filter(l => l.status === 'active');
  const sold   = listings.filter(l => l.status === 'sold');

  const Row = ({ l, showActions }) => (
    <div className="flex gap-12" style={{ padding: '14px 18px', borderBottom: '1px solid var(--border)', alignItems: 'center' }}>
      <div style={{ width: 44, height: 44, background: '#21262d', borderRadius: 8, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 24, flexShrink: 0, overflow: 'hidden' }}>
        {l.thumbnail && l.thumbnail !== 'placeholder.jpg'
          ? <img src={`/uploads/${l.thumbnail}`} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
          : EMOJI[l.category_name] || '📦'}
      </div>
      <div style={{ flex: 1, minWidth: 0, cursor: 'pointer' }} onClick={() => navigate(`/listing/${l.listing_id}`)}>
        <div style={{ fontWeight: 700, fontSize: 14, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{l.title}</div>
        <div className="muted" style={{ fontSize: 12 }}>£{l.price.toFixed(2)} · 👁 {l.views} views · {l.category_name}</div>
      </div>
      {showActions && (
        <div className="flex gap-8">
          {l.status === 'active' && (
            <button className="btn btn-primary btn-sm" onClick={() => markSold(l.listing_id)}>Mark Sold</button>
          )}
          <button className="btn btn-red btn-sm" onClick={() => deleteListing(l.listing_id)}>Delete</button>
        </div>
      )}
    </div>
  );

  return (
    <div className="page fade-up">
      <ToastContainer />
      <div className="flex gap-12 mb-24" style={{ justifyContent: 'space-between' }}>
        <h2 style={{ fontSize: 22, fontWeight: 800 }}>My Listings</h2>
        <button className="btn btn-primary" onClick={() => navigate('/sell')}>+ New Listing</button>
      </div>

      {/* Tabs */}
      <div className="flex gap-8 mb-16">
        {[['active', `Active (${active.length})`], ['sold', `Sold (${sold.length})`], ['saved', `Saved (${favourites.length})`]].map(([key, label]) => (
          <button key={key} className={`pill ${tab === key ? 'active' : ''}`} onClick={() => setTab(key)}>{label}</button>
        ))}
      </div>

      {tab === 'active' && (
        <div className="card" style={{ overflow: 'hidden' }}>
          {active.length === 0
            ? <div className="center muted" style={{ padding: 40 }}>No active listings. <span style={{ color: 'var(--blue)', cursor: 'pointer' }} onClick={() => navigate('/sell')}>Post one now →</span></div>
            : active.map(l => <Row key={l.listing_id} l={l} showActions />)
          }
        </div>
      )}

      {tab === 'sold' && (
        <div className="card" style={{ overflow: 'hidden' }}>
          {sold.length === 0
            ? <div className="center muted" style={{ padding: 40 }}>No sold listings yet.</div>
            : sold.map(l => <Row key={l.listing_id} l={l} showActions={false} />)
          }
        </div>
      )}

      {tab === 'saved' && (
        <div>
          {favourites.length === 0
            ? <div className="center muted" style={{ padding: 40 }}>No saved listings.</div>
            : <div className="grid-4">
                {favourites.map(l => (
                  <div key={l.listing_id} className="card listing-card fade-up" onClick={() => navigate(`/listing/${l.listing_id}`)}>
                    <div className="thumb">
                      {l.thumbnail && l.thumbnail !== 'placeholder.jpg'
                        ? <img src={`/uploads/${l.thumbnail}`} alt={l.title} />
                        : <span>{EMOJI[l.category_name] || '📦'}</span>}
                      {l.status === 'sold' && <div className="sold-overlay">SOLD</div>}
                    </div>
                    <div className="info">
                      <div className="title">{l.title}</div>
                      <div className="price">£{l.price.toFixed(2)}</div>
                      <div className="meta"><span>{l.seller_name}</span><span>👁 {l.views}</span></div>
                      <button className="btn btn-ghost btn-sm mt-8" onClick={e => { e.stopPropagation(); unfavourite(l.listing_id); }}>♥ Remove</button>
                    </div>
                  </div>
                ))}
              </div>
          }
        </div>
      )}
    </div>
  );
}
