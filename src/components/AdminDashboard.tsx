import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import type { Order, OrderStatus, Product, ProductCategory } from '../types';
import { apiRequest, formatPKR } from '../lib/api';

interface AdminDashboardProps {
  products: Product[];
  onProductsChanged: () => Promise<void>;
  onFlash: (message: string) => void;
}

const ORDER_STATUSES: OrderStatus[] = [
  'Pending',
  'Confirmed',
  'Shipped',
  'Delivered',
  'Cancelled',
];

export function AdminDashboardView({
  products,
  onProductsChanged,
  onFlash,
}: AdminDashboardProps) {
  const [orders, setOrders] = useState<Order[]>([]);
  const [statusFilter, setStatusFilter] = useState<string>('All');
  const [loading, setLoading] = useState(true);
  const [statusEdits, setStatusEdits] = useState<Record<number, OrderStatus>>({});

  const [newName, setNewName] = useState('');
  const [newCategory, setNewCategory] = useState<ProductCategory>('women');
  const [newPrice, setNewPrice] = useState('');
  const [newDiscount, setNewDiscount] = useState('0');
  const [newDesc, setNewDesc] = useState('');

  const [productEdits, setProductEdits] = useState<
    Record<number, { price: string; discountPercent: string }>
  >({});

  const loadOrders = async (filter: string) => {
    setLoading(true);
    try {
      const data = await apiRequest<{ orders: Order[] }>(
        `/api/admin/orders?status=${encodeURIComponent(filter)}`
      );
      setOrders(data.orders);
      const map: Record<number, OrderStatus> = {};
      for (const o of data.orders) map[o.id] = o.status;
      setStatusEdits(map);
    } catch (err) {
      onFlash(err instanceof Error ? err.message : 'Unable to load orders.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOrders(statusFilter);
  }, [statusFilter]);

  useEffect(() => {
    const edits: Record<number, { price: string; discountPercent: string }> = {};
    for (const p of products) {
      edits[p.id] = { price: String(p.price), discountPercent: String(p.discountPercent) };
    }
    setProductEdits(edits);
  }, [products]);

  const totalOrders = orders.length;
  const pendingOrders = orders.filter((o) => o.status === 'Pending').length;
  const totalRevenue = orders
    .filter((o) => o.status !== 'Cancelled')
    .reduce((sum, o) => sum + o.totalAmount, 0);

  const handleSaveOrderStatus = async (orderId: number) => {
    const status = statusEdits[orderId];
    if (!status) return;
    try {
      await apiRequest(`/api/admin/orders/${orderId}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      onFlash(`Order #${orderId} updated to ${status}.`);
      await loadOrders(statusFilter);
    } catch (err) {
      onFlash(err instanceof Error ? err.message : 'Failed to update order status.');
    }
  };

  const handleAddProduct = async (e: FormEvent) => {
    e.preventDefault();
    try {
      await apiRequest('/api/admin/products', {
        method: 'POST',
        body: JSON.stringify({
          name: newName,
          category: newCategory,
          price: Number(newPrice),
          discountPercent: Number(newDiscount) || 0,
          description: newDesc,
        }),
      });
      setNewName('');
      setNewPrice('');
      setNewDiscount('0');
      setNewDesc('');
      onFlash('Product added.');
      await onProductsChanged();
    } catch (err) {
      onFlash(err instanceof Error ? err.message : 'Failed to add product.');
    }
  };

  const handleSaveProduct = async (productId: number) => {
    const edit = productEdits[productId];
    if (!edit) return;
    try {
      await apiRequest(`/api/admin/products/${productId}`, {
        method: 'PATCH',
        body: JSON.stringify({
          price: Number(edit.price),
          discountPercent: Number(edit.discountPercent) || 0,
        }),
      });
      onFlash('Product updated.');
      await onProductsChanged();
    } catch (err) {
      onFlash(err instanceof Error ? err.message : 'Failed to update product.');
    }
  };

  const handleDeleteProduct = async (productId: number) => {
    try {
      await apiRequest(`/api/admin/products/${productId}`, { method: 'DELETE' });
      onFlash('Product deleted.');
      await onProductsChanged();
    } catch (err) {
      onFlash(err instanceof Error ? err.message : 'Failed to delete product.');
    }
  };

  return (
    <section className="container">
      <div className="section-header">
        <div>
          <div className="product-sub">Admin Order Management</div>
          <h2>Customer Orders</h2>
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          style={{
            padding: '8px 12px',
            border: '1px solid var(--border)',
            borderRadius: '4px',
            backgroundColor: '#fff',
          }}
        >
          {['All', ...ORDER_STATUSES].map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
      </div>

      <div className="stats-grid">
        <div className="stat-box">
          <div className="stat-label">Total Orders</div>
          <div className="stat-value">{totalOrders}</div>
        </div>
        <div className="stat-box">
          <div className="stat-label">Pending Orders</div>
          <div className="stat-value">{pendingOrders}</div>
        </div>
        <div className="stat-box">
          <div className="stat-label">Gross Revenue</div>
          <div className="stat-value">{formatPKR(totalRevenue)}</div>
        </div>
      </div>

      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Order ID</th>
              <th>Customer</th>
              <th>Items</th>
              <th>Address &amp; Phone</th>
              <th>Total</th>
              <th>Status</th>
              <th>Update Status</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={7} style={{ textAlign: 'center', padding: '32px' }}>
                  Loading...
                </td>
              </tr>
            ) : orders.length === 0 ? (
              <tr>
                <td
                  colSpan={7}
                  style={{ textAlign: 'center', padding: '32px', color: 'var(--text-grey)' }}
                >
                  No orders found for this filter.
                </td>
              </tr>
            ) : (
              orders.map((o) => (
                <tr key={o.id}>
                  <td>
                    <strong>#{o.id}</strong>
                    <br />
                    <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                      {o.createdAt}
                    </span>
                  </td>
                  <td>
                    {o.customerName}
                    <br />
                    <span style={{ fontSize: '0.8rem', color: 'var(--text-grey)' }}>
                      {o.customerEmail}
                    </span>
                  </td>
                  <td>
                    {o.items.map((item) => (
                      <div key={item.id} style={{ fontSize: '0.85rem' }}>
                        {item.productName} ({item.size}) &times; {item.quantity}
                      </div>
                    ))}
                  </td>
                  <td style={{ fontSize: '0.85rem' }}>
                    {o.shippingAddress}
                    <br />
                    {o.phone}
                  </td>
                  <td>
                    <strong>{formatPKR(o.totalAmount)}</strong>
                  </td>
                  <td>
                    <span className="badge dark">{o.status}</span>
                  </td>
                  <td>
                    <div style={{ display: 'flex', gap: '6px' }}>
                      <select
                        value={statusEdits[o.id] || o.status}
                        onChange={(e) =>
                          setStatusEdits((prev) => ({
                            ...prev,
                            [o.id]: e.target.value as OrderStatus,
                          }))
                        }
                        style={{
                          padding: '6px',
                          border: '1px solid var(--border)',
                          borderRadius: '4px',
                          fontSize: '0.82rem',
                          backgroundColor: '#fff',
                        }}
                      >
                        {ORDER_STATUSES.map((s) => (
                          <option key={s} value={s}>
                            {s}
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        onClick={() => handleSaveOrderStatus(o.id)}
                        className="btn btn-primary"
                        style={{ padding: '6px 10px', fontSize: '0.75rem' }}
                      >
                        Save
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <div className="section-header" style={{ marginTop: '48px' }}>
        <div>
          <div className="product-sub">Inventory Management</div>
          <h2>Products (Add / Update / Delete)</h2>
        </div>
      </div>

      <div
        style={{
          border: '1px solid var(--border)',
          padding: '20px',
          borderRadius: 'var(--radius)',
          background: 'var(--bg-light)',
          marginBottom: '24px',
        }}
      >
        <h4 style={{ marginBottom: '12px', fontWeight: 700 }}>Add New Product</h4>
        <form
          onSubmit={handleAddProduct}
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))',
            gap: '12px',
            alignItems: 'end',
          }}
        >
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label>Name</label>
            <input
              type="text"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="Product Name"
              required
            />
          </div>
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label>Category</label>
            <select
              value={newCategory}
              onChange={(e) => setNewCategory(e.target.value as ProductCategory)}
            >
              <option value="women">Women</option>
              <option value="men">Men</option>
            </select>
          </div>
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label>Price (PKR)</label>
            <input
              type="number"
              min={100}
              value={newPrice}
              onChange={(e) => setNewPrice(e.target.value)}
              required
            />
          </div>
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label>Discount %</label>
            <input
              type="number"
              min={0}
              max={90}
              value={newDiscount}
              onChange={(e) => setNewDiscount(e.target.value)}
            />
          </div>
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label>Description</label>
            <input
              type="text"
              value={newDesc}
              onChange={(e) => setNewDesc(e.target.value)}
              placeholder="Short description"
              required
            />
          </div>
          <button type="submit" className="btn btn-primary" style={{ padding: '10px 16px' }}>
            Add Product
          </button>
        </form>
      </div>

      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Product</th>
              <th>Category</th>
              <th>Price &amp; Discount</th>
              <th>Update</th>
              <th>Delete</th>
            </tr>
          </thead>
          <tbody>
            {products.map((p) => {
              const edit = productEdits[p.id] || {
                price: String(p.price),
                discountPercent: String(p.discountPercent),
              };
              return (
                <tr key={p.id}>
                  <td>
                    <strong>{p.name}</strong>
                  </td>
                  <td>{p.category.toUpperCase()}</td>
                  <td>
                    {formatPKR(p.price)} ({p.discountPercent}% OFF)
                  </td>
                  <td>
                    <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
                      <input
                        type="number"
                        value={edit.price}
                        onChange={(e) =>
                          setProductEdits((prev) => ({
                            ...prev,
                            [p.id]: { ...edit, price: e.target.value },
                          }))
                        }
                        style={{
                          width: '90px',
                          padding: '5px',
                          border: '1px solid var(--border)',
                          borderRadius: '4px',
                        }}
                      />
                      <input
                        type="number"
                        min={0}
                        max={90}
                        value={edit.discountPercent}
                        onChange={(e) =>
                          setProductEdits((prev) => ({
                            ...prev,
                            [p.id]: { ...edit, discountPercent: e.target.value },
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
                        onClick={() => handleSaveProduct(p.id)}
                        className="btn btn-outline"
                        style={{ padding: '5px 10px', fontSize: '0.75rem' }}
                      >
                        Save
                      </button>
                    </div>
                  </td>
                  <td>
                    <button
                      type="button"
                      onClick={() => handleDeleteProduct(p.id)}
                      style={{
                        background: 'none',
                        border: 'none',
                        color: 'var(--text-grey)',
                        cursor: 'pointer',
                        textDecoration: 'underline',
                      }}
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}
