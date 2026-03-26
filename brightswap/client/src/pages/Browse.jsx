import { useState, useEffect, useCallback } from 'react';
import api from '../utils/api';
import ListingCard from '../components/ListingCard';
import { useToast } from '../hooks/useToast';

const CATEGORIES = ['Textbooks', 'Electronics', 'Furniture', 'Clothing', 'Stationery', 'Sports', 'Other'];
const CONDITIONS = ['New', 'Like New', 'Good', 'Fair', 'Poor'];
const SORTS = [
  { value: 'newest', label: 'Newest first' },
  { value: 'price_asc', label: 'Price: Low → High' },
  { value: 'price_desc', label: 'Price: High → Low' },
  { value: 'popular', label: 'Most viewed' },
];

export default function Browse() {
  const { toast, ToastContainer } = useToast();
  const [listings, setListings] = useState([]);
  const [total, setTotal]       = useState(0);
  const [loading, setLoading]   = useState(true);
  const [search, setSearch]     = useState('');
  const [category, setCategory] = useState('');
  const [condition, setCondition] = useState('');
  const [maxPrice, setMaxPrice] = useState(200);
  const [sort, setSort]         = useState('newest');
  const [page, setPage]         = useState(1);

  const fetchListings = useCallback(async () => {
    setLoading(true);
    try {
      const params = { sort, page, limit: 20 };
      if (search)   params.search    = search;
      if (category) params.category  = category;
      if (condition) params.condition = condition;
      params.max_price = maxPrice;

      const { data } = await api.get('/listings', { params });
      setListings(data.listings);
      setTotal(data.total);
    } catch { toast('Failed to load listings', 'error'); }
    finally { setLoading(false); }
  }, [search, category, condition, maxPrice, sort, page]);

  useEffect(() => { setPage(1); }, [search, category, condition, maxPrice, sort]);
  useEffect(() => { fetchListings(); }, [fetchListings]);

  // Debounce search
  const [searchInput, setSearchInput] = useState('');
  useEffect(() => {
    const t = setTimeout(() => setSearch(searchInput), 350);
    return () => clearTimeout(t);
  }, [searchInput]);

  const handleFavourite = async (id, isFav) => {
    try {
      await api.post(`/listings/${id}/favourite`);
      setListings(prev => prev.map(l => l.listing_id === id ? { ...l, is_favourited: !isFav } : l));
      toast(isFav ? 'Removed from favourites' : 'Saved to favourites ♥');
    } catch { toast('Could not update favourite', 'error'); }
  };

  return (
    <div className="page fade-up">
      <ToastContainer />

      {/* Search */}
      <div className="mb-16">
        <input
          placeholder="🔍  Search listings…"
          value={searchInput}
          onChange={e => setSearchInput(e.target.value)}
          style={{ fontSize: 15, padding: '12px 16px' }}
        />
      </div>

      {/* Category pills */}
      <div className="flex gap-8 mb-8" style={{ flexWrap: 'wrap' }}>
        <button className={`pill ${category === '' ? 'active' : ''}`} onClick={() => setCategory('')}>All</button>
        {CATEGORIES.map(c => (
          <button key={c} className={`pill ${category === c ? 'active' : ''}`} onClick={() => setCategory(c)}>{c}</button>
        ))}
      </div>

      {/* Condition pills */}
      <div className="flex gap-8 mb-8" style={{ flexWrap: 'wrap' }}>
        <button className={`pill ${condition === '' ? 'active' : ''}`} onClick={() => setCondition('')}>Any Condition</button>
        {CONDITIONS.map(c => (
          <button key={c} className={`pill ${condition === c ? 'active' : ''}`} onClick={() => setCondition(c)}>{c}</button>
        ))}
      </div>

      {/* Price + Sort */}
      <div className="flex gap-12 mb-24" style={{ flexWrap: 'wrap' }}>
        <div className="flex gap-8" style={{ flex: 1, minWidth: 220 }}>
          <span className="muted" style={{ fontSize: 13, whiteSpace: 'nowrap' }}>
            Max: <strong style={{ color: 'var(--text)' }}>£{maxPrice}</strong>
          </span>
          <input type="range" min={0} max={500} value={maxPrice}
            onChange={e => setMaxPrice(+e.target.value)}
            style={{ flex: 1, accentColor: 'var(--blue)', background: 'transparent', border: 'none', padding: 0 }}
          />
        </div>
        <select value={sort} onChange={e => setSort(e.target.value)} style={{ width: 'auto', minWidth: 160 }}>
          {SORTS.map(s => <option key={s.value} value={s.value}>{s.label}</option>)}
        </select>
      </div>

      <div className="muted mb-16" style={{ fontSize: 13 }}>{total} listing{total !== 1 ? 's' : ''} found</div>

      {loading ? <div className="spinner" /> : (
        <>
          {listings.length === 0
            ? <div className="center muted" style={{ padding: 60 }}>No listings match your filters.</div>
            : <div className="grid-4">{listings.map(l => <ListingCard key={l.listing_id} listing={l} onFavourite={handleFavourite} />)}</div>
          }
          {total > 20 && (
            <div className="flex gap-8 mt-24" style={{ justifyContent: 'center' }}>
              <button className="btn btn-ghost btn-sm" disabled={page === 1} onClick={() => setPage(p => p - 1)}>← Prev</button>
              <span className="muted" style={{ fontSize: 13, padding: '5px 12px' }}>Page {page}</span>
              <button className="btn btn-ghost btn-sm" disabled={listings.length < 20} onClick={() => setPage(p => p + 1)}>Next →</button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
