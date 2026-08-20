import { useEffect, useState } from 'react';
import { api, formatPrice } from '../../services/api';

const STATUSES = ['PLACED', 'CONFIRMED', 'PREPARING', 'READY', 'OUT_FOR_DELIVERY', 'DELIVERED', 'CANCELLED'] as const;

const NEXT_STATUS: Record<string, string> = {
  PLACED: 'CONFIRMED',
  CONFIRMED: 'PREPARING',
  PREPARING: 'READY',
  READY: 'OUT_FOR_DELIVERY',
  OUT_FOR_DELIVERY: 'DELIVERED',
};

interface AdminOrder {
  id: string;
  orderNumber: string;
  total: number;
  orderStatus: string;
  paymentMethod: string;
  paymentStatus: string;
  createdAt: string;
  user: { name: string; phone?: string; email: string };
  items: Array<{ productNameSnapshot: string; quantity: number }>;
}

export default function AdminOrders() {
  const [orders, setOrders] = useState<AdminOrder[]>([]);
  const [filterStatus, setFilterStatus] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [updating, setUpdating] = useState<string | null>(null);

  const loadOrders = () => {
    setLoading(true);
    const params = filterStatus ? { status: filterStatus } : undefined;
    api.admin.orders(params)
      .then((res) => setOrders((res as { orders: AdminOrder[] }).orders))
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadOrders();
  }, [filterStatus]);

  const handleStatusUpdate = async (orderId: string, status: string) => {
    setUpdating(orderId);
    try {
      await api.admin.updateOrderStatus(orderId, status);
      loadOrders();
    } catch (e) {
      alert(e instanceof Error ? e.message : 'Failed to update status');
    } finally {
      setUpdating(null);
    }
  };

  const grouped = STATUSES.reduce((acc, status) => {
    acc[status] = orders.filter((o) => o.orderStatus === status);
    return acc;
  }, {} as Record<string, AdminOrder[]>);

  return (
    <>
      <div style={{ display: 'flex', gap: 12, marginBottom: 24, flexWrap: 'wrap' }}>
        <button className={`filter-pill ${!filterStatus ? 'active' : ''}`} onClick={() => setFilterStatus('')}>All</button>
        {STATUSES.map((s) => (
          <button key={s} className={`filter-pill ${filterStatus === s ? 'active' : ''}`} onClick={() => setFilterStatus(s)}>
            {s.replace(/_/g, ' ')}
          </button>
        ))}
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {loading ? (
        <div className="loading"><div className="spinner" /></div>
      ) : filterStatus ? (
        <OrderList orders={orders} onUpdate={handleStatusUpdate} updating={updating} />
      ) : (
        STATUSES.map((status) => {
          const statusOrders = grouped[status];
          if (!statusOrders?.length) return null;
          return (
            <div key={status} className="section">
              <h2 className="section-title" style={{ marginBottom: 12 }}>
                {status.replace(/_/g, ' ')} ({statusOrders.length})
              </h2>
              <OrderList orders={statusOrders} onUpdate={handleStatusUpdate} updating={updating} />
            </div>
          );
        })
      )}

      {!loading && orders.length === 0 && (
        <div className="empty-state"><h3>No orders found</h3></div>
      )}
    </>
  );
}

function OrderList({ orders, onUpdate, updating }: {
  orders: AdminOrder[];
  onUpdate: (id: string, status: string) => void;
  updating: string | null;
}) {
  return (
    <div className="table-wrap">
      <table className="admin-table">
        <thead>
          <tr>
            <th>Order</th>
            <th>Customer</th>
            <th>Items</th>
            <th>Total</th>
            <th>Payment</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          {orders.map((order) => (
            <tr key={order.id}>
              <td>
                <div><strong>#{order.orderNumber}</strong></div>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                  {new Date(order.createdAt).toLocaleString('en-IN')}
                </div>
              </td>
              <td>
                <div>{order.user.name}</div>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{order.user.phone || order.user.email}</div>
              </td>
              <td style={{ fontSize: '0.85rem' }}>
                {order.items.map((i) => `${i.productNameSnapshot} ×${i.quantity}`).join(', ')}
              </td>
              <td>{formatPrice(order.total)}</td>
              <td>{order.paymentMethod}<br /><span style={{ fontSize: '0.8rem' }}>{order.paymentStatus}</span></td>
              <td>
                <div className="table-actions">
                  {NEXT_STATUS[order.orderStatus] && (
                    <button
                      className="btn btn-primary btn-sm"
                      disabled={updating === order.id}
                      onClick={() => onUpdate(order.id, NEXT_STATUS[order.orderStatus])}
                    >
                      → {NEXT_STATUS[order.orderStatus].replace(/_/g, ' ')}
                    </button>
                  )}
                  {order.orderStatus !== 'CANCELLED' && order.orderStatus !== 'DELIVERED' && (
                    <button
                      className="btn btn-ghost btn-sm"
                      style={{ color: 'var(--error)' }}
                      disabled={updating === order.id}
                      onClick={() => onUpdate(order.id, 'CANCELLED')}
                    >
                      Cancel
                    </button>
                  )}
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
