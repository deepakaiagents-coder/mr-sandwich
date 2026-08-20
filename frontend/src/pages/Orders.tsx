import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { RotateCcw } from 'lucide-react';
import { api, Order, formatPrice } from '../services/api';
import { useNavigate } from 'react-router-dom';

export default function Orders() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reordering, setReordering] = useState<string | null>(null);
  const navigate = useNavigate();

  useEffect(() => {
    api.orders.list()
      .then((res) => setOrders(res.orders))
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  const handleReorder = async (orderId: string) => {
    setReordering(orderId);
    try {
      await api.orders.reorder(orderId);
      navigate('/cart');
    } catch (e) {
      alert(e instanceof Error ? e.message : 'Failed to reorder');
    } finally {
      setReordering(null);
    }
  };

  const formatDate = (date: string) =>
    new Date(date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });

  const formatStatus = (status: string) =>
    status.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());

  if (loading) {
    return <div className="loading"><div className="spinner" /></div>;
  }

  if (error) {
    return (
      <div className="container page">
        <div className="alert alert-error">{error}</div>
      </div>
    );
  }

  return (
    <div className="container page">
      <h1 className="page-title">My Orders</h1>
      <p className="page-subtitle">Track and reorder your past orders</p>

      {orders.length === 0 ? (
        <div className="empty-state">
          <h3>No orders yet</h3>
          <p>Your order history will appear here.</p>
          <Link to="/menu" className="btn btn-primary" style={{ marginTop: 16 }}>Browse Menu</Link>
        </div>
      ) : (
        orders.map((order) => (
          <div key={order.id} className="order-card">
            <div className="order-card-header">
              <div>
                <div className="order-number">#{order.orderNumber}</div>
                <div className="order-meta">{formatDate(order.createdAt)}</div>
              </div>
              <span className={`badge badge-status status-${order.orderStatus}`}>
                {formatStatus(order.orderStatus)}
              </span>
            </div>
            <div style={{ fontSize: '0.9rem', marginBottom: 4 }}>
              {order.items.map((i) => `${i.productNameSnapshot} × ${i.quantity}`).join(', ')}
            </div>
            <div style={{ fontWeight: 700, color: 'var(--primary)' }}>{formatPrice(order.total)}</div>
            <div className="order-card-actions">
              <Link to={`/orders/${order.id}`} className="btn btn-outline btn-sm">Track Order</Link>
              {order.orderStatus === 'DELIVERED' && (
                <button
                  className="btn btn-primary btn-sm"
                  onClick={() => handleReorder(order.id)}
                  disabled={reordering === order.id}
                >
                  <RotateCcw size={14} /> {reordering === order.id ? 'Adding...' : 'Reorder'}
                </button>
              )}
            </div>
          </div>
        ))
      )}
    </div>
  );
}
