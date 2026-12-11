import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import type {
  InventoryItem,
  StockMovement,
  StockMovementType,
  Supplier,
  User,
  Warehouse,
} from '../types';
import { apiRequest, formatPKR } from '../lib/api';
import type { AppRoute } from './NavbarAndFooter';

interface InventoryState {
  items: InventoryItem[];
  warehouses: Warehouse[];
  suppliers: Supplier[];
  movements: StockMovement[];
}

interface InventoryDashboardProps {
  user: User;
  onNavigate: (route: AppRoute) => void;
  onFlash: (message: string) => void;
}

export function InventoryDashboardView({
  user,
  onNavigate,
  onFlash,
}: InventoryDashboardProps) {
  const [data, setData] = useState<InventoryState>({
    items: [],
    warehouses: [],
    suppliers: [],
    movements: [],
  });
  const [searchQuery, setSearchQuery] = useState('');

  const [movItemId, setMovItemId] = useState('');
  const [movType, setMovType] = useState<StockMovementType>('IN');
  const [movQty, setMovQty] = useState('1');
  const [movWarehouseId, setMovWarehouseId] = useState('');
  const [movNote, setMovNote] = useState('');

  const [sku, setSku] = useState('');
  const [itemName, setItemName] = useState('');
  const [itemCat, setItemCat] = useState('Apparel');
  const [itemPrice, setItemPrice] = useState('');
  const [itemQty, setItemQty] = useState('10');
  const [itemReorder, setItemReorder] = useState('10');
  const [itemWarehouseId, setItemWarehouseId] = useState('');
  const [itemSupplierId, setItemSupplierId] = useState('');

  const [itemEdits, setItemEdits] = useState<
    Record<
      number,
      { name: string; unitPrice: string; reorderLevel: string; physicalCount: string }
    >
  >({});

  const [whName, setWhName] = useState('');
  const [whLocation, setWhLocation] = useState('');
  const [supName, setSupName] = useState('');
  const [supPhone, setSupPhone] = useState('');

  const loadInventory = async () => {
    try {
      const res = await apiRequest<InventoryState>('/api/inventory');
      setData(res);
      if (res.items.length > 0 && !movItemId) setMovItemId(String(res.items[0].id));
      if (res.warehouses.length > 0) {
        if (!movWarehouseId) setMovWarehouseId(String(res.warehouses[0].id));
        if (!itemWarehouseId) setItemWarehouseId(String(res.warehouses[0].id));
      }
      if (res.suppliers.length > 0 && !itemSupplierId) {
        setItemSupplierId(String(res.suppliers[0].id));
      }
      const edits: Record<
        number,
        { name: string; unitPrice: string; reorderLevel: string; physicalCount: string }
      > = {};
      for (const item of res.items) {
        edits[item.id] = {
          name: item.name,
          unitPrice: String(item.unitPrice),
          reorderLevel: String(item.reorderLevel),
          physicalCount: String(item.physicalCount),
        };
      }
      setItemEdits(edits);
    } catch (err) {
      onFlash(err instanceof Error ? err.message : 'Unable to load inventory.');
    }
  };

  useEffect(() => {
    loadInventory();
  }, []);

  const q = searchQuery.trim().toLowerCase();
  const filteredItems = q
    ? data.items.filter(
        (i) =>
          i.sku.toLowerCase().includes(q) ||
          i.name.toLowerCase().includes(q) ||
          i.category.toLowerCase().includes(q)
      )
    : data.items;

  const lowStock = data.items.filter((i) => i.quantity <= i.reorderLevel);
  const totalQty = data.items.reduce((sum, i) => sum + i.quantity, 0);
  const warehouseName = (id: number) =>
    data.warehouses.find((w) => w.id === id)?.name || 'Main';

  const handleRecordMovement = async (e: FormEvent) => {
    e.preventDefault();
    try {
      await apiRequest('/api/inventory/movements', {
        method: 'POST',
        body: JSON.stringify({
          itemId: Number(movItemId),
          movementType: movType,
          quantity: Number(movQty),
          warehouseId: Number(movWarehouseId),
          referenceNote: movNote,
        }),
      });
      setMovNote('');
      setMovQty('1');
      onFlash(`Stock ${movType} movement recorded.`);
      await loadInventory();
    } catch (err) {
      onFlash(err instanceof Error ? err.message : 'Failed to record movement.');
    }
  };

  const handleAddItem = async (e: FormEvent) => {
    e.preventDefault();
    try {
      await apiRequest('/api/inventory/items', {
        method: 'POST',
        body: JSON.stringify({
          sku,
          name: itemName,
          category: itemCat,
          unitPrice: Number(itemPrice),
          quantity: Number(itemQty),
          reorderLevel: Number(itemReorder),
          warehouseId: Number(itemWarehouseId),
          supplierId: Number(itemSupplierId),
        }),
      });
      setSku('');
      setItemName('');
      setItemPrice('');
      onFlash('Inventory item added.');
      await loadInventory();
    } catch (err) {
      onFlash(err instanceof Error ? err.message : 'Failed to add item.');
    }
  };

  const handleSaveItem = async (id: number) => {
    const edit = itemEdits[id];
    if (!edit) return;
    try {
      await apiRequest(`/api/inventory/items/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({
          name: edit.name,
          unitPrice: Number(edit.unitPrice),
          reorderLevel: Number(edit.reorderLevel),
          physicalCount: Number(edit.physicalCount),
        }),
      });
      onFlash('Inventory item updated.');
      await loadInventory();
    } catch (err) {
      onFlash(err instanceof Error ? err.message : 'Failed to update item.');
    }
  };

  const handleReconcile = async (id: number) => {
    try {
      await apiRequest(`/api/inventory/items/${id}/reconcile`, { method: 'POST' });
      onFlash('Quantity matched to physical count.');
      await loadInventory();
    } catch (err) {
      onFlash(err instanceof Error ? err.message : 'Reconciliation failed.');
    }
  };

  const handleDeleteItem = async (id: number) => {
    try {
      await apiRequest(`/api/inventory/items/${id}`, { method: 'DELETE' });
      onFlash('Item deleted.');
      await loadInventory();
    } catch (err) {
      onFlash(err instanceof Error ? err.message : 'Failed to delete item.');
    }
  };

  const handleAddWarehouse = async (e: FormEvent) => {
    e.preventDefault();
    try {
      await apiRequest('/api/inventory/warehouses', {
        method: 'POST',
        body: JSON.stringify({ name: whName, location: whLocation }),
      });
      setWhName('');
      setWhLocation('');
      onFlash('Warehouse added.');
      await loadInventory();
    } catch (err) {
      onFlash(err instanceof Error ? err.message : 'Failed to add warehouse.');
    }
  };

  const handleDeleteWarehouse = async (id: number) => {
    try {
      await apiRequest(`/api/inventory/warehouses/${id}`, { method: 'DELETE' });
      onFlash('Warehouse removed.');
      await loadInventory();
    } catch (err) {
      onFlash(err instanceof Error ? err.message : 'Failed to remove warehouse.');
    }
  };

  const handleAddSupplier = async (e: FormEvent) => {
    e.preventDefault();
    try {
      await apiRequest('/api/inventory/suppliers', {
        method: 'POST',
        body: JSON.stringify({ name: supName, phone: supPhone }),
      });
      setSupName('');
      setSupPhone('');
      onFlash('Supplier added.');
      await loadInventory();
    } catch (err) {
      onFlash(err instanceof Error ? err.message : 'Failed to add supplier.');
    }
  };

  const handleDeleteSupplier = async (id: number) => {
    try {
      await apiRequest(`/api/inventory/suppliers/${id}`, { method: 'DELETE' });
      onFlash('Supplier removed.');
      await loadInventory();
    } catch (err) {
      onFlash(err instanceof Error ? err.message : 'Failed to remove supplier.');
    }
  };

  return (
    <section className="container">
      <div className="section-header">
        <div>
          <div className="product-sub">
            Database: Zouqee Store &bull; Role: {user.role.toUpperCase()}
          </div>
          <h2>Inventory &amp; Warehouse System</h2>
        </div>
        <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search SKU, item, category..."
            style={{ padding: '8px 12px', border: '1px solid var(--border)', borderRadius: '4px' }}
          />
          <button
            type="button"
            onClick={() => onNavigate('inventory-report')}
            className="btn btn-primary"
            style={{ padding: '8px 16px' }}
          >
            Printable Report
          </button>
        </div>
      </div>

      <div className="stats-grid">
        <div className="stat-box">
          <div className="stat-label">Total Items</div>
          <div className="stat-value">{data.items.length}</div>
        </div>
        <div className="stat-box">
          <div className="stat-label">Total Units in Stock</div>
          <div className="stat-value">{totalQty}</div>
        </div>
        <div className="stat-box">
          <div className="stat-label">Warehouses</div>
          <div className="stat-value">{data.warehouses.length}</div>
        </div>
        <div className="stat-box">
          <div className="stat-label">Low Stock Alerts</div>
          <div className="stat-value">{lowStock.length}</div>
        </div>
      </div>

      {lowStock.length > 0 && (
        <div
          style={{
            border: '1px solid #111',
            background: '#f5f5f5',
            padding: '16px 20px',
            borderRadius: 'var(--radius)',
            marginBottom: '28px',
          }}
        >
          <strong
            style={{ textTransform: 'uppercase', fontSize: '0.82rem', letterSpacing: '0.06em' }}
          >
            &#9888; Low Stock Alert ({lowStock.length} items at or below reorder level)
          </strong>
          <div style={{ marginTop: '8px', fontSize: '0.9rem', color: 'var(--text-grey)' }}>
            {lowStock.map((l) => (
              <span key={l.id} className="badge dark" style={{ marginRight: '8px' }}>
                {l.sku}: {l.name} ({l.quantity} left)
              </span>
            ))}
          </div>
        </div>
      )}

      <div
        style={{
          border: '1px solid var(--border)',
          padding: '20px',
          borderRadius: 'var(--radius)',
          background: 'var(--bg-light)',
          marginBottom: '32px',
        }}
      >
        <h3 style={{ marginBottom: '14px', fontWeight: 700 }}>
          Record Stock In / Out / Transfer
        </h3>
        <form
          onSubmit={handleRecordMovement}
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
            gap: '12px',
            alignItems: 'end',
          }}
        >
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label>Item</label>
            <select value={movItemId} onChange={(e) => setMovItemId(e.target.value)} required>
              {data.items.map((i) => (
                <option key={i.id} value={i.id}>
                  {i.sku} - {i.name}
                </option>
              ))}
            </select>
          </div>
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label>Type</label>
            <select
              value={movType}
              onChange={(e) => setMovType(e.target.value as StockMovementType)}
            >
              <option value="IN">Stock IN</option>
              <option value="OUT">Stock OUT</option>
              <option value="TRANSFER">TRANSFER Warehouse</option>
            </select>
          </div>
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label>Quantity</label>
            <input
              type="number"
              value={movQty}
              onChange={(e) => setMovQty(e.target.value)}
              min={1}
              required
            />
          </div>
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label>Warehouse</label>
            <select
              value={movWarehouseId}
              onChange={(e) => setMovWarehouseId(e.target.value)}
            >
              {data.warehouses.map((w) => (
                <option key={w.id} value={w.id}>
                  {w.name}
                </option>
              ))}
            </select>
          </div>
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label>Note</label>
            <input
              type="text"
              value={movNote}
              onChange={(e) => setMovNote(e.target.value)}
              placeholder="PO / Transfer note"
            />
          </div>
          <button type="submit" className="btn btn-primary" style={{ padding: '10px 16px' }}>
            Record
          </button>
        </form>
      </div>

      <div
        style={{
          border: '1px solid var(--border)',
          padding: '20px',
          borderRadius: 'var(--radius)',
          marginBottom: '24px',
        }}
      >
        <h3 style={{ marginBottom: '14px', fontWeight: 700 }}>Add Inventory Item</h3>
        <form
          onSubmit={handleAddItem}
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))',
            gap: '12px',
            alignItems: 'end',
          }}
        >
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label>SKU</label>
            <input
              type="text"
              value={sku}
              onChange={(e) => setSku(e.target.value)}
              placeholder="ZQ-001"
              required
            />
          </div>
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label>Name</label>
            <input
              type="text"
              value={itemName}
              onChange={(e) => setItemName(e.target.value)}
              placeholder="Item Name"
              required
            />
          </div>
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label>Category</label>
            <input type="text" value={itemCat} onChange={(e) => setItemCat(e.target.value)} />
          </div>
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label>Price</label>
            <input
              type="number"
              value={itemPrice}
              onChange={(e) => setItemPrice(e.target.value)}
              required
            />
          </div>
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label>Qty</label>
            <input
              type="number"
              value={itemQty}
              onChange={(e) => setItemQty(e.target.value)}
              required
            />
          </div>
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label>Reorder</label>
            <input
              type="number"
              value={itemReorder}
              onChange={(e) => setItemReorder(e.target.value)}
            />
          </div>
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label>Warehouse</label>
            <select
              value={itemWarehouseId}
              onChange={(e) => setItemWarehouseId(e.target.value)}
            >
              {data.warehouses.map((w) => (
                <option key={w.id} value={w.id}>
                  {w.name}
                </option>
              ))}
            </select>
          </div>
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label>Supplier</label>
            <select
              value={itemSupplierId}
              onChange={(e) => setItemSupplierId(e.target.value)}
            >
              {data.suppliers.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>
          <button type="submit" className="btn btn-primary" style={{ padding: '10px 16px' }}>
            Add Item
          </button>
        </form>
      </div>

      <div className="table-wrap" style={{ marginBottom: '40px' }}>
        <table>
          <thead>
            <tr>
              <th>SKU</th>
              <th>Item</th>
              <th>Warehouse</th>
              <th>System Qty</th>
              <th>Physical Count &amp; Edit</th>
              <th>Reconcile</th>
              <th>Delete</th>
            </tr>
          </thead>
          <tbody>
            {filteredItems.map((i) => {
              const edit = itemEdits[i.id] || {
                name: i.name,
                unitPrice: String(i.unitPrice),
                reorderLevel: String(i.reorderLevel),
                physicalCount: String(i.physicalCount),
              };
              return (
                <tr key={i.id}>
                  <td>
                    <strong>{i.sku}</strong>
                  </td>
                  <td>
                    {i.name}
                    <br />
                    <span style={{ fontSize: '0.78rem', color: 'var(--text-grey)' }}>
                      {i.category} &bull; {formatPKR(i.unitPrice)}
                    </span>
                  </td>
                  <td>{warehouseName(i.warehouseId)}</td>
                  <td>
                    <strong>{i.quantity}</strong>{' '}
                    {i.quantity <= i.reorderLevel && <span className="badge dark">LOW</span>}
                  </td>
                  <td>
                    <div
                      style={{
                        display: 'flex',
                        gap: '6px',
                        flexWrap: 'wrap',
                        alignItems: 'center',
                      }}
                    >
                      <input
                        type="text"
                        value={edit.name}
                        onChange={(e) =>
                          setItemEdits((prev) => ({
                            ...prev,
                            [i.id]: { ...edit, name: e.target.value },
                          }))
                        }
                        style={{
                          width: '130px',
                          padding: '4px',
                          border: '1px solid var(--border)',
                        }}
                      />
                      <input
                        type="number"
                        value={edit.unitPrice}
                        onChange={(e) =>
                          setItemEdits((prev) => ({
                            ...prev,
                            [i.id]: { ...edit, unitPrice: e.target.value },
                          }))
                        }
                        style={{
                          width: '75px',
                          padding: '4px',
                          border: '1px solid var(--border)',
                        }}
                      />
                      <input
                        type="number"
                        value={edit.reorderLevel}
                        onChange={(e) =>
                          setItemEdits((prev) => ({
                            ...prev,
                            [i.id]: { ...edit, reorderLevel: e.target.value },
                          }))
                        }
                        title="Reorder Level"
                        style={{
                          width: '55px',
                          padding: '4px',
                          border: '1px solid var(--border)',
                        }}
                      />
                      <input
                        type="number"
                        value={edit.physicalCount}
                        onChange={(e) =>
                          setItemEdits((prev) => ({
                            ...prev,
                            [i.id]: { ...edit, physicalCount: e.target.value },
                          }))
                        }
                        title="Physical Count"
                        style={{
                          width: '60px',
                          padding: '4px',
                          border: '1px solid var(--border)',
                        }}
                      />
                      <button
                        type="button"
                        onClick={() => handleSaveItem(i.id)}
                        className="btn btn-outline"
                        style={{ padding: '4px 8px', fontSize: '0.72rem' }}
                      >
                        Save
                      </button>
                    </div>
                  </td>
                  <td>
                    {i.quantity !== i.physicalCount ? (
                      <button
                        type="button"
                        onClick={() => handleReconcile(i.id)}
                        className="btn btn-primary"
                        style={{ padding: '4px 8px', fontSize: '0.72rem' }}
                      >
                        Match Physical ({i.physicalCount})
                      </button>
                    ) : (
                      <span style={{ fontSize: '0.8rem', color: 'var(--text-grey)' }}>
                        &#10003; Matched
                      </span>
                    )}
                  </td>
                  <td>
                    <button
                      type="button"
                      onClick={() => handleDeleteItem(i.id)}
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

      <div className="detail-grid" style={{ marginBottom: '40px' }}>
        <div>
          <h3 style={{ marginBottom: '12px', fontWeight: 700 }}>Warehouses</h3>
          <form
            onSubmit={handleAddWarehouse}
            style={{ display: 'flex', gap: '8px', marginBottom: '12px', flexWrap: 'wrap' }}
          >
            <input
              type="text"
              value={whName}
              onChange={(e) => setWhName(e.target.value)}
              placeholder="Warehouse Name"
              required
              style={{ padding: '8px', border: '1px solid var(--border)', flex: 1 }}
            />
            <input
              type="text"
              value={whLocation}
              onChange={(e) => setWhLocation(e.target.value)}
              placeholder="Location"
              required
              style={{ padding: '8px', border: '1px solid var(--border)', flex: 1 }}
            />
            <button type="submit" className="btn btn-primary" style={{ padding: '8px 14px' }}>
              Add
            </button>
          </form>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Location</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {data.warehouses.map((w) => (
                  <tr key={w.id}>
                    <td>
                      <strong>{w.name}</strong>
                    </td>
                    <td>{w.location}</td>
                    <td>
                      <button
                        type="button"
                        onClick={() => handleDeleteWarehouse(w.id)}
                        style={{
                          background: 'none',
                          border: 'none',
                          textDecoration: 'underline',
                          cursor: 'pointer',
                        }}
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div>
          <h3 style={{ marginBottom: '12px', fontWeight: 700 }}>Suppliers</h3>
          <form
            onSubmit={handleAddSupplier}
            style={{ display: 'flex', gap: '8px', marginBottom: '12px', flexWrap: 'wrap' }}
          >
            <input
              type="text"
              value={supName}
              onChange={(e) => setSupName(e.target.value)}
              placeholder="Supplier Name"
              required
              style={{ padding: '8px', border: '1px solid var(--border)', flex: 1 }}
            />
            <input
              type="text"
              value={supPhone}
              onChange={(e) => setSupPhone(e.target.value)}
              placeholder="Phone"
              required
              style={{ padding: '8px', border: '1px solid var(--border)', flex: 1 }}
            />
            <button type="submit" className="btn btn-primary" style={{ padding: '8px 14px' }}>
              Add
            </button>
          </form>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Phone</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {data.suppliers.map((s) => (
                  <tr key={s.id}>
                    <td>
                      <strong>{s.name}</strong>
                    </td>
                    <td>{s.phone}</td>
                    <td>
                      <button
                        type="button"
                        onClick={() => handleDeleteSupplier(s.id)}
                        style={{
                          background: 'none',
                          border: 'none',
                          textDecoration: 'underline',
                          cursor: 'pointer',
                        }}
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <h3 style={{ marginBottom: '12px', fontWeight: 700 }}>Recent Stock Movements</h3>
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Date</th>
              <th>Item</th>
              <th>Type</th>
              <th>Qty</th>
              <th>Warehouse</th>
              <th>Note</th>
              <th>By</th>
            </tr>
          </thead>
          <tbody>
            {data.movements.map((m) => (
              <tr key={m.id}>
                <td style={{ fontSize: '0.8rem' }}>{m.createdAt}</td>
                <td>{m.itemName}</td>
                <td>
                  <span className="badge dark">{m.movementType}</span>
                </td>
                <td>
                  <strong>{m.quantity}</strong>
                </td>
                <td>{m.warehouseName}</td>
                <td>{m.referenceNote}</td>
                <td>{m.performedBy}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

interface InventoryReportProps {
  onNavigate: (route: AppRoute) => void;
}

export function InventoryReportView({ onNavigate }: InventoryReportProps) {
  const [data, setData] = useState<InventoryState>({
    items: [],
    warehouses: [],
    suppliers: [],
    movements: [],
  });

  useEffect(() => {
    apiRequest<InventoryState>('/api/inventory')
      .then(setData)
      .catch(() => {});
  }, []);

  const whName = (id: number) => data.warehouses.find((w) => w.id === id)?.name || 'Main';
  const supName = (id: number) => data.suppliers.find((s) => s.id === id)?.name || '-';
  const totalValue = data.items.reduce((sum, i) => sum + i.unitPrice * i.quantity, 0);

  return (
    <section className="container">
      <div className="section-header">
        <div>
          <div className="product-sub">Zouqee Inventory &amp; Warehouse</div>
          <h2>Stock Valuation &amp; Physical Count Report</h2>
        </div>
        <div className="no-print" style={{ display: 'flex', gap: '10px' }}>
          <button
            type="button"
            onClick={() => onNavigate('inventory-dashboard')}
            className="btn btn-outline"
          >
            Back to Inventory
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="btn btn-primary"
          >
            Print Report
          </button>
        </div>
      </div>

      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>SKU</th>
              <th>Item Name</th>
              <th>Warehouse</th>
              <th>Supplier</th>
              <th>Unit Price</th>
              <th>System Qty</th>
              <th>Physical Count</th>
              <th>Stock Value</th>
            </tr>
          </thead>
          <tbody>
            {data.items.map((i) => (
              <tr key={i.id}>
                <td>{i.sku}</td>
                <td>
                  <strong>{i.name}</strong>
                </td>
                <td>{whName(i.warehouseId)}</td>
                <td>{supName(i.supplierId)}</td>
                <td>{formatPKR(i.unitPrice)}</td>
                <td>{i.quantity}</td>
                <td>{i.physicalCount}</td>
                <td>
                  <strong>{formatPKR(i.unitPrice * i.quantity)}</strong>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div style={{ marginTop: '20px', textAlign: 'right', fontSize: '1.2rem' }}>
        <strong>Total Inventory Value: {formatPKR(totalValue)}</strong>
      </div>
    </section>
  );
}
