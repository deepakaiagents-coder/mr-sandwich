import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, Product } from '../services/api';
import ProductCard from '../components/ProductCard';

export default function Favorites() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadFavorites = () => {
    setLoading(true);
    api.favorites.list()
      .then((res) => setProducts(res.favorites.map((f) => f.product)))
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadFavorites();
  }, []);

  const handleToggleFavorite = async (productId: string) => {
    try {
      await api.favorites.remove(productId);
      setProducts((prev) => prev.filter((p) => p.id !== productId));
    } catch (e) {
      alert(e instanceof Error ? e.message : 'Failed to remove favorite');
    }
  };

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
      <h1 className="page-title">Favorites</h1>
      <p className="page-subtitle">Your saved sandwiches</p>

      {products.length === 0 ? (
        <div className="empty-state">
          <h3>No favorites yet</h3>
          <p>Tap the heart icon on any product to save it here.</p>
          <Link to="/menu" className="btn btn-primary" style={{ marginTop: 16 }}>Browse Menu</Link>
        </div>
      ) : (
        <div className="product-grid">
          {products.map((product) => (
            <ProductCard
              key={product.id}
              product={product}
              isFavorite
              onToggleFavorite={handleToggleFavorite}
            />
          ))}
        </div>
      )}
    </div>
  );
}
