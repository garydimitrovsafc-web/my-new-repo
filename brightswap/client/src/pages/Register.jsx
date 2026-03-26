import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ display_name: '', email: '', password: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handle = async () => {
    setError('');
    if (!form.display_name || !form.email || !form.password) return setError('Fill in all fields.');
    setLoading(true);
    try {
      await register(form.email, form.password, form.display_name);
      navigate('/');
    } catch (err) {
      const errs = err.response?.data?.errors;
      setError(errs ? errs[0].msg : err.response?.data?.error || 'Registration failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-wrap">
      <div className="auth-box">
        <span className="logo-big">BrightSwap</span>
        <p className="muted center" style={{ fontSize: 14 }}>Create your account</p>

        <div className="auth-form">
          {[
            { key: 'display_name', label: 'Display Name', type: 'text', placeholder: 'Your name' },
            { key: 'email', label: 'University Email', type: 'email', placeholder: 'you@brighton.ac.uk' },
            { key: 'password', label: 'Password', type: 'password', placeholder: 'Min. 8 chars, 1 uppercase, 1 number' },
          ].map(f => (
            <div className="field" key={f.key}>
              <label>{f.label}</label>
              <input type={f.type} placeholder={f.placeholder} value={form[f.key]}
                onChange={e => setForm(p => ({ ...p, [f.key]: e.target.value }))}
                onKeyDown={e => e.key === 'Enter' && handle()} />
            </div>
          ))}
          {error && <div className="error-msg mb-16">⚠ {error}</div>}
          <button className="btn btn-primary btn-full" onClick={handle} disabled={loading}>
            {loading ? 'Creating account…' : 'Create Account'}
          </button>
          <p className="muted center mt-16" style={{ fontSize: 13 }}>
            Already have an account? <Link to="/login">Sign in</Link>
          </p>
          <p className="muted center mt-8" style={{ fontSize: 11 }}>
            By registering you confirm you're a University of Brighton student and agree to our Terms of Service.
          </p>
        </div>
      </div>
    </div>
  );
}
