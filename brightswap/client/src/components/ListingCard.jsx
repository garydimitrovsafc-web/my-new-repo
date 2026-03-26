import { useNavigate } from 'react-router-dom';

const CONDITION_COLORS = { 'New': '#22c55e', 'Like New': '#84cc16', 'Good': '#eab308', 'Fair': '#f97316', 'Poor': '#ef4444' };
const EMOJI = { Textbooks: '📚', Electronics: '🖥️', Furniture: '🪑', Clothing: '🧥', Stationery: '✏️', Sports: '⚽', Other: '📦' };

export default function ListingCard({ listing, onFavourite }) {
  const navigate = useNavigate();
  const color = CONDITION_COLORS[listing.condition] || '#94a3b8';

  return (
    <div className="card listing-card fade-up" onClick={() => navigate(`/listing/${listing.listing_id}`)}>
      <div className="thumb">
        {listing.thumbnail && listing.thumbnail !== 'placeholder.jpg'
          ? <img src={`/uploads/${listing.thumbnail}`} alt={listing.title} />
          : <span>{EMOJI[listing.category_name] || '📦'}</span>
        }
        {listing.status === 'sold' && <div className="sold-overlay">SOLD</div>}
      </div>
      <div className="info">
        <div className="title">{listing.title}</div>
        <div className="flex gap-8" style={{ justifyContent: 'space-between' }}>
          <span className="price">£{listing.price.toFixed(2)}</span>
          <span className="badge" style={{ background: color + '22', color, border: `1px solid ${color}44` }}>
            {listing.condition}
          </span>
        </div>
        <div className="meta">
          <span>{listing.category_name}</span>
          <span>👁 {listing.views}</span>
        </div>
        {onFavourite && (
          <button
            className="btn btn-ghost btn-sm mt-8"
            style={{ color: listing.is_favourited ? '#f85149' : undefined }}
            onClick={e => { e.stopPropagation(); onFavourite(listing.listing_id, listing.is_favourited); }}
          >
            {listing.is_favourited ? '♥ Saved' : '♡ Save'}
          </button>
        )}
      </div>
    </div>
  );
}
