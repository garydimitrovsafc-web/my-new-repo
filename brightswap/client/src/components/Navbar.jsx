import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useEffect, useState } from 'react';
import api from '../utils/api';

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [unread, setUnread] = useState(0);

  useEffect(() => {
    if (!user) return;
    const fetchUnread = () => api.get('/messages/unread/count').then(r => setUnread(r.data.unread)).catch(() => {});
    fetchUnread();
    const iv = setInterval(fetchUnread, 10000);
    return () => clearInterval(iv);
  }, [user]);

  const nav = (path) => navigate(path);
  const active = (path) => pathname === path ? 'nav-btn active' : 'nav-btn';

  const handleLogout = () => { logout(); navigate('/login'); };

  return (
    <nav className="main-nav">
      <div className="flex gap-12">
        <span className="logo" onClick={() => nav('/')}>BrightSwap</span>
        <div className="nav-links">
          <button className={active('/')} onClick={() => nav('/')}>Browse</button>
          <button className={active('/sell')} onClick={() => nav('/sell')}>Sell</button>
          <button className={active('/messages')} onClick={() => nav('/messages')}>
            Messages
            {unread > 0 && <span className="unread-badge">{unread}</span>}
          </button>
          <button className={active('/my-listings')} onClick={() => nav('/my-listings')}>My Listings</button>
          {user?.is_admin ? <button className={active('/admin')} onClick={() => nav('/admin')}>🛡 Admin</button> : null}
        </div>
      </div>
      <div className="flex gap-12">
        <span className="muted" style={{ fontSize: 12 }}>{user?.display_name}</span>
        <button className="btn btn-ghost btn-sm" onClick={handleLogout}>Sign Out</button>
      </div>
    </nav>
  );
}
