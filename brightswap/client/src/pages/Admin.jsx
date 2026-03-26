import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../utils/api';
import { useToast } from '../hooks/useToast';

export default function Admin() {
  const navigate = useNavigate();
  const { toast, ToastContainer } = useToast();
  const [stats, setStats] = useState(null);
  const [flags, setFlags] = useState([]);
  const [users, setUsers] = useState([]);
  const [tab, setTab] = useState('flags');
  const [loading, setLoading] = useState(true);

  const fetchAll = async () => {
    try {
      const [s, f, u] = await Promise.all([
        api.get('/admin/stats'),
        api.get('/admin/flags'),
        api.get('/admin/users'),
      ]);
      setStats(s.data.stats);
      setFlags(f.data.flags);
      setUsers(u.data.users);
    } catch { toast('Failed to load admin data', 'error'); }
    finally { setLoading(false); }
  };

  useEffect(() => { fetchAll(); }, []);

  const approve = async (flagId) => {
    try {
      await api.post(`/admin/flags/${flagId}/approve`);
      setFlags(prev => prev.filter(f => f.flag_id !== flagId));
      toast('Listing approved — flag dismissed');
    } catch { toast('Failed', 'error'); }
  };

  const remove = async (flagId) => {
    try {
      await api.post(`/admin/flags/${flagId}/remove`);
      setFlags(prev => prev.filter(f => f.flag_id !== flagId));
      toast('Listing removed');
    } catch { toast('Failed', 'error'); }
  };

  const deleteUser = async (userId) => {
    if (!confirm('Delete this user and all their data?')) return;
    try {
      await api.delete(`/admin/users/${userId}`);
      setUsers(prev => prev.filter(u => u.user_id !== userId));
      toast('User deleted');
    } catch (err) { toast(err.response?.data?.error || 'Failed', 'error'); }
  };

  if (loading) return <div className="spinner" />;

  return (
    <div className="page fade-up">
      <ToastContainer />
      <h2 style={{ fontSize: 22, fontWeight: 800, marginBottom: 4 }}>Admin Panel</h2>
      <p className="muted mb-24" style={{ fontSize: 13 }}>Moderation and platform overview</p>

      {/* Stats */}
      {stats && (
        <div className="stat-grid mb-24">
          {[
            { label: 'Total Users',      num: stats.total_users },
            { label: 'Total Listings',   num: stats.total_listings },
            { label: 'Active Listings',  num: stats.active_listings },
            { label: 'Sold Listings',    num: stats.sold_listings },
            { label: 'Total Messages',   num: stats.total_messages },
            { label: 'Open Flags',       num: stats.open_flags, warn: stats.open_flags > 0 },
          ].map(s => (
            <div className="stat-card" key={s.label}>
              <div className="num" style={s.warn ? { color: 'var(--orange)' } : {}}>{s.num}</div>
              <div className="lbl">{s.label}</div>
            </div>
          ))}
        </div>
      )}

      {/* Tabs */}
      <div className="flex gap-8 mb-16">
        <button className={`pill ${tab === 'flags' ? 'active' : ''}`} onClick={() => setTab('flags')}>
          Flagged Listings {flags.length > 0 && `(${flags.length})`}
        </button>
        <button className={`pill ${tab === 'users' ? 'active' : ''}`} onClick={() => setTab('users')}>
          Users ({users.length})
        </button>
      </div>

      {/* Flags tab */}
      {tab === 'flags' && (
        <div>
          {flags.length === 0
            ? <div className="card center muted" style={{ padding: 60 }}>✅ No flagged listings to review.</div>
            : flags.map(f => (
              <div key={f.flag_id} className="card mb-8 flex gap-14" style={{ padding: '16px 20px', gap: 16 }}>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontWeight: 700, fontSize: 14, cursor: 'pointer', color: 'var(--blue)' }}
                    onClick={() => navigate(`/listing/${f.listing_id}`)}>
                    {f.title}
                  </div>
                  <div className="muted" style={{ fontSize: 12, marginTop: 2 }}>
                    Seller: <strong>{f.seller_name}</strong> · £{f.price} · Reported by: {f.reporter_name}
                  </div>
                  <div style={{ fontSize: 12, color: 'var(--orange)', marginTop: 6, background: '#f9731622', padding: '4px 10px', borderRadius: 6, display: 'inline-block' }}>
                    🚩 {f.reason}
                  </div>
                </div>
                <div className="flex gap-8">
                  <button className="btn btn-primary btn-sm" onClick={() => approve(f.flag_id)}>Approve</button>
                  <button className="btn btn-red btn-sm" onClick={() => remove(f.flag_id)}>Remove</button>
                </div>
              </div>
            ))
          }
        </div>
      )}

      {/* Users tab */}
      {tab === 'users' && (
        <div className="card" style={{ overflow: 'hidden' }}>
          {users.map((u, i) => (
            <div key={u.user_id} className="flex gap-12" style={{ padding: '12px 18px', borderBottom: i < users.length - 1 ? '1px solid var(--border)' : 'none', alignItems: 'center' }}>
              <div style={{ flex: 1 }}>
                <div style={{ fontWeight: 700, fontSize: 14 }}>
                  {u.display_name}
                  {u.is_admin ? <span className="badge ml-8" style={{ background: '#1f6feb22', color: 'var(--blue)', border: '1px solid var(--blue-btn)44', marginLeft: 8 }}>Admin</span> : null}
                </div>
                <div className="muted" style={{ fontSize: 12 }}>{u.email} · {u.listing_count} listings · Joined {new Date(u.created_at).toLocaleDateString()}</div>
              </div>
              {!u.is_admin && (
                <button className="btn btn-red btn-sm" onClick={() => deleteUser(u.user_id)}>Delete</button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
