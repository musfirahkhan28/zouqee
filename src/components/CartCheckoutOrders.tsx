import { useState } from 'react';
import type { FormEvent } from 'react';
import type { CartItem, Order, PaymentMethod, User } from '../types';
import {
  DELIVERY_LOCATIONS,
  FREE_DELIVERY_THRESHOLD,
  STANDARD_DELIVERY_FEE,
  discountedPrice,
  formatPKR,
} from '../lib/api';
import { ProductMedia } from './ProductMedia';
import type { AppRoute } from './NavbarAndFooter';

interface CartViewProps {
  items: CartItem[];
  onUpdateQty: (itemId: number, quantity: number) => void;
  onRemoveItem: (itemId: number) => void;
  onNavigate: (route: AppRoute) => void;
}

export function CartView({ items, onUpdateQty, onRemoveItem, onNavigate }: CartViewProps) {
  const [qtyEdits, setQtyEdits] = useState<Record<number, number>>({});

  const subtotal = items.reduce((sum, item) => {
    if (!item.product) return sum;
    return sum + discountedPrice(item.product.price, item.product.discountPercent) * item.quantity;
  }, 0);

  return (
    <section className="container">
      <div className="section-header">
        <h2>My Cart</h2>
        <button
          type="button"
          onClick={() => onNavigate('home')}
          className="section-header-link"
          style={{ background: 'none', border: 'none', padding: 0 }}
        >
          Continue Shopping &rarr;
        </button>
      </div>

      {items.length > 0 ? (
        <div className="detail-grid" style={{ gridTemplateColumns: '1.4fr 0.8fr' }}>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Item</th>
                  <th>Size</th>
                  <th>Price</th>
                  <th>Qty</th>
                  <th>Subtotal</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {items.map((item) => {
                  const p = item.product;
                  if (!p) return null;
                  const unitP = discountedPrice(p.price, p.discountPercent);
                  const currentQty = qtyEdits[item.id] ?? item.quantity;
                  return (
                    <tr key={item.id}>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                          <div
                            style={{
                              width: '52px',
                              height: '64px',
                              borderRadius: '4px',
                              overflow: 'hidden',
                              flexShrink: 0,
                              border: '1px solid var(--border)',
                            }}
                          >
                            <ProductMedia imageUrl={p.imageUrl} name={p.name} />
                          </div>
                          <strong>{p.name}</strong>
                        </div>
                      </td>
                      <td>{item.size}</td>
                      <td>{formatPKR(unitP)}</td>
                      <td>
                        <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
                          <input
                            type="number"
                            value={currentQty}
                            min={1}
                            max={10}
                            onChange={(e) =>
                              setQtyEdits((prev) => ({
                                ...prev,
                                [item.id]: Math.max(
                                  1,
                                  Math.min(10, Number(e.target.value) || 1)
                                ),
                              }))
                            }
                            style={{
                              width: '60px',
                              padding: '5px',
                              border: '1px solid var(--border)',
                              borderRadius: '4px',
                            }}
                          />
                          <button
                            type="button"
                            onClick={() => onUpdateQty(item.id, currentQty)}
                            className="btn btn-outline"
                            style={{ padding: '5px 10px', fontSize: '0.75rem' }}
                          >
                            Update
                          </button>
                        </div>
                      </td>
                      <td>
                        <strong>{formatPKR(unitP * item.quantity)}</strong>
                      </td>
                      <td>
                        <button
                          type="button"
                          onClick={() => onRemoveItem(item.id)}
                          style={{
                            background: 'none',
                            border: 'none',
                            color: 'var(--text-grey)',
                            cursor: 'pointer',
                            textDecoration: 'underline',
                          }}
                        >
                          Remove
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div
            style={{
              border: '1px solid var(--border)',
              padding: '24px',
              borderRadius: 'var(--radius)',
              background: 'var(--bg-light)',
            }}
          >
            <h3 style={{ marginBottom: '16px', fontWeight: 700 }}>Cart Summary</h3>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '12px' }}>
              <span>Subtotal</span>
              <strong>{formatPKR(subtotal)}</strong>
            </div>
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                marginBottom: '18px',
                fontSize: '0.88rem',
                color: 'var(--text-grey)',
              }}
            >
              <span>Delivery</span>
              <span>
                {subtotal >= FREE_DELIVERY_THRESHOLD ? 'FREE' : formatPKR(STANDARD_DELIVERY_FEE)}
              </span>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('checkout')}
              className="btn btn-primary"
              style={{ width: '100%', textAlign: 'center' }}
            >
              Proceed to Checkout
            </button>
          </div>
        </div>
      ) : (
        <div
          style={{
            textAlign: 'center',
            padding: '64px 20px',
            border: '1px solid var(--border)',
            borderRadius: 'var(--radius)',
          }}
        >
          <h3 style={{ marginBottom: '10px', fontWeight: 700 }}>Your cart is empty</h3>
          <p style={{ color: 'var(--text-grey)', marginBottom: '20px' }}>
            Explore our Women&apos;s and Men&apos;s collections to add items.
          </p>
          <button
            type="button"
            onClick={() => onNavigate('home')}
            className="btn btn-primary"
          >
            Shop Now
          </button>
        </div>
      )}
    </section>
  );
}

