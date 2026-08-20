import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, formatPrice } from '../../services/api';

interface DashboardData {
  stats: {
    todayOrders: number;
    todaySales: number;
    pendingOrders: number;
    preparingOrders: number;
    completedOrders: number;
    cancelledOrders: number;
    totalCustomers: number;
    avgOrderValue: number;
  };
  recentOrders: Array<{
    id: string;
    orderNumber: string;
    total: number;
    orderStatus: string;
    createdAt: string;
    user: { name: string };
  }>;
  bestSellers: Array<{
    id: string;
    name: string;
    image?: string;
    quantity: number;
  }>;
}

export default function Dashboard() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    api.admin.dashboard()
      .then((res) => setData(res as DashboardData))
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="loading"><div className="spinner" /></div>;
  if (error) return <div className="alert alert-error">{error}</div>;
  if (!data) return null;

  const { stats, recentOrders, bestSellers } = data;

  return (
    <>
      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-value">{stats.todayOrders}</div>
          <div className="stat-label">Today's Orders</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{formatPrice(stats.todaySales)}</div>
          <div className="stat-label">Today's Sales</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{stats.pendingOrders}</div>
          <div className="stat-label">Pending</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{stats.preparingOrders}</div>
          <div className="stat-label">Preparing</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{stats.completedOrders}</div>
          <div className="stat-label">Delivered Today</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{stats.totalCustomers}</div>
          <div className="stat-label">Total Customers</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{formatPrice(stats.avgOrderValue)}</div>
          <div className="stat-label">Avg Order Value</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{stats.cancelledOrders}</div>
          <div className="stat-label">Cancelled Today</div>
        </div>
      </div>

      <div style={{ display: 'grid', gap: 24, gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))' }}>
        <div className="card">
          <div className="card-header">Recent Orders</div>
          {recentOrders.length === 0 ? (
            <div className="empty-state" style={{ padding: 24 }}>No orders yet</div>
          ) : (
            <div className="table-wrap">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Order</th>
                    <th>Customer</th>
                    <th>Total</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {recentOrders.map((order) => (
                    <tr key={order.id}>
                      <td><Link to="/admin/orders">#{order.orderNumber}</Link></td>
                      <td>{order.user.name}</td>
                      <td>{formatPrice(order.total)}</td>
                      <td><span className={`badge badge-status status-${order.orderStatus}`}>{order.orderStatus}</span></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="card">
          <div className="card-header">Best Sellers</div>
          {bestSellers.length === 0 ? (
            <div className="empty-state" style={{ padding: 24 }}>No data yet</div>
          ) : (
            <div className="card-body">
              {bestSellers.map((item) => (
                <div key={item.id} style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 12 }}>
                  {item.image ? (
                    <img src={item.image} alt={item.name} style={{ width: 40, height: 40, borderRadius: 8, objectFit: 'cover' }} />
                  ) : (
                    <div style={{ width: 40, height: 40, borderRadius: 8, background: 'var(--border)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>🥪</div>
                  )}
                  <div style={{ flex: 1 }}>
                    <div style={{ fontWeight: 600 }}>{item.name}</div>
                    <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>{item.quantity} sold</div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </>
  );
}
