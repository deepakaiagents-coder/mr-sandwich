import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { Check } from 'lucide-react';
import { api, Order, formatPrice } from '../services/api';

const STATUS_STEPS = [
  'PLACED',
  'CONFIRMED',
  'PREPARING',
  'READY',
  'OUT_FOR_DELIVERY',
  'DELIVERED',
] as const;

export default function OrderTracking() {
  const { id } = useParams<{ id: string }>();
  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!id) return;
    api.orders.get(id)
      .then(({ order: o }) => setOrder(o))
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [id]);

  useEffect(() => {
    if (!order || order.orderStatus === 'DELIVERED' || order.orderStatus === 'CANCELLED') return;
    const interval = setInterval(() => {
      api.orders.get(id!)
        .then(({ order: o }) => setOrder(o))
        .catch(() => {});
    }, 15000);
    return () => clearInterval(interval);
  }, [order?.orderStatus, id]);

  const formatStatus = (status: string) =>
    status.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());

  const currentStepIndex = order
    ? order.orderStatus === 'CANCELLED'
      ? -1
      : STATUS_STEPS.indexOf(order.orderStatus as typeof STATUS_STEPS[number])
    : -1;

  if (loading) {
    return <div className="loading"><div className="spinner" /></div>;
  }

  if (error || !order) {
    return (
      <div className="container page">
        <div className="alert alert-error">{error || 'Order not found'}</div>
        <Link to="/orders" className="btn btn-outline">Back to Orders</Link>
      </div>
    );
  }

  let address: Record<string, string> = {};
  try {
    address = JSON.parse(order.addressSnapshot);
  } catch {
    address = { formatted: order.addressSnapshot };
  }

  return (
    <div className="container page">
      <Link to="/orders" style={{ color: 'var(--primary)', marginBottom: 16, display: 'inline-block' }}>← Back to Orders</Link>

      <h1 className="page-title">Order #{order.orderNumber}</h1>
      <p className="page-subtitle">
        Placed on {new Date(order.createdAt).toLocaleString('en-IN')}
      </p>

      {order.orderStatus === 'CANCELLED' ? (
        <div className="alert alert-error">This order has been cancelled.</div>
      ) : (
        <div className="card" style={{ padding: 24, marginBottom: 24 }}>
          <h2 style={{ marginBottom: 24, fontSize: '1.1rem' }}>Order Status</h2>
          <div className="timeline">
            {STATUS_STEPS.map((step, index) => {
              const isDone = index < currentStepIndex;
              const isActive = index === currentStepIndex;
              return (
                <div key={step} className={`timeline-item ${isDone ? 'done' : ''} ${isActive ? 'active' : ''}`}>
                  <div className="timeline-dot">
                    {isDone && <Check size={14} />}
                  </div>
                  <div className="timeline-label">{formatStatus(step)}</div>
                  {isActive && order.estimatedDelivery && (
                    <div className="timeline-time">Est. {order.estimatedDelivery} mins</div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      <div className="card" style={{ marginBottom: 16 }}>
        <div className="card-header">Order Items</div>
        {order.items.map((item) => (
          <div key={item.id} className="cart-item">
            <div className="cart-item-details">
              <div className="cart-item-name">{item.productNameSnapshot}</div>
              {item.customizations.length > 0 && (
                <div className="cart-item-customizations">
                  {item.customizations.map((c) => c.nameSnapshot).join(', ')}
                </div>
              )}
              <div>Qty: {item.quantity} · {formatPrice(item.unitPrice * item.quantity)}</div>
            </div>
          </div>
        ))}
      </div>

      <div className="order-summary">
        <div className="summary-row"><span>Subtotal</span><span>{formatPrice(order.subtotal)}</span></div>
        <div className="summary-row"><span>Delivery</span><span>{order.deliveryFee === 0 ? 'FREE' : formatPrice(order.deliveryFee)}</span></div>
        {order.discount > 0 && <div className="summary-row discount"><span>Discount</span><span>−{formatPrice(order.discount)}</span></div>}
        <div className="summary-row"><span>Tax</span><span>{formatPrice(order.tax)}</span></div>
        <div className="summary-row total"><span>Total</span><span>{formatPrice(order.total)}</span></div>
        <div className="summary-row" style={{ marginTop: 8 }}>
          <span>Payment</span>
          <span>{order.paymentMethod} · {order.paymentStatus}</span>
        </div>
      </div>

      <div className="card" style={{ marginTop: 16 }}>
        <div className="card-header">Delivery Address</div>
        <div className="card-body">
          {address.formatted || (
            <>
              {address.name && <div><strong>{address.name}</strong></div>}
              {address.house && <div>{address.house}, {address.street}</div>}
              {address.area && <div>{address.area}, {address.city} - {address.pincode}</div>}
              {address.phone && <div>{address.phone}</div>}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
