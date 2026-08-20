import { useEffect, useState } from 'react';
import { api, Coupon } from '../services/api';

export default function Offers() {
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    api.orders.coupons()
      .then((res) => setCoupons(res.coupons))
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  const copyCode = (code: string) => {
    navigator.clipboard.writeText(code);
    alert(`Copied ${code} to clipboard!`);
  };

  if (loading) {
    return <div className="loading"><div className="spinner" /></div>;
  }

  return (
    <div className="container page">
      <h1 className="page-title">Offers & Coupons</h1>
      <p className="page-subtitle">Save on your next order</p>

      {error && <div className="alert alert-error">{error}</div>}

      {coupons.length === 0 ? (
        <div className="empty-state">
          <h3>No active offers</h3>
          <p>Check back soon for new deals!</p>
        </div>
      ) : (
        coupons.map((coupon) => (
          <div key={coupon.id} className="offer-card">
            <div>
              {coupon.type === 'PERCENTAGE'
                ? `${coupon.value}% OFF`
                : `₹${coupon.value} OFF`}
            </div>
            <div className="offer-code">{coupon.code}</div>
            <div className="offer-details">
              {coupon.minimumOrder > 0 && `Min order: ₹${coupon.minimumOrder}`}
              {coupon.maximumDiscount && ` · Max discount: ₹${coupon.maximumDiscount}`}
              {coupon.isFirstOrder && ' · First order only'}
            </div>
            <button className="btn btn-sm" style={{ marginTop: 12, background: 'rgba(255,255,255,0.2)', color: 'white' }} onClick={() => copyCode(coupon.code)}>
              Copy Code
            </button>
          </div>
        ))
      )}
    </div>
  );
}
