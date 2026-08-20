import { useEffect, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { api, Coupon } from '../../services/api';

const emptyCoupon: {
  code: string; type: 'PERCENTAGE' | 'FIXED'; value: number;
  minimumOrder: number; maximumDiscount: number; usageLimit: number;
  isFirstOrder: boolean; expiresAt: string;
} = {
  code: '', type: 'PERCENTAGE', value: 10,
  minimumOrder: 0, maximumDiscount: 0, usageLimit: 0,
  isFirstOrder: false, expiresAt: '',
};

export default function AdminCoupons() {
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState(emptyCoupon);
  const [saving, setSaving] = useState(false);

  const loadCoupons = () => {
    setLoading(true);
    api.admin.coupons()
      .then((res) => setCoupons((res as { coupons: Coupon[] }).coupons))
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadCoupons();
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.admin.createCoupon({
        ...form,
        code: form.code.toUpperCase(),
        value: Number(form.value),
        minimumOrder: Number(form.minimumOrder),
        maximumDiscount: form.maximumDiscount ? Number(form.maximumDiscount) : undefined,
        usageLimit: form.usageLimit ? Number(form.usageLimit) : undefined,
        expiresAt: form.expiresAt || undefined,
      });
      setShowModal(false);
      setForm(emptyCoupon);
      loadCoupons();
    } catch (e) {
      alert(e instanceof Error ? e.message : 'Failed to create coupon');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this coupon?')) return;
    try {
      await api.admin.deleteCoupon(id);
      loadCoupons();
    } catch (e) {
      alert(e instanceof Error ? e.message : 'Failed to delete');
    }
  };

  return (
    <>
      <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 24 }}>
        <button className="btn btn-primary" onClick={() => setShowModal(true)}>
          <Plus size={18} /> Add Coupon
        </button>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      {loading ? (
        <div className="loading"><div className="spinner" /></div>
      ) : coupons.length === 0 ? (
        <div className="empty-state"><h3>No coupons yet</h3></div>
      ) : (
        <div className="table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Code</th>
                <th>Type</th>
                <th>Value</th>
                <th>Min Order</th>
                <th>Max Discount</th>
                <th>First Order</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {coupons.map((c) => (
                <tr key={c.id}>
                  <td style={{ fontWeight: 700, fontFamily: 'var(--font-heading)' }}>{c.code}</td>
                  <td>{c.type}</td>
                  <td>{c.type === 'PERCENTAGE' ? `${c.value}%` : `₹${c.value}`}</td>
                  <td>₹{c.minimumOrder}</td>
                  <td>{c.maximumDiscount ? `₹${c.maximumDiscount}` : '—'}</td>
                  <td>{c.isFirstOrder ? 'Yes' : 'No'}</td>
                  <td>
                    <button className="btn-icon" onClick={() => handleDelete(c.id)}>
                      <Trash2 size={16} color="var(--error)" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>Add Coupon</h2>
              <button className="btn-icon" onClick={() => setShowModal(false)}>✕</button>
            </div>
            <form onSubmit={handleSave}>
              <div className="modal-body">
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Code</label>
                    <input className="form-input" value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })} required />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Type</label>
                    <select className="form-select" value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value as 'PERCENTAGE' | 'FIXED' })}>
                      <option value="PERCENTAGE">Percentage</option>
                      <option value="FIXED">Fixed Amount</option>
                    </select>
                  </div>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Value</label>
                    <input type="number" className="form-input" value={form.value} onChange={(e) => setForm({ ...form, value: Number(e.target.value) })} required min={1} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Min Order (₹)</label>
                    <input type="number" className="form-input" value={form.minimumOrder} onChange={(e) => setForm({ ...form, minimumOrder: Number(e.target.value) })} min={0} />
                  </div>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Max Discount (₹)</label>
                    <input type="number" className="form-input" value={form.maximumDiscount} onChange={(e) => setForm({ ...form, maximumDiscount: Number(e.target.value) })} min={0} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Usage Limit</label>
                    <input type="number" className="form-input" value={form.usageLimit} onChange={(e) => setForm({ ...form, usageLimit: Number(e.target.value) })} min={0} />
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Expires At</label>
                  <input type="date" className="form-input" value={form.expiresAt} onChange={(e) => setForm({ ...form, expiresAt: e.target.value })} />
                </div>
                <label><input type="checkbox" checked={form.isFirstOrder} onChange={(e) => setForm({ ...form, isFirstOrder: e.target.checked })} /> First order only</label>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-outline" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Creating...' : 'Create'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
