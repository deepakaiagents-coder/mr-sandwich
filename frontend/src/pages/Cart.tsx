import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Trash2 } from 'lucide-react';
import { useCart } from '../contexts/CartContext';
import { api, formatPrice } from '../services/api';

interface Pricing {
  subtotal: number;
  deliveryFee: number;
  discount: number;
  tax: number;
  total: number;
}

export default function CartPage() {
  const { cart, loading, updateItem, removeItem } = useCart();
  const navigate = useNavigate();
  const [couponCode, setCouponCode] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState('');
  const [pricing, setPricing] = useState<Pricing | null>(null);
  const [pricingLoading, setPricingLoading] = useState(false);
  const [couponError, setCouponError] = useState('');

  const loadPricing = async (code?: string) => {
    if (!cart?.items?.length) {
      setPricing(null);
      return;
    }
    setPricingLoading(true);
    setCouponError('');
    try {
      const res = await api.orders.validatePricing({ couponCode: code }) as { pricing: Pricing };
      setPricing(res.pricing);
      if (code) setAppliedCoupon(code);
    } catch (e) {
      if (code) {
        setCouponError(e instanceof Error ? e.message : 'Invalid coupon');
        setAppliedCoupon('');
      }
    } finally {
      setPricingLoading(false);
    }
  };

  useEffect(() => {
    loadPricing(appliedCoupon || undefined);
  }, [cart?.items?.length]);

  const handleApplyCoupon = () => {
    if (!couponCode.trim()) return;
    loadPricing(couponCode.trim().toUpperCase());
  };

  const handleUpdateQty = async (id: string, qty: number) => {
    if (qty < 1) {
      await removeItem(id);
    } else {
      await updateItem(id, qty);
    }
  };

  if (loading && !cart) {
    return <div className="loading"><div className="spinner" /></div>;
  }

  if (!cart?.items?.length) {
    return (
      <div className="container page">
        <h1 className="page-title">Your Cart</h1>
        <div className="empty-state">
          <h3>Your cart is empty</h3>
          <p>Add some delicious sandwiches to get started!</p>
          <Link to="/menu" className="btn btn-primary" style={{ marginTop: 16 }}>Browse Menu</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="container page">
      <h1 className="page-title">Your Cart</h1>
      <p className="page-subtitle">{cart.items.length} item(s)</p>

      <div style={{ display: 'grid', gap: 24 }}>
        <div className="card">
          {cart.items.map((item) => (
            <div key={item.id} className="cart-item">
              <div className="cart-item-image">
                {item.product.image ? (
                  <img src={item.product.image} alt={item.product.name} />
                ) : (
                  <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>🥪</div>
                )}
              </div>
              <div className="cart-item-details">
                <div className="cart-item-name">{item.product.name}</div>
                {item.customizations.length > 0 && (
                  <div className="cart-item-customizations">
                    {item.customizations.map((c, i) => (
                      <span key={i}>
                        {c.option.group.name}: {c.option.name}
                        {c.price > 0 && ` (+${formatPrice(c.price)})`}
                        {i < item.customizations.length - 1 ? ', ' : ''}
                      </span>
                    ))}
                  </div>
                )}
                <div className="cart-item-actions">
                  <div className="qty-control">
                    <button className="qty-btn" onClick={() => handleUpdateQty(item.id, item.quantity - 1)}>−</button>
                    <span className="qty-value">{item.quantity}</span>
                    <button className="qty-btn" onClick={() => handleUpdateQty(item.id, item.quantity + 1)}>+</button>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                    <span style={{ fontWeight: 700 }}>{formatPrice(item.unitPrice * item.quantity)}</span>
                    <button className="btn-icon" onClick={() => removeItem(item.id)} aria-label="Remove">
                      <Trash2 size={18} color="var(--error)" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>

        <div className="order-summary">
          <h3 style={{ marginBottom: 16, fontFamily: 'var(--font-heading)' }}>Order Summary</h3>

          <div className="coupon-input">
            <input
              className="form-input"
              placeholder="Coupon code"
              value={couponCode}
              onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
            />
            <button className="btn btn-outline btn-sm" onClick={handleApplyCoupon} disabled={pricingLoading}>
              Apply
            </button>
          </div>
          {couponError && <div className="form-error">{couponError}</div>}
          {appliedCoupon && <div className="alert alert-success" style={{ marginTop: 8 }}>Coupon {appliedCoupon} applied!</div>}

          {pricingLoading ? (
            <div className="loading" style={{ padding: 24 }}><div className="spinner" /></div>
          ) : pricing ? (
            <>
              <div className="summary-row">
                <span>Subtotal</span>
                <span>{formatPrice(pricing.subtotal)}</span>
              </div>
              <div className="summary-row">
                <span>Delivery</span>
                <span>{pricing.deliveryFee === 0 ? 'FREE' : formatPrice(pricing.deliveryFee)}</span>
              </div>
              {pricing.discount > 0 && (
                <div className="summary-row discount">
                  <span>Discount</span>
                  <span>−{formatPrice(pricing.discount)}</span>
                </div>
              )}
              <div className="summary-row">
                <span>Tax</span>
                <span>{formatPrice(pricing.tax)}</span>
              </div>
              <div className="summary-row total">
                <span>Total</span>
                <span>{formatPrice(pricing.total)}</span>
              </div>
            </>
          ) : null}

          <button
            className="btn btn-primary btn-block"
            style={{ marginTop: 16 }}
            onClick={() => navigate('/checkout', { state: { couponCode: appliedCoupon } })}
          >
            Proceed to Checkout
          </button>
        </div>
      </div>
    </div>
  );
}
