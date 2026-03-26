import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handle = async () => {
    setError('');
    if (!form.email || !form.password) return setError('Fill in all fields.');
    setLoading(true);
    try {
      await login(form.email, form.password);
      navigate('/');
    } catch (err) {
      setError(err.response?.data?.error || 'Login failed. Check your credentials.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-wrap">
      <div className="auth-box">
        <span className="logo-big">BrightSwap</span>
        <p className="muted center" style={{ fontSize: 14 }}>Student marketplace · University of Brighton</p>

        <div className="auth-form">
          <div className="field">
            <label>University Email</label>
            <input placeholder="you@brighton.ac.uk" value={form.email}
              onChange={e => setForm(p => ({ ...p, email: e.target.value }))}
              onKeyDown={e => e.key === 'Enter' && handle()} />
          </div>
          <div className="field">
            <label>Password</label>
            <input type="password" placeholder="••••••••" value={form.password}
              onChange={e => setForm(p => ({ ...p, password: e.target.value }))}
              onKeyDown={e => e.key === 'Enter' && handle()} />
          </div>
          {error && <div className="error-msg mb-16">⚠ {error}</div>}
          <button className="btn btn-blue btn-full" onClick={handle} disabled={loading}>
            {loading ? 'Signing in…' : 'Sign In'}
          </button>
          <p className="muted center mt-16" style={{ fontSize: 13 }}>
            No account? <Link to="/register">Create one</Link>
          </p>
          <div className="auth-hint">
            <strong style={{ color: 'var(--blue)' }}>Demo accounts:</strong><br />
            <code>admin@brighton.ac.uk</code> / <code>Admin1234</code><br />
            <code>alex.chen@brighton.ac.uk</code> / <code>Password1</code>
          </div>
        </div>
      </div>
    </div>
  );
}
