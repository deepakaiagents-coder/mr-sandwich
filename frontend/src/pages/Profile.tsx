import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { LogOut, Trash2, Plus } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { api, Address } from '../services/api';

const emptyAddress: Omit<Address, 'id' | 'isDefault'> & { isDefault: boolean } = {
  name: '', phone: '', house: '', street: '', area: '', city: '', state: '', pincode: '', landmark: '', type: 'HOME', isDefault: false,
};

export default function Profile() {
  const { user, logout, refresh } = useAuth();
  const navigate = useNavigate();
  const [tab, setTab] = useState<'profile' | 'addresses' | 'password'>('profile');
  const [name, setName] = useState(user?.name || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [showAddressForm, setShowAddressForm] = useState(false);
  const [addressForm, setAddressForm] = useState(emptyAddress);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (tab === 'addresses') {
      api.addresses.list().then((r) => setAddresses(r.addresses)).catch(() => {});
    }
  }, [tab]);

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setMessage('');
    try {
      await api.auth.updateProfile({ name, phone });
      await refresh();
      setMessage('Profile updated successfully');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to update profile');
    } finally {
      setLoading(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setMessage('');
    try {
      await api.auth.changePassword({ currentPassword, newPassword });
      setMessage('Password changed successfully');
      setCurrentPassword('');
      setNewPassword('');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to change password');
    } finally {
      setLoading(false);
    }
  };

  const handleSaveAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      await api.addresses.create(addressForm);
      const res = await api.addresses.list();
      setAddresses(res.addresses);
      setShowAddressForm(false);
      setAddressForm(emptyAddress);
      setMessage('Address added successfully');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to save address');
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteAddress = async (id: string) => {
    if (!confirm('Delete this address?')) return;
    try {
      await api.addresses.delete(id);
      setAddresses((prev) => prev.filter((a) => a.id !== id));
    } catch (e) {
      alert(e instanceof Error ? e.message : 'Failed to delete address');
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  const handleDeleteAccount = async () => {
    if (!confirm('Are you sure you want to delete your account? This cannot be undone.')) return;
    try {
      await api.auth.deleteAccount();
      await logout();
      navigate('/');
    } catch (e) {
      alert(e instanceof Error ? e.message : 'Failed to delete account');
    }
  };

  return (
    <div className="container page">
      <h1 className="page-title">Profile</h1>
      <p className="page-subtitle">{user?.email}</p>

      {message && <div className="alert alert-success">{message}</div>}
      {error && <div className="alert alert-error">{error}</div>}

      <div className="filter-toggle" style={{ marginBottom: 24 }}>
        <button className={`filter-pill ${tab === 'profile' ? 'active' : ''}`} onClick={() => setTab('profile')}>Profile</button>
        <button className={`filter-pill ${tab === 'addresses' ? 'active' : ''}`} onClick={() => setTab('addresses')}>Addresses</button>
        <button className={`filter-pill ${tab === 'password' ? 'active' : ''}`} onClick={() => setTab('password')}>Password</button>
      </div>

      {tab === 'profile' && (
        <form onSubmit={handleUpdateProfile} className="card card-body" style={{ maxWidth: 480 }}>
          <div className="form-group">
            <label className="form-label">Full Name</label>
            <input className="form-input" value={name} onChange={(e) => setName(e.target.value)} required />
          </div>
          <div className="form-group">
            <label className="form-label">Phone</label>
            <input className="form-input" value={phone} onChange={(e) => setPhone(e.target.value)} />
          </div>
          <div className="form-group">
            <label className="form-label">Email</label>
            <input className="form-input" value={user?.email || ''} disabled />
          </div>
          <button type="submit" className="btn btn-primary" disabled={loading}>Save Changes</button>
        </form>
      )}

      {tab === 'addresses' && (
        <>
          {addresses.map((addr) => (
            <div key={addr.id} className="address-card">
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <div>
                  <strong>{addr.name}</strong> · {addr.type}
                  {addr.isDefault && <span className="badge badge-bestseller" style={{ marginLeft: 8 }}>Default</span>}
                  <div style={{ fontSize: '0.9rem', color: 'var(--text-muted)', marginTop: 4 }}>
                    {addr.house}, {addr.street}, {addr.area}, {addr.city} - {addr.pincode}
                  </div>
                  <div style={{ fontSize: '0.85rem' }}>{addr.phone}</div>
                </div>
                <button className="btn-icon" onClick={() => handleDeleteAddress(addr.id)}>
                  <Trash2 size={18} color="var(--error)" />
                </button>
              </div>
            </div>
          ))}

          {showAddressForm ? (
            <form onSubmit={handleSaveAddress} className="card card-body" style={{ marginTop: 16 }}>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Name</label>
                  <input className="form-input" value={addressForm.name} onChange={(e) => setAddressForm({ ...addressForm, name: e.target.value })} required />
                </div>
                <div className="form-group">
                  <label className="form-label">Phone</label>
                  <input className="form-input" value={addressForm.phone} onChange={(e) => setAddressForm({ ...addressForm, phone: e.target.value })} required />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">House / Flat</label>
                <input className="form-input" value={addressForm.house} onChange={(e) => setAddressForm({ ...addressForm, house: e.target.value })} required />
              </div>
              <div className="form-group">
                <label className="form-label">Street</label>
                <input className="form-input" value={addressForm.street} onChange={(e) => setAddressForm({ ...addressForm, street: e.target.value })} required />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Area</label>
                  <input className="form-input" value={addressForm.area} onChange={(e) => setAddressForm({ ...addressForm, area: e.target.value })} required />
                </div>
                <div className="form-group">
                  <label className="form-label">City</label>
                  <input className="form-input" value={addressForm.city} onChange={(e) => setAddressForm({ ...addressForm, city: e.target.value })} required />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">State</label>
                  <input className="form-input" value={addressForm.state} onChange={(e) => setAddressForm({ ...addressForm, state: e.target.value })} required />
                </div>
                <div className="form-group">
                  <label className="form-label">Pincode</label>
                  <input className="form-input" value={addressForm.pincode} onChange={(e) => setAddressForm({ ...addressForm, pincode: e.target.value })} required />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Type</label>
                <select className="form-select" value={addressForm.type} onChange={(e) => setAddressForm({ ...addressForm, type: e.target.value as 'HOME' | 'WORK' | 'OTHER' })}>
                  <option value="HOME">Home</option>
                  <option value="WORK">Work</option>
                  <option value="OTHER">Other</option>
                </select>
              </div>
              <label style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 16 }}>
                <input type="checkbox" checked={addressForm.isDefault} onChange={(e) => setAddressForm({ ...addressForm, isDefault: e.target.checked })} />
                Set as default address
              </label>
              <div style={{ display: 'flex', gap: 12 }}>
                <button type="button" className="btn btn-outline" onClick={() => setShowAddressForm(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={loading}>Save Address</button>
              </div>
            </form>
          ) : (
            <button className="btn btn-outline" style={{ marginTop: 16 }} onClick={() => setShowAddressForm(true)}>
              <Plus size={16} /> Add Address
            </button>
          )}
        </>
      )}

      {tab === 'password' && (
        <form onSubmit={handleChangePassword} className="card card-body" style={{ maxWidth: 480 }}>
          <div className="form-group">
            <label className="form-label">Current Password</label>
            <input type="password" className="form-input" value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} required />
          </div>
          <div className="form-group">
            <label className="form-label">New Password</label>
            <input type="password" className="form-input" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} required minLength={6} />
          </div>
          <button type="submit" className="btn btn-primary" disabled={loading}>Change Password</button>
        </form>
      )}

      <div style={{ marginTop: 32, display: 'flex', flexDirection: 'column', gap: 12, maxWidth: 480 }}>
        <button className="btn btn-outline" onClick={handleLogout}>
          <LogOut size={18} /> Logout
        </button>
        <button className="btn btn-ghost" style={{ color: 'var(--error)' }} onClick={handleDeleteAccount}>
          <Trash2 size={18} /> Delete Account
        </button>
      </div>
    </div>
  );
}
