import { useEffect, useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { MapPin, CreditCard, Banknote } from 'lucide-react';
import { api, Address, Order, formatPrice } from '../services/api';
import { useCart } from '../contexts/CartContext';

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => { open: () => void };
  }
}

interface Pricing {
  subtotal: number;
  deliveryFee: number;
  discount: number;
  tax: number;
  total: number;
}

export default function Checkout() {
  const navigate = useNavigate();
  const location = useLocation();
  const { cart, refresh: refreshCart } = useCart();
  const couponCode = (location.state as { couponCode?: string })?.couponCode || '';

  const [step, setStep] = useState(1);
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [selectedAddress, setSelectedAddress] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<'COD' | 'ONLINE'>('COD');
  const [pricing, setPricing] = useState<Pricing | null>(null);
  const [notes, setNotes] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [settings, setSettings] = useState({ codEnabled: true, onlinePaymentEnabled: true });

  useEffect(() => {
    Promise.all([
      api.addresses.list(),
      api.orders.validatePricing({ couponCode: couponCode || undefined }),
      api.settings.get(),
    ])
      .then(([addrRes, priceRes, settingsRes]) => {
        setAddresses(addrRes.addresses);
        setPricing((priceRes as { pricing: Pricing }).pricing);
        setSettings(settingsRes.settings);
        const defaultAddr = addrRes.addresses.find((a) => a.isDefault);
        if (defaultAddr) setSelectedAddress(defaultAddr.id);
        else if (addrRes.addresses.length) setSelectedAddress(addrRes.addresses[0].id);
        if (!settingsRes.settings.codEnabled && settingsRes.settings.onlinePaymentEnabled) {
          setPaymentMethod('ONLINE');
        }
      })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [couponCode]);

  const formatAddress = (addr: Address) =>
    `${addr.house}, ${addr.street}, ${addr.area}, ${addr.city} - ${addr.pincode}`;

  const loadRazorpay = (): Promise<void> =>
    new Promise((resolve) => {
      if (window.Razorpay) {
        resolve();
        return;
      }
      const script = document.createElement('script');
      script.src = 'https://checkout.razorpay.com/v1/checkout.js';
      script.onload = () => resolve();
      document.body.appendChild(script);
    });

  const handlePlaceOrder = async () => {
    if (!selectedAddress) {
      setError('Please select a delivery address');
      return;
    }
    setSubmitting(true);
    setError('');
    try {
      const { order } = await api.orders.create({
        addressId: selectedAddress,
        paymentMethod,
        couponCode: couponCode || undefined,
        notes: notes || undefined,
      }) as { order: Order };

      if (paymentMethod === 'ONLINE') {
        const paymentData = await api.orders.initiatePayment(order.id) as {
          demo?: boolean;
          razorpayOrderId?: string;
          amount?: number;
          currency?: string;
          keyId?: string;
          orderNumber?: string;
        };

        if (paymentData.demo) {
          await refreshCart();
          navigate(`/orders/${order.id}`);
          return;
        }

        await loadRazorpay();
        const rzp = new window.Razorpay!({
          key: paymentData.keyId,
          amount: Math.round((paymentData.amount || order.total) * 100),
          currency: paymentData.currency || 'INR',
          name: 'Mr. Sandwich',
          description: `Order ${paymentData.orderNumber || order.orderNumber}`,
          order_id: paymentData.razorpayOrderId,
          handler: async (response: Record<string, string>) => {
            try {
              await api.orders.verifyPayment(response);
              await refreshCart();
              navigate(`/orders/${order.id}`);
            } catch (e) {
              alert(e instanceof Error ? e.message : 'Payment verification failed');
            }
          },
          theme: { color: '#E85D04' },
        });
        rzp.open();
      } else {
        await refreshCart();
        navigate(`/orders/${order.id}`);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to place order');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return <div className="loading"><div className="spinner" /></div>;
  }

  if (!cart?.items?.length) {
    return (
      <div className="container page">
        <div className="empty-state">
          <h3>Your cart is empty</h3>
          <button className="btn btn-primary" onClick={() => navigate('/menu')}>Browse Menu</button>
        </div>
      </div>
    );
  }

  return (
    <div className="container page">
      <h1 className="page-title">Checkout</h1>

      <div className="steps">
        <div className={`step ${step >= 1 ? 'active' : ''} ${step > 1 ? 'done' : ''}`}>1. Address</div>
        <div className={`step ${step >= 2 ? 'active' : ''} ${step > 2 ? 'done' : ''}`}>2. Review</div>
        <div className={`step ${step >= 3 ? 'active' : ''}`}>3. Payment</div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      {step === 1 && (
        <>
          <h2 style={{ marginBottom: 16 }}>Select Delivery Address</h2>
          {addresses.length === 0 ? (
            <div className="empty-state">
              <p>No saved addresses. Add one in your profile.</p>
              <button className="btn btn-outline" onClick={() => navigate('/profile')}>Manage Addresses</button>
            </div>
          ) : (
            addresses.map((addr) => (
              <div
                key={addr.id}
                className={`address-card ${selectedAddress === addr.id ? 'selected' : ''}`}
                onClick={() => setSelectedAddress(addr.id)}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                  <MapPin size={16} />
                  <strong>{addr.name}</strong>
                  <span className="badge badge-status">{addr.type}</span>
                  {addr.isDefault && <span className="badge badge-bestseller">Default</span>}
                </div>
                <div style={{ fontSize: '0.9rem', color: 'var(--text-muted)' }}>{formatAddress(addr)}</div>
                <div style={{ fontSize: '0.85rem', marginTop: 4 }}>{addr.phone}</div>
              </div>
            ))
          )}
          <button
            className="btn btn-primary btn-block"
            style={{ marginTop: 16 }}
            disabled={!selectedAddress}
            onClick={() => setStep(2)}
          >
            Continue
          </button>
        </>
      )}

      {step === 2 && (
        <>
          <h2 style={{ marginBottom: 16 }}>Order Review</h2>
          <div className="card" style={{ marginBottom: 16 }}>
            {cart.items.map((item) => (
              <div key={item.id} className="cart-item">
                <div className="cart-item-details">
                  <div className="cart-item-name">{item.product.name} × {item.quantity}</div>
                  {item.customizations.length > 0 && (
                    <div className="cart-item-customizations">
                      {item.customizations.map((c) => c.option.name).join(', ')}
                    </div>
                  )}
                  <div>{formatPrice(item.unitPrice * item.quantity)}</div>
                </div>
              </div>
            ))}
          </div>

          {pricing && (
            <div className="order-summary" style={{ marginBottom: 16 }}>
              <div className="summary-row"><span>Subtotal</span><span>{formatPrice(pricing.subtotal)}</span></div>
              <div className="summary-row"><span>Delivery</span><span>{pricing.deliveryFee === 0 ? 'FREE' : formatPrice(pricing.deliveryFee)}</span></div>
              {pricing.discount > 0 && <div className="summary-row discount"><span>Discount</span><span>−{formatPrice(pricing.discount)}</span></div>}
              <div className="summary-row"><span>Tax</span><span>{formatPrice(pricing.tax)}</span></div>
              <div className="summary-row total"><span>Total</span><span>{formatPrice(pricing.total)}</span></div>
            </div>
          )}

          <div className="form-group">
            <label className="form-label">Order Notes (optional)</label>
            <textarea className="form-textarea" value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Any special instructions..." />
          </div>

          <div style={{ display: 'flex', gap: 12 }}>
            <button className="btn btn-outline" onClick={() => setStep(1)}>Back</button>
            <button className="btn btn-primary" style={{ flex: 1 }} onClick={() => setStep(3)}>Continue to Payment</button>
          </div>
        </>
      )}

      {step === 3 && (
        <>
          <h2 style={{ marginBottom: 16 }}>Payment Method</h2>

          {settings.codEnabled && (
            <div
              className={`payment-option ${paymentMethod === 'COD' ? 'selected' : ''}`}
              onClick={() => setPaymentMethod('COD')}
            >
              <Banknote size={24} />
              <div>
                <strong>Cash on Delivery</strong>
                <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>Pay when your order arrives</div>
              </div>
            </div>
          )}

          {settings.onlinePaymentEnabled && (
            <div
              className={`payment-option ${paymentMethod === 'ONLINE' ? 'selected' : ''}`}
              onClick={() => setPaymentMethod('ONLINE')}
            >
              <CreditCard size={24} />
              <div>
                <strong>Online Payment</strong>
                <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>UPI, Cards, Net Banking</div>
              </div>
            </div>
          )}

          {pricing && (
            <div className="order-summary" style={{ marginTop: 16 }}>
              <div className="summary-row total">
                <span>Amount to Pay</span>
                <span>{formatPrice(pricing.total)}</span>
              </div>
            </div>
          )}

          <div style={{ display: 'flex', gap: 12, marginTop: 16 }}>
            <button className="btn btn-outline" onClick={() => setStep(2)}>Back</button>
            <button className="btn btn-primary" style={{ flex: 1 }} onClick={handlePlaceOrder} disabled={submitting}>
              {submitting ? 'Placing Order...' : 'Place Order'}
            </button>
          </div>
        </>
      )}
    </div>
  );
}
