import type { User } from '../types';

export type AppRoute =
  | 'home'
  | 'women'
  | 'men'
  | 'about'
  | 'product'
  | 'cart'
  | 'checkout'
  | 'my-orders'
  | 'login'
  | 'register'
  | 'admin-dashboard'
  | 'inventory-dashboard'
  | 'inventory-report'
  | 'superadmin-dashboard';

interface HeaderProps {
  route: AppRoute;
  onNavigate: (route: AppRoute) => void;
  user: User | null;
  cartCount: number;
  deliveryLocation: string;
  onLogout: () => void;
}

export function SiteHeader({
  route,
  onNavigate,
  user,
  cartCount,
  deliveryLocation,
  onLogout,
}: HeaderProps) {
  return (
    <>
      <div className="top-bar no-print">
        Delivering to: <strong>{deliveryLocation}</strong> &bull; Free Delivery on Orders Over PKR
        5,000
      </div>

      <header className="navbar no-print">
        <div className="nav-container">
          <button
            type="button"
            onClick={() => onNavigate('home')}
            className="brand-logo"
            aria-label="Zouqee Home"
            style={{
              background: 'none',
              border: 'none',
              padding: 0,
              cursor: 'pointer',
              display: 'block',
            }}
          >
            <img
              src="/assets/aistudio/image_7d6caf0c.png"
              alt="Zouqee"
              style={{ height: '56px', width: 'auto', display: 'block', objectFit: 'contain' }}
            />
          </button>

          <nav className="nav-links">
            <button
              type="button"
              onClick={() => onNavigate('home')}
              style={{
                background: 'none',
                border: 'none',
                padding: 0,
                cursor: 'pointer',
                font: 'inherit',
                textTransform: 'inherit',
                letterSpacing: 'inherit',
                color: route === 'home' ? '#0f0f0f' : undefined,
                textDecoration: route === 'home' ? 'underline' : 'none',
                textUnderlineOffset: '6px',
              }}
            >
              Home
            </button>
            <button
              type="button"
              onClick={() => onNavigate('women')}
              style={{
                background: 'none',
                border: 'none',
                padding: 0,
                cursor: 'pointer',
                font: 'inherit',
                textTransform: 'inherit',
                letterSpacing: 'inherit',
                color: route === 'women' ? '#0f0f0f' : undefined,
                textDecoration: route === 'women' ? 'underline' : 'none',
                textUnderlineOffset: '6px',
              }}
            >
              Women&apos;s Wear
            </button>
            <button
              type="button"
              onClick={() => onNavigate('men')}
              style={{
                background: 'none',
                border: 'none',
                padding: 0,
                cursor: 'pointer',
                font: 'inherit',
                textTransform: 'inherit',
                letterSpacing: 'inherit',
                color: route === 'men' ? '#0f0f0f' : undefined,
                textDecoration: route === 'men' ? 'underline' : 'none',
                textUnderlineOffset: '6px',
              }}
            >
              Men&apos;s Wear
            </button>
            <button
              type="button"
              onClick={() => onNavigate('about')}
              style={{
                background: 'none',
                border: 'none',
                padding: 0,
                cursor: 'pointer',
                font: 'inherit',
                textTransform: 'inherit',
                letterSpacing: 'inherit',
                color: route === 'about' ? '#0f0f0f' : undefined,
                textDecoration: route === 'about' ? 'underline' : 'none',
                textUnderlineOffset: '6px',
              }}
            >
              About
            </button>
          </nav>

          <div className="nav-actions">
            {user?.role === 'customer' ? (
              <>
                <button
                  type="button"
                  onClick={() => onNavigate('cart')}
                  className="nav-pill"
                >
                  My Cart ({cartCount})
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('my-orders')}
                  className="nav-pill"
                >
                  My Orders
                </button>
                <button type="button" onClick={onLogout} className="nav-pill solid">
                  Logout
                </button>
              </>
            ) : user?.role === 'admin' ? (
              <>
                <button
                  type="button"
                  onClick={() => onNavigate('admin-dashboard')}
                  className="nav-pill"
                >
                  Admin Orders
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('inventory-dashboard')}
                  className="nav-pill"
                >
                  Inventory
                </button>
                <button type="button" onClick={onLogout} className="nav-pill solid">
                  Logout
                </button>
              </>
            ) : user?.role === 'manager' || user?.role === 'storekeeper' ? (
              <>
                <button
                  type="button"
                  onClick={() => onNavigate('inventory-dashboard')}
                  className="nav-pill"
                >
                  Inventory
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('inventory-report')}
                  className="nav-pill"
                >
                  Report
                </button>
                <button type="button" onClick={onLogout} className="nav-pill solid">
                  Logout
                </button>
              </>
            ) : user?.role === 'superadmin' ? (
              <>
                <button
                  type="button"
                  onClick={() => onNavigate('superadmin-dashboard')}
                  className="nav-pill"
                >
                  Super Admin
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('inventory-dashboard')}
                  className="nav-pill"
                >
                  Inventory
                </button>
                <button type="button" onClick={onLogout} className="nav-pill solid">
                  Logout
                </button>
              </>
            ) : (
              <>
                {cartCount > 0 && (
                  <button
                    type="button"
                    onClick={() => onNavigate('cart')}
                    className="nav-pill"
                  >
                    My Cart ({cartCount})
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => onNavigate('login')}
                  className="nav-pill"
                >
                  Login
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('register')}
                  className="nav-pill solid"
                >
                  Register
                </button>
              </>
            )}
          </div>
        </div>
      </header>
    </>
  );
}

