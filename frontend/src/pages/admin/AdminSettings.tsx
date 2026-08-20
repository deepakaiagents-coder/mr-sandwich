import { useEffect, useState } from 'react';
import { api } from '../../services/api';

interface SettingsForm {
  restaurantName: string;
  phone: string;
  email: string;
  description: string;
  acceptOrders: boolean;
  minOrderAmount: number;
  deliveryFee: number;
  freeDeliveryThreshold: number;
  estimatedDeliveryMins: number;
  codEnabled: boolean;
  onlinePaymentEnabled: boolean;
  taxRate: number;
}

export default function AdminSettings() {
  const [form, setForm] = useState<SettingsForm>({
    restaurantName: '', phone: '', email: '', description: '',
    acceptOrders: true, minOrderAmount: 0, deliveryFee: 0,
    freeDeliveryThreshold: 0, estimatedDeliveryMins: 30,
    codEnabled: true, onlinePaymentEnabled: true, taxRate: 5,
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    api.admin.settings()
      .then((res) => {
        const s = (res as { settings: SettingsForm }).settings;
        setForm({
          restaurantName: s.restaurantName || '',
          phone: s.phone || '',
          email: s.email || '',
          description: s.description || '',
          acceptOrders: s.acceptOrders ?? true,
          minOrderAmount: s.minOrderAmount ?? 0,
          deliveryFee: s.deliveryFee ?? 0,
          freeDeliveryThreshold: s.freeDeliveryThreshold ?? 0,
          estimatedDeliveryMins: s.estimatedDeliveryMins ?? 30,
          codEnabled: s.codEnabled ?? true,
          onlinePaymentEnabled: s.onlinePaymentEnabled ?? true,
          taxRate: s.taxRate ?? 5,
        });
      })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setMessage('');
    setError('');
    try {
      await api.admin.updateSettings({
        ...form,
        minOrderAmount: Number(form.minOrderAmount),
        deliveryFee: Number(form.deliveryFee),
        freeDeliveryThreshold: Number(form.freeDeliveryThreshold),
        estimatedDeliveryMins: Number(form.estimatedDeliveryMins),
        taxRate: Number(form.taxRate),
      });
      setMessage('Settings saved successfully');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to save settings');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <div className="loading"><div className="spinner" /></div>;

  return (
    <>
      {message && <div className="alert alert-success">{message}</div>}
      {error && <div className="alert alert-error">{error}</div>}

      <form onSubmit={handleSave} className="card card-body" style={{ maxWidth: 640 }}>
        <h2 style={{ marginBottom: 24, fontFamily: 'var(--font-heading)' }}>Restaurant Info</h2>

        <div className="form-group">
          <label className="form-label">Restaurant Name</label>
          <input className="form-input" value={form.restaurantName} onChange={(e) => setForm({ ...form, restaurantName: e.target.value })} required />
        </div>
        <div className="form-row">
          <div className="form-group">
            <label className="form-label">Phone</label>
            <input className="form-input" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} required />
          </div>
          <div className="form-group">
            <label className="form-label">Email</label>
            <input type="email" className="form-input" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required />
          </div>
        </div>
        <div className="form-group">
          <label className="form-label">Description</label>
          <textarea className="form-textarea" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
        </div>

        <h2 style={{ margin: '32px 0 24px', fontFamily: 'var(--font-heading)' }}>Order Settings</h2>

        <label style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 16 }}>
          <input type="checkbox" checked={form.acceptOrders} onChange={(e) => setForm({ ...form, acceptOrders: e.target.checked })} />
          Accept Orders
        </label>

        <div className="form-row">
          <div className="form-group">
            <label className="form-label">Min Order Amount (₹)</label>
            <input type="number" className="form-input" value={form.minOrderAmount} onChange={(e) => setForm({ ...form, minOrderAmount: Number(e.target.value) })} min={0} />
          </div>
          <div className="form-group">
            <label className="form-label">Est. Delivery (mins)</label>
            <input type="number" className="form-input" value={form.estimatedDeliveryMins} onChange={(e) => setForm({ ...form, estimatedDeliveryMins: Number(e.target.value) })} min={1} />
          </div>
        </div>

        <h2 style={{ margin: '32px 0 24px', fontFamily: 'var(--font-heading)' }}>Delivery & Pricing</h2>

        <div className="form-row">
          <div className="form-group">
            <label className="form-label">Delivery Fee (₹)</label>
            <input type="number" className="form-input" value={form.deliveryFee} onChange={(e) => setForm({ ...form, deliveryFee: Number(e.target.value) })} min={0} />
          </div>
          <div className="form-group">
            <label className="form-label">Free Delivery Above (₹)</label>
            <input type="number" className="form-input" value={form.freeDeliveryThreshold} onChange={(e) => setForm({ ...form, freeDeliveryThreshold: Number(e.target.value) })} min={0} />
          </div>
        </div>
        <div className="form-group">
          <label className="form-label">Tax Rate (%)</label>
          <input type="number" className="form-input" value={form.taxRate} onChange={(e) => setForm({ ...form, taxRate: Number(e.target.value) })} min={0} max={100} step={0.1} style={{ maxWidth: 200 }} />
        </div>

        <h2 style={{ margin: '32px 0 24px', fontFamily: 'var(--font-heading)' }}>Payment Methods</h2>

        <label style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
          <input type="checkbox" checked={form.codEnabled} onChange={(e) => setForm({ ...form, codEnabled: e.target.checked })} />
          Cash on Delivery
        </label>
        <label style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 24 }}>
          <input type="checkbox" checked={form.onlinePaymentEnabled} onChange={(e) => setForm({ ...form, onlinePaymentEnabled: e.target.checked })} />
          Online Payment
        </label>

        <button type="submit" className="btn btn-primary" disabled={saving}>
          {saving ? 'Saving...' : 'Save Settings'}
        </button>
      </form>
    </>
  );
}
