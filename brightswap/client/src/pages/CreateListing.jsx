import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../utils/api';
import { useToast } from '../hooks/useToast';

const CATEGORIES = ['Textbooks', 'Electronics', 'Furniture', 'Clothing', 'Stationery', 'Sports', 'Other'];
const CONDITIONS = ['New', 'Like New', 'Good', 'Fair', 'Poor'];
const CONDITION_COLORS = { 'New': '#22c55e', 'Like New': '#84cc16', 'Good': '#eab308', 'Fair': '#f97316', 'Poor': '#ef4444' };

export default function CreateListing() {
  const navigate = useNavigate();
  const { toast, ToastContainer } = useToast();
  const [step, setStep] = useState(1);
  const [form, setForm] = useState({ title: '', description: '', price: '', condition: 'Good', category: 'Textbooks' });
  const [images, setImages] = useState([]);
  const [previews, setPreviews] = useState([]);
  const [loading, setLoading] = useState(false);

  const set = (k, v) => setForm(p => ({ ...p, [k]: v }));

  const handleImages = (e) => {
    const files = Array.from(e.target.files).slice(0, 4);
    setImages(files);
    setPreviews(files.map(f => URL.createObjectURL(f)));
  };

  const submit = async () => {
    setLoading(true);
    try {
      const fd = new FormData();
      Object.entries(form).forEach(([k, v]) => fd.append(k, v));
      images.forEach(img => fd.append('images', img));
      const { data } = await api.post('/listings', fd, { headers: { 'Content-Type': 'multipart/form-data' } });
      toast('Listing posted! 🚀');
      navigate(`/listing/${data.listing.listing_id}`);
    } catch (err) {
      const errs = err.response?.data?.errors;
      toast(errs ? errs[0].msg : err.response?.data?.error || 'Failed to post listing', 'error');
    } finally { setLoading(false); }
  };

  return (
    <div className="page fade-up" style={{ maxWidth: 560 }}>
      <ToastContainer />
      <h2 style={{ fontSize: 22, fontWeight: 800, marginBottom: 4 }}>Post a Listing</h2>
      <p className="muted mb-24" style={{ fontSize: 13 }}>Step {step} of 3 — {['Basic Info', 'Details & Images', 'Review & Post'][step - 1]}</p>

      <div className="step-bar mb-24">
        {[1, 2, 3].map(s => <div key={s} className={`step-seg ${s <= step ? 'done' : ''}`} />)}
      </div>

      {/* Step 1 */}
      {step === 1 && (
        <div>
          <div className="mb-16">
            <label style={{ fontSize: 12, fontWeight: 700, color: 'var(--muted)', textTransform: 'uppercase', letterSpacing: .8, display: 'block', marginBottom: 6 }}>Title</label>
            <input placeholder="e.g. Dell Monitor 27 inch" value={form.title} onChange={e => set('title', e.target.value)} />
          </div>
          <div className="mb-16">
            <label style={{ fontSize: 12, fontWeight: 700, color: 'var(--muted)', textTransform: 'uppercase', letterSpacing: .8, display: 'block', marginBottom: 6 }}>Price (£)</label>
            <input type="number" min="0" step="0.01" placeholder="0.00" value={form.price} onChange={e => set('price', e.target.value)} />
          </div>
          <div className="mb-24">
            <label style={{ fontSize: 12, fontWeight: 700, color: 'var(--muted)', textTransform: 'uppercase', letterSpacing: .8, display: 'block', marginBottom: 6 }}>Category</label>
            <select value={form.category} onChange={e => set('category', e.target.value)}>
              {CATEGORIES.map(c => <option key={c}>{c}</option>)}
            </select>
          </div>
          <button className="btn btn-blue" onClick={() => {
            if (!form.title.trim() || !form.price) return toast('Fill in title and price', 'error');
            setStep(2);
          }}>Next →</button>
        </div>
      )}

      {/* Step 2 */}
      {step === 2 && (
        <div>
          <div className="mb-16">
            <label style={{ fontSize: 12, fontWeight: 700, color: 'var(--muted)', textTransform: 'uppercase', letterSpacing: .8, display: 'block', marginBottom: 6 }}>Description</label>
            <textarea placeholder="Describe the item, any wear, what's included…" value={form.description} onChange={e => set('description', e.target.value)} style={{ height: 100 }} />
          </div>
          <div className="mb-16">
            <label style={{ fontSize: 12, fontWeight: 700, color: 'var(--muted)', textTransform: 'uppercase', letterSpacing: .8, display: 'block', marginBottom: 8 }}>Condition</label>
            <div className="flex gap-8" style={{ flexWrap: 'wrap' }}>
              {CONDITIONS.map(c => (
                <button key={c} className={`pill ${form.condition === c ? 'active' : ''}`} onClick={() => set('condition', c)}>{c}</button>
              ))}
            </div>
          </div>
          <div className="mb-24">
            <label style={{ fontSize: 12, fontWeight: 700, color: 'var(--muted)', textTransform: 'uppercase', letterSpacing: .8, display: 'block', marginBottom: 6 }}>
              Photos (up to 4, JPEG/PNG/WebP, max 5MB each)
            </label>
            <input type="file" accept="image/jpeg,image/png,image/webp" multiple onChange={handleImages}
              style={{ fontSize: 13, padding: '8px 0', background: 'none', border: 'none', color: 'var(--muted)' }} />
            {previews.length > 0 && (
              <div className="flex gap-8 mt-8" style={{ flexWrap: 'wrap' }}>
                {previews.map((p, i) => <img key={i} src={p} alt="" style={{ width: 72, height: 72, objectFit: 'cover', borderRadius: 8, border: '1px solid var(--border)' }} />)}
              </div>
            )}
          </div>
          <div className="flex gap-8">
            <button className="btn btn-ghost" onClick={() => setStep(1)}>← Back</button>
            <button className="btn btn-blue" onClick={() => {
              if (!form.description.trim()) return toast('Add a description', 'error');
              setStep(3);
            }}>Next →</button>
          </div>
        </div>
      )}

      {/* Step 3 */}
      {step === 3 && (
        <div>
          <div className="card mb-24" style={{ padding: 20 }}>
            {previews[0] && <img src={previews[0]} alt="" style={{ width: '100%', height: 160, objectFit: 'cover', borderRadius: 8, marginBottom: 14 }} />}
            <div style={{ fontSize: 18, fontWeight: 700, marginBottom: 8 }}>{form.title}</div>
            <div style={{ fontSize: 26, fontWeight: 800, color: 'var(--blue)', marginBottom: 10 }}>£{parseFloat(form.price || 0).toFixed(2)}</div>
            <div className="flex gap-8 mb-12">
              <span className="badge" style={{ background: (CONDITION_COLORS[form.condition] || '#94a3b8') + '22', color: CONDITION_COLORS[form.condition] || '#94a3b8', border: `1px solid ${(CONDITION_COLORS[form.condition] || '#94a3b8')}44` }}>{form.condition}</span>
              <span className="badge" style={{ background: 'var(--border)', color: 'var(--muted)' }}>{form.category}</span>
            </div>
            <p className="muted" style={{ fontSize: 13, lineHeight: 1.6 }}>{form.description}</p>
          </div>
          <div className="flex gap-8">
            <button className="btn btn-ghost" onClick={() => setStep(2)}>← Back</button>
            <button className="btn btn-primary" onClick={submit} disabled={loading}>
              {loading ? 'Posting…' : '🚀 Post Listing'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
