import { useEffect, useState } from 'react';
import { api, formatPrice } from '../../services/api';

interface Customer {
  id: string;
  name: string;
  email: string;
  phone?: string;
  status: string;
  createdAt: string;
  _count: { orders: number };
  orders: Array<{ total: number; createdAt: string }>;
}

export default function AdminCustomers() {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    setLoading(true);
    api.admin.customers(page)
      .then((res) => {
        const data = res as { customers: Customer[]; total: number };
        setCustomers(data.customers);
        setTotal(data.total);
      })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [page]);

  const totalPages = Math.ceil(total / 20);

  return (
    <>
      {error && <div className="alert alert-error">{error}</div>}

      {loading ? (
        <div className="loading"><div className="spinner" /></div>
      ) : customers.length === 0 ? (
        <div className="empty-state"><h3>No customers yet</h3></div>
      ) : (
        <>
          <div className="table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Phone</th>
                  <th>Orders</th>
                  <th>Last Order</th>
                  <th>Status</th>
                  <th>Joined</th>
                </tr>
              </thead>
              <tbody>
                {customers.map((c) => (
                  <tr key={c.id}>
                    <td style={{ fontWeight: 600 }}>{c.name}</td>
                    <td>{c.email}</td>
                    <td>{c.phone || '—'}</td>
                    <td>{c._count.orders}</td>
                    <td>
                      {c.orders[0]
                        ? `${formatPrice(c.orders[0].total)} · ${new Date(c.orders[0].createdAt).toLocaleDateString('en-IN')}`
                        : '—'}
                    </td>
                    <td><span className="badge badge-status">{c.status}</span></td>
                    <td style={{ fontSize: '0.85rem' }}>{new Date(c.createdAt).toLocaleDateString('en-IN')}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {totalPages > 1 && (
            <div style={{ display: 'flex', justifyContent: 'center', gap: 12, marginTop: 24 }}>
              <button className="btn btn-outline btn-sm" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</button>
              <span style={{ alignSelf: 'center' }}>Page {page} of {totalPages}</span>
              <button className="btn btn-outline btn-sm" disabled={page >= totalPages} onClick={() => setPage(page + 1)}>Next</button>
            </div>
          )}
        </>
      )}
    </>
  );
}
