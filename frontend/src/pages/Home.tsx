import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { api, Product, Category, Coupon } from '../services/api';
import ProductCard from '../components/ProductCard';

export default function Home() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [bestsellers, setBestsellers] = useState<Product[]>([]);
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    Promise.all([
      api.categories.list(),
      api.products.bestsellers(),
      api.orders.coupons().catch(() => ({ coupons: [] as Coupon[] })),
    ])
      .then(([catRes, bestRes, couponRes]) => {
        setCategories(catRes.categories.slice(0, 6));
        setBestsellers(bestRes.products);
        setCoupons(couponRes.coupons.slice(0, 3));
      })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="loading">
        <div className="spinner" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="container page">
        <div className="alert alert-error">{error}</div>
      </div>
    );
  }

  return (
    <>
      <section className="hero">
        <div className="container">
          <h1>Your Favourite Sandwich. Made Fresh.</h1>
          <p>Fresh ingredients, delicious flavours and fast delivery — all in one place.</p>
          <Link to="/menu" className="btn btn-primary">
            Order Now <ArrowRight size={18} />
          </Link>
        </div>
      </section>

      <div className="container page">
        {categories.length > 0 && (
          <section className="section">
            <div className="section-header">
              <h2 className="section-title">Browse Categories</h2>
              <Link to="/menu">View All</Link>
            </div>
            <div className="category-scroll">
              {categories.map((cat) => (
                <Link key={cat.id} to={`/menu?category=${cat.id}`} className="category-chip">
                  {cat.icon || '🥪'} {cat.name}
                </Link>
              ))}
            </div>
          </section>
        )}

        {bestsellers.length > 0 && (
          <section className="section">
            <div className="section-header">
              <h2 className="section-title">Bestsellers</h2>
              <Link to="/menu?bestseller=true">View All</Link>
            </div>
            <div className="carousel">
              {bestsellers.map((product) => (
                <ProductCard key={product.id} product={product} showAddButton={false} />
              ))}
            </div>
          </section>
        )}

        {coupons.length > 0 && (
          <section className="section">
            <div className="section-header">
              <h2 className="section-title">Special Offers</h2>
              <Link to="/offers">View All</Link>
            </div>
            {coupons.map((coupon) => (
              <div key={coupon.id} className="offer-card">
                <div>Use code</div>
                <div className="offer-code">{coupon.code}</div>
                <div className="offer-details">
                  {coupon.type === 'PERCENTAGE'
                    ? `${coupon.value}% off`
                    : `₹${coupon.value} off`}
                  {coupon.minimumOrder > 0 && ` · Min order ₹${coupon.minimumOrder}`}
                </div>
              </div>
            ))}
          </section>
        )}

        {bestsellers.length === 0 && categories.length === 0 && (
          <div className="empty-state">
            <h3>Welcome to Mr. Sandwich!</h3>
            <p>Our menu is being prepared. Check back soon.</p>
            <Link to="/menu" className="btn btn-primary" style={{ marginTop: 16 }}>Browse Menu</Link>
          </div>
        )}
      </div>
    </>
  );
}
