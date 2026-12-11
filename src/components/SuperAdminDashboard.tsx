import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import type { Order, User, UserRole } from '../types';
import { apiRequest, formatPKR } from '../lib/api';

interface SuperAdminDashboardProps {
  onFlash: (message: string) => void;
}

export function SuperAdminDashboardView({ onFlash }: SuperAdminDashboardProps) {
  const [users, setUsers] = useState<User[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<UserRole>('admin');

  const loadOverview = async () => {
    try {
      const res = await apiRequest<{ users: User[]; orders: Order[] }>(
        '/api/superadmin/overview'
      );
      setUsers(res.users);
      setOrders(res.orders);
    } catch (err) {
      onFlash(err instanceof Error ? err.message : 'Unable to load executive overview.');
    }
  };

  useEffect(() => {
    loadOverview();
  }, []);

  const handleCreateUser = async (e: FormEvent) => {
    e.preventDefault();
    try {
      await apiRequest('/api/superadmin/users', {
        method: 'POST',
        body: JSON.stringify({ name, email, password, role }),
      });
      setName('');
      setEmail('');
      setPassword('');
      onFlash(`Created ${role} account.`);
      await loadOverview();
    } catch (err) {
      onFlash(err instanceof Error ? err.message : 'Failed to create account.');
    }
  };

  const handleRemoveUser = async (userId: number) => {
    try {
      await apiRequest(`/api/superadmin/users/${userId}`, { method: 'DELETE' });
      onFlash('User removed.');
      await loadOverview();
    } catch (err) {
      onFlash(err instanceof Error ? err.message : 'Failed to remove user.');
    }
  };

  const activeAdmins = users.filter((u) => u.role !== 'customer').length;
  const totalRevenue = orders
    .filter((o) => o.status !== 'Cancelled')
    .reduce((sum, o) => sum + o.totalAmount, 0);

  return (
    <section className="container">
      <div className="section-header">
        <div>
          <div className="product-sub">Executive Control</div>
          <h2>Super Admin Dashboard</h2>
        </div>
      </div>

      <div className="stats-grid">
        <div className="stat-box">
          <div className="stat-label">Total Users</div>
          <div className="stat-value">{users.length}</div>
        </div>
        <div className="stat-box">
          <div className="stat-label">Active Admins</div>
          <div className="stat-value">{activeAdmins}</div>
        </div>
        <div className="stat-box">
          <div className="stat-label">Total Orders</div>
          <div className="stat-value">{orders.length}</div>
        </div>
        <div className="stat-box">
          <div className="stat-label">Total Revenue</div>
          <div className="stat-value">{formatPKR(totalRevenue)}</div>
        </div>
      </div>

      <div
        className="detail-grid"
        style={{ gridTemplateColumns: '0.9fr 1.3fr', marginBottom: '40px' }}
      >
        <div
          style={{
            border: '1px solid var(--border)',
            padding: '24px',
            borderRadius: 'var(--radius)',
            background: 'var(--bg-light)',
          }}
        >
          <h3 style={{ marginBottom: '14px', fontWeight: 700 }}>Create New Admin</h3>
          <form onSubmit={handleCreateUser}>
            <div className="form-group">
              <label>Admin Name</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Store Manager"
                required
              />
            </div>
            <div className="form-group">
              <label>Admin Email</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="manager@zouqee.com"
                required
              />
            </div>
            <div className="form-group">
              <label>Role</label>
              <select
                value={role}
                onChange={(e) => setRole(e.target.value as UserRole)}
              >
                <option value="admin">Admin</option>
                <option value="manager">Manager</option>
                <option value="storekeeper">Storekeeper</option>
              </select>
            </div>
            <div className="form-group">
              <label>Password</label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Create password"
                required
              />
            </div>
            <button type="submit" className="btn btn-primary" style={{ width: '100%' }}>
              Create Admin Account
            </button>
          </form>
        </div>

        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Name</th>
                <th>Email</th>
                <th>Role</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.id}>
                  <td>
                    <strong>{u.name}</strong>
                  </td>
                  <td>{u.email}</td>
                  <td>
                    <span className={`badge ${u.role !== 'customer' ? 'dark' : ''}`}>
                      {u.role}
                    </span>
                  </td>
                  <td>
                    {u.role !== 'superadmin' ? (
                      <button
                        type="button"
                        onClick={() => handleRemoveUser(u.id)}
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
                    ) : (
                      <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                        Protected
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