interface CheckoutViewProps {
  items: CartItem[];
  user: User | null;
  deliveryLocation: string;
  onChangeLocation: (location: string) => void;
  onPlaceOrder: (payload: {
    deliveryLocation: string;
    shippingAddress: string;
    phone: string;
    paymentMethod: PaymentMethod;
  }) => Promise<void>;
  onNavigate: (route: AppRoute) => void;
}

export function CheckoutView({
  items,
  user,
  deliveryLocation,
  onChangeLocation,
  onPlaceOrder,
  onNavigate,
}: CheckoutViewProps) {
  const [address, setAddress] = useState('');
  const [phone, setPhone] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('Cash on Delivery');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const subtotal = items.reduce((sum, item) => {
    if (!item.product) return sum;
    return sum + discountedPrice(item.product.price, item.product.discountPercent) * item.quantity;
  }, 0);
  const deliveryFee = subtotal >= FREE_DELIVERY_THRESHOLD ? 0 : STANDARD_DELIVERY_FEE;
  const totalAmount = subtotal + deliveryFee;

  if (!user || user.role !== 'customer') {
    return (
      <section className="container">
        <div className="auth-card" style={{ textAlign: 'center' }}>
          <h1>Customer Sign In Required</h1>
          <p className="sub">Please sign in as a Customer to complete your checkout.</p>
          <div className="btn-group" style={{ justifyContent: 'center' }}>
            <button
              type="button"
              onClick={() => onNavigate('login')}
              className="btn btn-primary"
            >
              Login
            </button>
            <button
              type="button"
              onClick={() => onNavigate('register')}
              className="btn btn-outline"
            >
              Register
            </button>
          </div>
        </div>
      </section>
    );
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await onPlaceOrder({
        deliveryLocation,
        shippingAddress: address,
        phone,
        paymentMethod,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to place order.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="container">
      <div className="section-header">
        <div>
          <div className="product-sub">Secure Checkout</div>
          <h2>Delivery &amp; Payment</h2>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('cart')}
          className="section-header-link"
          style={{ background: 'none', border: 'none', padding: 0 }}
        >
          &larr; Back to Cart
        </button>
      </div>

      {error && <div className="flash error">{error}</div>}

      <form
        onSubmit={handleSubmit}
        className="detail-grid"
        style={{ gridTemplateColumns: '1.35fr 0.85fr' }}
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
          <div
            style={{
              border: '1px solid var(--border)',
              borderRadius: 'var(--radius)',
              padding: '24px',
              background: '#fff',
            }}
          >
            <h3 style={{ marginBottom: '16px', fontWeight: 700 }}>
              1. Delivery Location &amp; Address
            </h3>
            <div className="form-group">
              <label>Select City / Area</label>
              <select
                value={deliveryLocation}
                onChange={(e) => onChangeLocation(e.target.value)}
                required
              >
                {DELIVERY_LOCATIONS.map((loc) => (
                  <option key={loc} value={loc}>
                    {loc}
                  </option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label>Full Street Address</label>
              <textarea
                rows={3}
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="House / Flat No., Street, Landmark"
                required
              />
            </div>
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label>Phone Number</label>
              <input
                type="text"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="03XX-XXXXXXX"
                required
              />
            </div>
          </div>

          <div
            style={{
              border: '1px solid var(--border)',
              borderRadius: 'var(--radius)',
              padding: '24px',
              background: '#fff',
            }}
          >
            <h3 style={{ marginBottom: '16px', fontWeight: 700 }}>2. Select Payment Method</h3>
            <div style={{ display: 'grid', gap: '12px' }}>
              {[
                {
                  val: 'Cash on Delivery' as PaymentMethod,
                  title: 'Cash on Delivery (COD)',
                  sub: 'Pay in cash when your Zouqee parcel arrives.',
                },
                {
                  val: 'Credit / Debit Card' as PaymentMethod,
                  title: 'Credit / Debit Card (Visa / Mastercard)',
                  sub: 'Instant secure card payment.',
                },
                {
                  val: 'JazzCash / EasyPaisa' as PaymentMethod,
                  title: 'JazzCash / EasyPaisa Mobile Wallet',
                  sub: 'Pay directly from your mobile wallet.',
                },
              ].map((m) => (
                <label
                  key={m.val}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '12px',
                    padding: '14px',
                    border: '1px solid var(--border)',
                    borderRadius: 'var(--radius)',
                    cursor: 'pointer',
                  }}
                >
                  <input
                    type="radio"
                    name="payment_method"
                    checked={paymentMethod === m.val}
                    onChange={() => setPaymentMethod(m.val)}
                  />
                  <div>
                    <strong>{m.title}</strong>
                    <div style={{ fontSize: '0.82rem', color: 'var(--text-grey)' }}>{m.sub}</div>
                  </div>
                </label>
              ))}
            </div>
          </div>
        </div>

        <div
          style={{
            border: '1px solid var(--border)',
            borderRadius: 'var(--radius)',
            padding: '24px',
            background: 'var(--bg-light)',
          }}
        >
          <h3 style={{ marginBottom: '16px', fontWeight: 700 }}>Order Summary</h3>
          <div style={{ marginBottom: '16px' }}>
            {items.map((item) => {
              const p = item.product;
              if (!p) return null;
              const unitP = discountedPrice(p.price, p.discountPercent);
              return (
                <div
                  key={item.id}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    fontSize: '0.88rem',
                    padding: '8px 0',
                    borderBottom: '1px solid var(--border)',
                  }}
                >
                  <span>
                    {p.name} ({item.size}) &times; {item.quantity}
                  </span>
                  <strong>{formatPKR(unitP * item.quantity)}</strong>
                </div>
              );
            })}
          </div>

          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              fontSize: '0.92rem',
              marginBottom: '8px',
            }}
          >
            <span>Subtotal</span>
            <span>{formatPKR(subtotal)}</span>
          </div>
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              fontSize: '0.92rem',
              marginBottom: '14px',
            }}
          >
            <span>Delivery Fee</span>
            <span>{deliveryFee === 0 ? 'FREE' : formatPKR(deliveryFee)}</span>
          </div>
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              fontSize: '1.15rem',
              fontWeight: 700,
              paddingTop: '12px',
              borderTop: '1px solid var(--border)',
              marginBottom: '18px',
            }}
          >
            <span>Total Payable</span>
            <span>{formatPKR(totalAmount)}</span>
          </div>

          <p style={{ fontSize: '0.8rem', color: 'var(--text-grey)', marginBottom: '16px' }}>
            Confirmation will be sent to: <strong>{user.email}</strong>
          </p>

          <button
            type="submit"
            disabled={submitting || items.length === 0}
            className="btn btn-primary"
            style={{ width: '100%' }}
          >
            {submitting ? 'Placing Order...' : 'Confirm & Place Order'}
          </button>
        </div>
      </form>
    </section>
  );
}

