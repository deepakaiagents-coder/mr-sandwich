import { useEffect, useState } from 'react';
import { api, formatPrice } from '../../services/api';

interface AnalyticsData {
  revenue: number;
  totalOrders: number;
  avgOrderValue: number;
  cancellationRate: number;
  daily: Array<{ date: string; revenue: number; orders: number }>;
}

export default function AdminAnalytics() {
  const [data, setData] = useState<AnalyticsData | null>(null);
  const [days, setDays] = useState(30);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    setLoading(true);
    api.admin.analytics(days)
      .then((res) => setData(res as AnalyticsData))
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [days]);

  const maxRevenue = data?.daily.reduce((max, d) => Math.max(max, d.revenue), 0) || 1;

  return (
    <>
      <div style={{ display: 'flex', gap: 12, marginBottom: 24 }}>
        {[7, 14, 30, 90].map((d) => (
          <button key={d} className={`filter-pill ${days === d ? 'active' : ''}`} onClick={() => setDays(d)}>
            Last {d} days
          </button>
        ))}
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      {loading ? (
        <div className="loading"><div className="spinner" /></div>
      ) : data ? (
        <>
          <div className="stats-grid">
            <div className="stat-card">
              <div className="stat-value">{formatPrice(data.revenue)}</div>
              <div className="stat-label">Total Revenue</div>
            </div>
            <div className="stat-card">
              <div className="stat-value">{data.totalOrders}</div>
              <div className="stat-label">Total Orders</div>
            </div>
            <div className="stat-card">
              <div className="stat-value">{formatPrice(data.avgOrderValue)}</div>
              <div className="stat-label">Avg Order Value</div>
            </div>
            <div className="stat-card">
              <div className="stat-value">{data.cancellationRate.toFixed(1)}%</div>
              <div className="stat-label">Cancellation Rate</div>
            </div>
          </div>

          <div className="card">
            <div className="card-header">Daily Revenue</div>
            <div className="card-body">
              {data.daily.length === 0 ? (
                <div className="empty-state" style={{ padding: 24 }}>No data for this period</div>
              ) : (
                <div className="chart-bars">
                  {data.daily.slice(-14).map((day) => (
                    <div key={day.date} className="chart-bar-wrap">
                      <div
                        className="chart-bar"
                        style={{ height: `${Math.max(4, (day.revenue / maxRevenue) * 180)}px` }}
                        title={`${day.date}: ${formatPrice(day.revenue)} (${day.orders} orders)`}
                      />
                      <div className="chart-label">{day.date.slice(5)}</div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="card" style={{ marginTop: 24 }}>
            <div className="card-header">Daily Breakdown</div>
            <div className="table-wrap">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Orders</th>
                    <th>Revenue</th>
                  </tr>
                </thead>
                <tbody>
                  {[...data.daily].reverse().slice(0, 14).map((day) => (
                    <tr key={day.date}>
                      <td>{day.date}</td>
                      <td>{day.orders}</td>
                      <td>{formatPrice(day.revenue)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      ) : null}
    </>
  );
}
