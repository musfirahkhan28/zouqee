import { useState } from 'react';
import type { FormEvent } from 'react';
import type { AppRoute } from './NavbarAndFooter';

interface AuthPortalProps {
  mode: 'login' | 'register';
  onLogin: (email: string, password: string) => Promise<void>;
  onRegister: (name: string, email: string, password: string) => Promise<void>;
  onGoogleLogin: (name: string, gmail: string) => Promise<void>;
  onNavigate: (route: AppRoute) => void;
}

const PORTAL_DEMO_ACCOUNTS = [
  { label: 'Customer', email: 'customer@gmail.com', pass: 'customer123' },
  { label: 'Admin', email: 'admin@zouqee.com', pass: 'admin123' },
  { label: 'Manager', email: 'manager@zouqee.com', pass: 'manager123' },
  { label: 'Storekeeper', email: 'storekeeper@zouqee.com', pass: 'storekeeper123' },
  { label: 'Super Admin', email: 'superadmin@zouqee.com', pass: 'superadmin123' },
];

export function AuthPortalView({
  mode,
  onLogin,
  onRegister,
  onGoogleLogin,
  onNavigate,
}: AuthPortalProps) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const [showGoogleModal, setShowGoogleModal] = useState(false);
  const [gName, setGName] = useState('');
  const [gEmail, setGEmail] = useState('');

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      if (mode === 'register') {
        await onRegister(name, email, password);
      } else {
        await onLogin(email, password);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await onGoogleLogin(gName, gEmail);
      setShowGoogleModal(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Google sign-in failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <div className="auth-card">
        <h1>{mode === 'register' ? 'Create Customer Account' : 'Sign In to Zouqee'}</h1>
        <p className="sub">
          {mode === 'register'
            ? 'Join Zouqee for seamless shopping and order tracking.'
            : 'One unified login for Customers, Admins, Managers, Storekeepers, and Super Admin. Sign in to go straight to your portal.'}
        </p>

        {error && <div className="flash error">{error}</div>}

        <form onSubmit={handleSubmit}>
          {mode === 'register' && (
            <div className="form-group">
              <label>Full Name</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Ayesha Khan"
                required
              />
            </div>
          )}

          <div className="form-group">
            <label>Email Address</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@zouqee.com or customer@gmail.com"
              required
            />
          </div>

          <div className="form-group">
            <label>Password</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              required
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="btn btn-primary"
            style={{ width: '100%' }}
          >
            {loading ? 'Signing In...' : mode === 'register' ? 'Register' : 'Sign In'}
          </button>
        </form>

        {mode === 'login' && (
          <>
            <div
              style={{
                marginTop: '18px',
                paddingTop: '14px',
                borderTop: '1px solid var(--border)',
              }}
            >
              <div
                style={{
                  fontSize: '0.75rem',
                  textTransform: 'uppercase',
                  letterSpacing: '0.06em',
                  color: 'var(--text-grey)',
                  marginBottom: '8px',
                  fontWeight: 600,
                }}
              >
                Quick Fill Portal Account
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                {PORTAL_DEMO_ACCOUNTS.map((acct) => (
                  <button
                    key={acct.label}
                    type="button"
                    onClick={() => {
                      setEmail(acct.email);
                      setPassword(acct.pass);
                      setError('');
                    }}
                    className="nav-pill"
                    style={{
                      padding: '5px 10px',
                      fontSize: '0.75rem',
                      backgroundColor: email === acct.email ? '#111111' : 'transparent',
                      color: email === acct.email ? '#ffffff' : '#0f0f0f',
                    }}
                  >
                    {acct.label}
                  </button>
                ))}
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', margin: '20px 0' }}>
              <hr style={{ flex: 1, border: 'none', borderTop: '1px solid var(--border)' }} />
              <span
                style={{ fontSize: '0.78rem', color: 'var(--text-muted)', textTransform: 'uppercase' }}
              >
                or
              </span>
              <hr style={{ flex: 1, border: 'none', borderTop: '1px solid var(--border)' }} />
            </div>

            <button
              type="button"
              onClick={() => setShowGoogleModal(true)}
              className="btn btn-outline"
              style={{
                width: '100%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '10px',
              }}
            >
              <span style={{ fontWeight: 700, fontSize: '1rem' }}>G</span> Continue with Google
            </button>

            <p
              style={{
                marginTop: '18px',
                fontSize: '0.88rem',
                color: 'var(--text-grey)',
                textAlign: 'center',
              }}
            >
              New to Zouqee?{' '}
              <button
                type="button"
                onClick={() => onNavigate('register')}
                style={{
                  background: 'none',
                  border: 'none',
                  textDecoration: 'underline',
                  color: 'var(--text-black)',
                  cursor: 'pointer',
                  padding: 0,
                }}
              >
                Create an account
              </button>
            </p>
          </>
        )}

        {mode === 'register' && (
          <p
            style={{
              marginTop: '18px',
              fontSize: '0.88rem',
              color: 'var(--text-grey)',
              textAlign: 'center',
            }}
          >
            Already have an account?{' '}
            <button
              type="button"
              onClick={() => onNavigate('login')}
              style={{
                background: 'none',
                border: 'none',
                textDecoration: 'underline',
                color: 'var(--text-black)',
                cursor: 'pointer',
                padding: 0,
              }}
            >
              Sign In
            </button>
          </p>
        )}
      </div>

      {showGoogleModal && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0,0,0,0.55)',
            zIndex: 999,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '16px',
          }}
        >
          <div
            style={{
              background: '#fff',
              border: '1px solid var(--border)',
              borderRadius: '6px',
              maxWidth: '400px',
              width: '100%',
              padding: '28px',
            }}
          >
            <h3 style={{ marginBottom: '6px', fontWeight: 700 }}>Sign in with Google</h3>
            <p style={{ fontSize: '0.86rem', color: 'var(--text-grey)', marginBottom: '18px' }}>
              Enter your Gmail address to continue. Order confirmations will be sent to this Gmail.
            </p>
            <form onSubmit={handleGoogleSubmit}>
              <div className="form-group">
                <label>Your Name</label>
                <input
                  type="text"
                  value={gName}
                  onChange={(e) => setGName(e.target.value)}
                  placeholder="Ayesha Khan"
                  required
                />
              </div>
              <div className="form-group">
                <label>Gmail Address</label>
                <input
                  type="email"
                  value={gEmail}
                  onChange={(e) => setGEmail(e.target.value)}
                  placeholder="yourname@gmail.com"
                  required
                />
              </div>
              <div style={{ display: 'flex', gap: '10px' }}>
                <button
                  type="button"
                  onClick={() => setShowGoogleModal(false)}
                  className="btn btn-outline"
                  style={{ flex: 1 }}
                >
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" style={{ flex: 1 }}>
                  Continue
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
