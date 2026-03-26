import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../utils/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../hooks/useToast';

const CONDITION_COLORS = { 'New': '#22c55e', 'Like New': '#84cc16', 'Good': '#eab308', 'Fair': '#f97316', 'Poor': '#ef4444' };
const EMOJI = { Textbooks: '📚', Electronics: '🖥️', Furniture: '🪑', Clothing: '🧥', Stationery: '✏️', Sports: '⚽', Other: '📦' };

export default function ListingDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const { toast, ToastContainer } = useToast();
  const [listing, setListing] = useState(null);
  const [loading, setLoading] = useState(true);
  const [flagReason, setFlagReason] = useState('');
  const [showFlag, setShowFlag] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api.get(`/listings/${id}`)
      .then(r => setListing(r.data.listing))
      .catch(() => toast('Listing not found', 'error'))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) return <div className="spinner" />;
  if (!listing) return <div className="page center muted">Listing not found.</div>;

  const color = CONDITION_COLORS[listing.condition] || '#94a3b8';
  const isOwn = user?.user_id === listing.user_id;

  const handleFavourite = async () => {
    try {
      const { data } = await api.post(`/listings/${listing.listing_id}/favourite`);
      setListing(prev => ({ ...prev, is_favourited: data.favourited }));
      toast(data.favourited ? 'Saved to favourites ♥' : 'Removed from favourites');
    } catch { toast('Could not update favourite', 'error'); }
  };

  const handleMarkSold = async () => {
    setBusy(true);
    try {
      await api.patch(`/listings/${listing.listing_id}`, { status: 'sold' });
      setListing(prev => ({ ...prev, status: 'sold' }));
      toast('Listing marked as sold');
    } catch { toast('Failed to update', 'error'); }
    finally { setBusy(false); }
  };

  const handleDelete = async () => {
    if (!confirm('Delete this listing? This cannot be undone.')) return;
    try {
      await api.delete(`/listings/${listing.listing_id}`);
      toast('Listing deleted');
      navigate('/my-listings');
    } catch { toast('Failed to delete', 'error'); }
  };

  const handleFlag = async () => {
    if (!flagReason.trim()) return toast('Enter a reason', 'error');
    setBusy(true);
    try {
      await api.post(`/listings/${listing.listing_id}/flag`, { reason: flagReason });
      setShowFlag(false);
      setFlagReason('');
      toast('Listing reported to admins');
    } catch (err) {
      toast(err.response?.data?.error || 'Could not report listing', 'error');
    } finally { setBusy(false); }
  };

  const thumb = listing.images?.[0];

  return (
    <div className="page fade-up">
      <ToastContainer />
      <button className="btn btn-ghost btn-sm mb-16" onClick={() => navigate(-1)}>← Back</button>

      <div className="detail-grid">
        {/* Image */}
        <div>
          <div className="image-carousel" style={{ position: 'relative' }}>
            {thumb && thumb !== 'placeholder.jpg'
              ? <img src={`/uploads/${thumb}`} alt={listing.title} />
              : <span>{EMOJI[listing.category_name] || '📦'}</span>
            }
            {listing.status === 'sold' && (
              <div style={{ position: 'absolute', inset: 0, background: 'rgba(0,0,0,.6)', display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: 12, color: '#f85149', fontWeight: 800, fontSize: 28, letterSpacing: 3 }}>SOLD</div>
            )}
          </div>
          <div className="flex gap-8 mt-8">
            <span className="badge" style={{ background: color + '22', color, border: `1px solid ${color}44` }}>{listing.condition}</span>
            <span className="badge" style={{ background: 'var(--border)', color: 'var(--muted)' }}>{listing.category_name}</span>
            <span className="muted" style={{ fontSize: 12, marginLeft: 'auto' }}>👁 {listing.views} views</span>
          </div>
        </div>

        {/* Info */}
        <div>
          <h1 style={{ fontSize: 26, fontWeight: 800, marginBottom: 8 }}>{listing.title}</h1>
          <div style={{ fontSize: 36, fontWeight: 800, color: 'var(--blue)', marginBottom: 16 }}>£{listing.price.toFixed(2)}</div>
          <p className="muted mb-16" style={{ lineHeight: 1.7, fontSize: 14 }}>{listing.description}</p>
          <div className="muted mb-24" style={{ fontSize: 13 }}>
            Seller: <strong style={{ color: 'var(--text)' }}>{listing.seller_name}</strong>
            {' · '}{new Date(listing.created_at).toLocaleDateString()}
          </div>

          <div className="flex gap-8" style={{ flexWrap: 'wrap' }}>
            {!isOwn && listing.status === 'active' && (
              <button className="btn btn-blue"
                onClick={() => navigate(`/messages/${listing.listing_id}/${listing.user_id}`)}>
                💬 Message Seller
              </button>
            )}
            <button className="btn btn-ghost"
              style={{ color: listing.is_favourited ? '#f85149' : undefined }}
              onClick={handleFavourite}>
              {listing.is_favourited ? '♥ Saved' : '♡ Save'}
            </button>
            {!isOwn && (
              <button className="btn btn-ghost" onClick={() => setShowFlag(v => !v)}>🚩 Report</button>
            )}
            {isOwn && listing.status === 'active' && (
              <button className="btn btn-primary" onClick={handleMarkSold} disabled={busy}>Mark as Sold</button>
            )}
            {isOwn && (
              <button className="btn btn-red" onClick={handleDelete}>Delete</button>
            )}
          </div>

          {showFlag && (
            <div className="card mt-16" style={{ padding: 16 }}>
              <label style={{ fontSize: 12, fontWeight: 700, color: 'var(--muted)', textTransform: 'uppercase', letterSpacing: .8, display: 'block', marginBottom: 8 }}>
                Reason for reporting
              </label>
              <textarea placeholder="Describe the issue…" value={flagReason} onChange={e => setFlagReason(e.target.value)} style={{ height: 80, marginBottom: 10 }} />
              <div className="flex gap-8">
                <button className="btn btn-red btn-sm" onClick={handleFlag} disabled={busy}>Submit Report</button>
                <button className="btn btn-ghost btn-sm" onClick={() => setShowFlag(false)}>Cancel</button>
              </div>
            </div>
          )}

          {listing.flag_count > 0 && (
            <div className="mt-16" style={{ fontSize: 12, color: 'var(--orange)' }}>⚠ This listing has been reported and is under review.</div>
          )}
        </div>
      </div>
    </div>
  );
}
