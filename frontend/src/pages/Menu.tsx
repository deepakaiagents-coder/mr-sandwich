import { useEffect, useState, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import { api, Product, Category } from '../services/api';
import ProductCard from '../components/ProductCard';
import { useAuth } from '../contexts/AuthContext';
import { useNavigate } from 'react-router-dom';

export default function Menu() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const { user } = useAuth();
  const navigate = useNavigate();
  const [favoriteIds, setFavoriteIds] = useState<Set<string>>(new Set());

  const search = searchParams.get('search') || '';
  const category = searchParams.get('category') || '';
  const sort = searchParams.get('sort') || 'recommended';
  const vegetarian = searchParams.get('vegetarian') === 'true';
  const bestseller = searchParams.get('bestseller') === 'true';
  const isNew = searchParams.get('isNew') === 'true';

  const loadProducts = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params: Record<string, string> = { sort, limit: '40' };
      if (search) params.search = search;
      if (category) params.category = category;
      if (vegetarian) params.vegetarian = 'true';
      if (bestseller) params.bestseller = 'true';
      if (isNew) params.isNew = 'true';

      const res = await api.products.list(params);
      setProducts(res.products);
      setTotal(res.total);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load menu');
    } finally {
      setLoading(false);
    }
  }, [search, category, sort, vegetarian, bestseller, isNew]);

  useEffect(() => {
    api.categories.list().then((r) => setCategories(r.categories)).catch(() => {});
  }, []);

  useEffect(() => {
    loadProducts();
  }, [loadProducts]);

  useEffect(() => {
    if (!user) return;
    api.favorites.list()
      .then((r) => setFavoriteIds(new Set(r.favorites.map((f) => f.product.id))))
      .catch(() => {});
  }, [user]);

  const updateParam = (key: string, value: string) => {
    const next = new URLSearchParams(searchParams);
    if (value) next.set(key, value);
    else next.delete(key);
    setSearchParams(next);
  };

  const toggleFilter = (key: string) => {
    const next = new URLSearchParams(searchParams);
    if (next.get(key) === 'true') next.delete(key);
    else next.set(key, 'true');
    setSearchParams(next);
  };

  const handleToggleFavorite = async (productId: string) => {
    if (!user) {
      navigate('/login');
      return;
    }
    try {
      if (favoriteIds.has(productId)) {
        await api.favorites.remove(productId);
        setFavoriteIds((prev) => {
          const next = new Set(prev);
          next.delete(productId);
          return next;
        });
      } else {
        await api.favorites.add(productId);
        setFavoriteIds((prev) => new Set(prev).add(productId));
      }
    } catch (e) {
      alert(e instanceof Error ? e.message : 'Failed to update favorite');
    }
  };

  const handleAdd = (productId: string) => {
    navigate(`/product/${productId}`);
  };

  return (
    <div className="container page">
      <h1 className="page-title">Menu</h1>
      <p className="page-subtitle">{total} items available</p>

      <div className="filters-bar">
        <input
          type="search"
          className="form-input search-input"
          placeholder="Search sandwiches..."
          value={search}
          onChange={(e) => updateParam('search', e.target.value)}
        />
        <select
          className="form-select"
          value={sort}
          onChange={(e) => updateParam('sort', e.target.value)}
          style={{ width: 'auto' }}
        >
          <option value="recommended">Recommended</option>
          <option value="price_asc">Price: Low to High</option>
          <option value="price_desc">Price: High to Low</option>
          <option value="newest">Newest</option>
          <option value="popular">Popular</option>
        </select>
      </div>

      {categories.length > 0 && (
        <div className="category-scroll" style={{ marginBottom: 16 }}>
          <button
            className={`category-chip ${!category ? 'active' : ''}`}
            onClick={() => updateParam('category', '')}
          >
            All
          </button>
          {categories.map((cat) => (
            <button
              key={cat.id}
              className={`category-chip ${category === cat.id ? 'active' : ''}`}
              onClick={() => updateParam('category', cat.id)}
            >
              {cat.name}
            </button>
          ))}
        </div>
      )}

      <div className="filter-toggle" style={{ marginBottom: 24 }}>
        <button className={`filter-pill ${vegetarian ? 'active' : ''}`} onClick={() => toggleFilter('vegetarian')}>
          🥬 Veg Only
        </button>
        <button className={`filter-pill ${bestseller ? 'active' : ''}`} onClick={() => toggleFilter('bestseller')}>
          ⭐ Bestsellers
        </button>
        <button className={`filter-pill ${isNew ? 'active' : ''}`} onClick={() => toggleFilter('isNew')}>
          ✨ New
        </button>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      {loading ? (
        <div className="loading"><div className="spinner" /></div>
      ) : products.length === 0 ? (
        <div className="empty-state">
          <h3>No items found</h3>
          <p>Try adjusting your filters or search term.</p>
        </div>
      ) : (
        <div className="product-grid">
          {products.map((product) => (
            <ProductCard
              key={product.id}
              product={product}
              isFavorite={favoriteIds.has(product.id)}
              onToggleFavorite={user ? handleToggleFavorite : undefined}
              onAdd={handleAdd}
            />
          ))}
        </div>
      )}
    </div>
  );
}