interface MyOrdersViewProps {
  orders: Order[];
  onNavigate: (route: AppRoute) => void;
}

export function MyOrdersView({ orders, onNavigate }: MyOrdersViewProps) {
  return (
    <section className="container">
      <div className="section-header">
        <h2>My Orders</h2>
        <button
          type="button"
          onClick={() => onNavigate('home')}
          className="section-header-link"
          style={{ background: 'none', border: 'none', padding: 0 }}
        >
          Shop More &rarr;
        </button>
      </div>

      {orders.length > 0 ? (
        orders.map((o) => (
          <div
            key={o.id}
            style={{
              border: '1px solid var(--border)',
              borderRadius: 'var(--radius)',
              marginBottom: '24px',
              overflow: 'hidden',
            }}
          >
            <div
              style={{
                background: 'var(--bg-light)',
                padding: '14px 20px',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: '10px',
                borderBottom: '1px solid var(--border)',
              }}
            >
              <div>
                <strong>Order #{o.id}</strong> &bull;{' '}
                <span style={{ color: 'var(--text-grey)', fontSize: '0.88rem' }}>
                  {o.createdAt}
                </span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                <strong>{formatPKR(o.totalAmount)}</strong>
                <span className="badge dark">{o.status}</span>
              </div>
            </div>
            <div style={{ padding: '16px 20px' }}>
              <p style={{ fontSize: '0.88rem', color: 'var(--text-grey)', marginBottom: '12px' }}>
                <strong>Deliver to:</strong> {o.shippingAddress} ({o.phone})
              </p>
              <ul style={{ listStyle: 'none', padding: 0, margin: 0 }}>
                {o.items.map((item) => (
                  <li
                    key={item.id}
                    style={{
                      padding: '6px 0',
                      borderTop: '1px solid #f0f0f0',
                      display: 'flex',
                      justifyContent: 'space-between',
                      fontSize: '0.92rem',
                    }}
                  >
                    <span>
                      {item.productName} (Size: {item.size}) &times; {item.quantity}
                    </span>
                    <span>{formatPKR(item.price * item.quantity)}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        ))
      ) : (
        <div
          style={{
            textAlign: 'center',
            padding: '64px 20px',
            border: '1px solid var(--border)',
            borderRadius: 'var(--radius)',
          }}
        >
          <h3 style={{ marginBottom: '10px', fontWeight: 700 }}>No orders yet</h3>
          <p style={{ color: 'var(--text-grey)', marginBottom: '20px' }}>
            Once you place an order, you can track its status here.
          </p>
          <button
            type="button"
            onClick={() => onNavigate('home')}
            className="btn btn-primary"
          >
            Explore Collection
          </button>
        </div>
      )}
    </section>
  );
}
