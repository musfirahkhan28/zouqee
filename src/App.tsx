import { useCallback, useEffect, useState } from 'react';
import type { CartItem, Order, PaymentMethod, Product, User } from './types';
import {
  apiRequest,
  getGuestCart,
  getStoredLocation,
  getStoredToken,
  hydrateGuestCart,
  setGuestCart,
  setStoredLocation,
  setStoredToken,
} from './lib/api';
import { SiteFooter, SiteHeader } from './components/NavbarAndFooter';
import type { AppRoute } from './components/NavbarAndFooter';
import {
  AboutView,
  CatalogView,
  HomeView,
  ProductDetailView,
} from './components/StorefrontViews';
import { CartView, CheckoutView, MyOrdersView } from './components/CartCheckoutOrders';
import { AuthPortalView } from './components/AuthViews';
import { AdminDashboardView } from './components/AdminDashboard';
import {
  InventoryDashboardView,
  InventoryReportView,
} from './components/InventoryDashboard';
import { SuperAdminDashboardView } from './components/SuperAdminDashboard';

export default function App() {
  const [route, setRoute] = useState<AppRoute>('home');
  const [products, setProducts] = useState<Product[]>([]);
  const [selectedProductId, setSelectedProductId] = useState<number | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [deliveryLocation, setDeliveryLocation] = useState<string>(() => getStoredLocation());
  const [flash, setFlash] = useState<string>('');
  const [addedPopupProduct, setAddedPopupProduct] = useState<string | null>(null);
  const [bootstrapped, setBootstrapped] = useState(false);

  const showFlash = useCallback((message: string) => {
    setFlash(message);
  }, []);

  useEffect(() => {
    if (!flash) return;
    const t = setTimeout(() => setFlash(''), 4500);
    return () => clearTimeout(t);
  }, [flash]);

  const loadProducts = useCallback(async () => {
    const res = await apiRequest<{ products: Product[] }>('/api/products');
    setProducts(res.products);
    return res.products;
  }, []);

  const refreshCart = useCallback(
    async (activeUser: User | null, currentProducts: Product[]) => {
      if (activeUser && activeUser.role === 'customer') {
        const res = await apiRequest<{ items: CartItem[] }>('/api/cart');
        setCartItems(res.items);
      } else if (!activeUser) {
        setCartItems(hydrateGuestCart(currentProducts));
      } else {
        setCartItems([]);
      }
    },
    []
  );

  const refreshOrders = useCallback(async (activeUser: User | null) => {
    if (activeUser && activeUser.role === 'customer') {
      const res = await apiRequest<{ orders: Order[] }>('/api/orders/mine');
      setOrders(res.orders);
    } else {
      setOrders([]);
    }
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const loadedProducts = await loadProducts();
        let activeUser: User | null = null;
        if (getStoredToken()) {
          const authRes = await apiRequest<{ user: User | null }>('/api/auth/me');
          activeUser = authRes.user;
          if (!activeUser) setStoredToken(null);
        }
        if (!active) return;
        setUser(activeUser);
        await refreshCart(activeUser, loadedProducts);
        await refreshOrders(activeUser);
      } catch {
        // Ignore startup error
      } finally {
        if (active) setBootstrapped(true);
      }
    })();
    return () => {
      active = false;
    };
  }, [loadProducts, refreshCart, refreshOrders]);

  const navigate = (nextRoute: AppRoute) => {
    setRoute(nextRoute);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSelectProduct = (product: Product) => {
    setSelectedProductId(product.id);
    navigate('product');
  };

  const handleChangeLocation = (loc: string) => {
    setDeliveryLocation(loc);
    setStoredLocation(loc);
  };

  const routeAfterAuth = (signedUser: User): AppRoute => {
    if (signedUser.role === 'admin') return 'admin-dashboard';
    if (signedUser.role === 'manager' || signedUser.role === 'storekeeper') {
      return 'inventory-dashboard';
    }
    if (signedUser.role === 'superadmin') return 'superadmin-dashboard';
    const guestRows = getGuestCart();
    return guestRows.length > 0 ? 'cart' : 'home';
  };

  const syncGuestCartOnLogin = async (signedUser: User) => {
    if (signedUser.role !== 'customer') return;
    const guestRows = getGuestCart();
    if (guestRows.length > 0) {
      await apiRequest('/api/cart/merge', {
        method: 'POST',
        body: JSON.stringify({ items: guestRows }),
      });
      setGuestCart([]);
    }
  };

  const handleLogin = async (email: string, password: string) => {
    const res = await apiRequest<{ token: string; user: User }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    setStoredToken(res.token);
    setUser(res.user);
    await syncGuestCartOnLogin(res.user);
    await refreshCart(res.user, products);
    await refreshOrders(res.user);
    showFlash(`Welcome back, ${res.user.name}.`);
    navigate(routeAfterAuth(res.user));
  };

  const handleRegister = async (name: string, email: string, password: string) => {
    const res = await apiRequest<{ token: string; user: User }>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify({ name, email, password }),
    });
    setStoredToken(res.token);
    setUser(res.user);
    await syncGuestCartOnLogin(res.user);
    await refreshCart(res.user, products);
    await refreshOrders(res.user);
    showFlash(`Account created. Welcome to Zouqee, ${res.user.name}.`);
    navigate(routeAfterAuth(res.user));
  };

  const handleGoogleLogin = async (name: string, gmail: string) => {
    const res = await apiRequest<{ token: string; user: User }>('/api/auth/google', {
      method: 'POST',
      body: JSON.stringify({ name, gmail }),
    });
    setStoredToken(res.token);
    setUser(res.user);
    await syncGuestCartOnLogin(res.user);
    await refreshCart(res.user, products);
    await refreshOrders(res.user);
    showFlash(`Signed in as ${res.user.name}.`);
    navigate(routeAfterAuth(res.user));
  };

  const handleLogout = () => {
    setStoredToken(null);
    setUser(null);
    setOrders([]);
    setCartItems(hydrateGuestCart(products));
    showFlash('You have signed out.');
    navigate('home');
  };

  const handleAddToCart = async (
    product: Product,
    size: string,
    quantity: number,
    buyNow: boolean
  ) => {
    if (user && user.role === 'customer') {
      await apiRequest('/api/cart', {
        method: 'POST',
        body: JSON.stringify({ productId: product.id, size, quantity }),
      });
      await refreshCart(user, products);
    } else {
      const guest = getGuestCart();
      const existing = guest.find((r) => r.productId === product.id && r.size === size);
      if (existing) {
        existing.quantity = Math.min(10, existing.quantity + quantity);
      } else {
        guest.push({ productId: product.id, size, quantity });
      }
      setGuestCart(guest);
      setCartItems(hydrateGuestCart(products));
    }

    if (buyNow) {
      navigate('checkout');
    } else {
      setAddedPopupProduct(product.name);
    }
  };

  const handleUpdateCartQty = async (itemId: number, quantity: number) => {
    if (user && user.role === 'customer') {
      await apiRequest(`/api/cart/${itemId}`, {
        method: 'PATCH',
        body: JSON.stringify({ quantity }),
      });
      await refreshCart(user, products);
    } else {
      const target = cartItems.find((c) => c.id === itemId);
      if (!target) return;
      const guest = getGuestCart().map((r) =>
        r.productId === target.productId && r.size === target.size ? { ...r, quantity } : r
      );
      setGuestCart(guest);
      setCartItems(hydrateGuestCart(products));
    }
  };

  const handleRemoveCartItem = async (itemId: number) => {
    if (user && user.role === 'customer') {
      await apiRequest(`/api/cart/${itemId}`, { method: 'DELETE' });
      await refreshCart(user, products);
    } else {
      const target = cartItems.find((c) => c.id === itemId);
      if (!target) return;
      const guest = getGuestCart().filter(
        (r) => !(r.productId === target.productId && r.size === target.size)
      );
      setGuestCart(guest);
      setCartItems(hydrateGuestCart(products));
    }
  };

  const handlePlaceOrder = async (payload: {
    deliveryLocation: string;
    shippingAddress: string;
    phone: string;
    paymentMethod: PaymentMethod;
  }) => {
    const res = await apiRequest<{ order: Order }>('/api/orders', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    await refreshCart(user, products);
    await refreshOrders(user);
    showFlash(`Order #${res.order.id} placed successfully.`);
    navigate('my-orders');
  };

  const cartCount = cartItems.reduce((sum, i) => sum + i.quantity, 0);
  const selectedProduct = products.find((p) => p.id === selectedProductId) || products[0] || null;

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <SiteHeader
        route={route}
        onNavigate={navigate}
        user={user}
        cartCount={cartCount}
        deliveryLocation={deliveryLocation}
        onLogout={handleLogout}
      />

      {flash && (
        <div className="flash-wrap no-print">
          <div className="flash">{flash}</div>
        </div>
      )}

      {addedPopupProduct && (
        <div
          id="cartPopupModal"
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
              border: '1px solid #dcdcdc',
              borderRadius: '6px',
              maxWidth: '400px',
              width: '100%',
              padding: '28px',
              textAlign: 'center',
              boxShadow: '0 20px 40px rgba(0,0,0,0.2)',
            }}
          >
            <div
              style={{
                width: '48px',
                height: '48px',
                borderRadius: '50%',
                background: '#111',
                color: '#fff',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                margin: '0 auto 14px',
                fontSize: '1.3rem',
              }}
            >
              &#10003;
            </div>
            <h3 style={{ marginBottom: '8px', fontWeight: 700 }}>Added to Cart</h3>
            <p style={{ color: '#5c5c5c', fontSize: '0.92rem', marginBottom: '22px' }}>
              <strong>{addedPopupProduct}</strong> has been added to your shopping cart.
            </p>
            <div style={{ display: 'flex', gap: '10px', justifyContent: 'center' }}>
              <button
                type="button"
                onClick={() => setAddedPopupProduct(null)}
                className="btn btn-outline"
                style={{ padding: '10px 16px', fontSize: '0.8rem' }}
              >
                Continue Shopping
              </button>
              <button
                type="button"
                onClick={() => {
                  setAddedPopupProduct(null);
                  navigate('cart');
                }}
                className="btn btn-primary"
                style={{ padding: '10px 16px', fontSize: '0.8rem' }}
              >
                View Cart
              </button>
            </div>
          </div>
        </div>
      )}

      <main style={{ flex: 1 }}>
        {!bootstrapped ? (
          <div className="container" style={{ textAlign: 'center', color: 'var(--text-grey)' }}>
            Loading Zouqee...
          </div>
        ) : route === 'home' ? (
          <HomeView
            products={products}
            onNavigate={navigate}
            onSelectProduct={handleSelectProduct}
          />
        ) : route === 'women' ? (
          <CatalogView
            category="women"
            products={products}
            onSelectProduct={handleSelectProduct}
          />
        ) : route === 'men' ? (
          <CatalogView
            category="men"
            products={products}
            onSelectProduct={handleSelectProduct}
          />
        ) : route === 'about' ? (
          <AboutView products={products} onNavigate={navigate} />
        ) : route === 'product' && selectedProduct ? (
          <ProductDetailView
            key={selectedProduct.id}
            product={selectedProduct}
            user={user}
            deliveryLocation={deliveryLocation}
            onChangeLocation={handleChangeLocation}
            onAddToCart={handleAddToCart}
            onBack={() => navigate(selectedProduct.category)}
          />
        ) : route === 'cart' ? (
          <CartView
            items={cartItems}
            onUpdateQty={handleUpdateCartQty}
            onRemoveItem={handleRemoveCartItem}
            onNavigate={navigate}
          />
        ) : route === 'checkout' ? (
          <CheckoutView
            items={cartItems}
            user={user}
            deliveryLocation={deliveryLocation}
            onChangeLocation={handleChangeLocation}
            onPlaceOrder={handlePlaceOrder}
            onNavigate={navigate}
          />
        ) : route === 'my-orders' ? (
          user && user.role === 'customer' ? (
            <MyOrdersView orders={orders} onNavigate={navigate} />
          ) : (
            <AuthPortalView
              mode="login"
              onLogin={handleLogin}
              onRegister={handleRegister}
              onGoogleLogin={handleGoogleLogin}
              onNavigate={navigate}
            />
          )
        ) : route === 'admin-dashboard' ? (
          user && (user.role === 'admin' || user.role === 'superadmin') ? (
            <AdminDashboardView
              products={products}
              onProductsChanged={async () => {
                await loadProducts();
              }}
              onFlash={showFlash}
            />
          ) : (
            <AuthPortalView
              mode="login"
              onLogin={handleLogin}
              onRegister={handleRegister}
              onGoogleLogin={handleGoogleLogin}
              onNavigate={navigate}
            />
          )
        ) : route === 'inventory-dashboard' ? (
          user &&
          ['admin', 'manager', 'storekeeper', 'superadmin'].includes(user.role) ? (
            <InventoryDashboardView
              user={user}
              onNavigate={navigate}
              onFlash={showFlash}
            />
          ) : (
            <AuthPortalView
              mode="login"
              onLogin={handleLogin}
              onRegister={handleRegister}
              onGoogleLogin={handleGoogleLogin}
              onNavigate={navigate}
            />
          )
        ) : route === 'inventory-report' ? (
          user &&
          ['admin', 'manager', 'storekeeper', 'superadmin'].includes(user.role) ? (
            <InventoryReportView onNavigate={navigate} />
          ) : (
            <AuthPortalView
              mode="login"
              onLogin={handleLogin}
              onRegister={handleRegister}
              onGoogleLogin={handleGoogleLogin}
              onNavigate={navigate}
            />
          )
        ) : route === 'superadmin-dashboard' ? (
          user && user.role === 'superadmin' ? (
            <SuperAdminDashboardView onFlash={showFlash} />
          ) : (
            <AuthPortalView
              mode="login"
              onLogin={handleLogin}
              onRegister={handleRegister}
              onGoogleLogin={handleGoogleLogin}
              onNavigate={navigate}
            />
          )
        ) : route === 'login' || route === 'register' ? (
          <AuthPortalView
            mode={route}
            onLogin={handleLogin}
            onRegister={handleRegister}
            onGoogleLogin={handleGoogleLogin}
            onNavigate={navigate}
          />
        ) : (
          <HomeView
            products={products}
            onNavigate={navigate}
            onSelectProduct={handleSelectProduct}
          />
        )}
      </main>

      <SiteFooter onNavigate={navigate} />
    </div>
  );
}