interface FooterProps {
  onNavigate: (route: AppRoute) => void;
}

export function SiteFooter({ onNavigate }: FooterProps) {
  return (
    <footer className="site-footer no-print">
      <div className="footer-inner">
        <div>
          <h4>Zouqee</h4>
          <p>
            Refined contemporary Pakistani apparel crafted in timeless silhouettes for men and
            women.
          </p>
          <p style={{ marginTop: '10px' }}>
            <strong>Instagram:</strong>{' '}
            <a
              href="https://instagram.com/zouqee_"
              target="_blank"
              rel="noreferrer"
              style={{ display: 'inline', color: '#ffffff', textDecoration: 'underline' }}
            >
              @zouqee_
            </a>
            <br />
            <strong>Facebook:</strong>{' '}
            <a
              href="https://facebook.com/zouqee"
              target="_blank"
              rel="noreferrer"
              style={{ display: 'inline', color: '#ffffff', textDecoration: 'underline' }}
            >
              zouqee
            </a>
          </p>
        </div>

        <div>
          <h4>In-Store Locations</h4>
          <p>
            <strong>Bahadurabad Store:</strong>
            <br />
            Shop # 1, Commercial Plot # 16, Central Commercial Area
          </p>
          <p>
            <strong>Malir Cantt Store:</strong>
            <br />
            1st Floor, Safa Mall, Malir Cantt
          </p>
          <p>
            <strong>Manufacturing Unit:</strong>
            <br />
            Zouqee Apparel Manufacturing (4H6H+3CC)
          </p>
        </div>

        <div>
          <h4>Contact Numbers</h4>
          <p>
            <strong>Bahadurabad Store:</strong>
            <br />
            +92 321 2985825
          </p>
          <p>
            <strong>Malir Cantt Store:</strong>
            <br />
            +92 346 3312095
          </p>
          <p>
            <strong>General Inquiries:</strong>
            <br />
            +92 300 3302231
          </p>
        </div>

        <div>
          <h4>Portals &amp; Care</h4>
          <button type="button" onClick={() => onNavigate('login')}>
            Portal Login (All Roles)
          </button>
          <button type="button" onClick={() => onNavigate('register')}>
            Create Customer Account
          </button>
          <button type="button" onClick={() => onNavigate('cart')}>
            My Cart
          </button>
          <button type="button" onClick={() => onNavigate('my-orders')}>
            My Orders
          </button>
        </div>
      </div>

      <div className="footer-bottom">
        <span>&copy; 2026 Zouqee Apparel. All rights reserved.</span>
        <span>Instagram: @zouqee_ &bull; Facebook: zouqee</span>
      </div>
    </footer>
  );
}
