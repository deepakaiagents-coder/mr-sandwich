import { useEffect, useState, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { api, ProductDetail, formatPrice } from '../services/api';
import { useCart } from '../contexts/CartContext';
import { useAuth } from '../contexts/AuthContext';

export default function ProductDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { addItem } = useCart();
  const [product, setProduct] = useState<ProductDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [selections, setSelections] = useState<Record<string, string[]>>({});
  const [adding, setAdding] = useState(false);

  useEffect(() => {
    if (!id) return;
    setLoading(true);
    api.products.get(id)
      .then(({ product: p }) => {
        setProduct(p);
        const defaults: Record<string, string[]> = {};
        p.customizationGroups.forEach((g) => {
          if (g.maxSelections === 1 && g.options.length > 0) {
            defaults[g.id] = [g.options[0].id];
          } else {
            defaults[g.id] = [];
          }
        });
        setSelections(defaults);
      })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [id]);

  const unitPrice = useMemo(() => {
    if (!product) return 0;
    let extra = 0;
    product.customizationGroups.forEach((g) => {
      const selected = selections[g.id] || [];
      selected.forEach((optId) => {
        const opt = g.options.find((o) => o.id === optId);
        if (opt) extra += opt.additionalPrice;
      });
    });
    return product.basePrice + extra;
  }, [product, selections]);

  const totalPrice = unitPrice * quantity;

  const handleRadioChange = (groupId: string, optionId: string) => {
    setSelections((prev) => ({ ...prev, [groupId]: [optionId] }));
  };

  const handleCheckboxChange = (groupId: string, optionId: string, maxSelections: number) => {
    setSelections((prev) => {
      const current = prev[groupId] || [];
      if (current.includes(optionId)) {
        return { ...prev, [groupId]: current.filter((id) => id !== optionId) };
      }
      if (current.length >= maxSelections) return prev;
      return { ...prev, [groupId]: [...current, optionId] };
    });
  };

  const validateSelections = (): string | null => {
    if (!product) return null;
    for (const g of product.customizationGroups) {
      const selected = selections[g.id] || [];
      if (g.required && selected.length < g.minSelections) {
        return `Please select ${g.name}`;
      }
    }
    return null;
  };

  const handleAddToCart = async () => {
    if (!user) {
      navigate('/login');
      return;
    }
    const validationError = validateSelections();
    if (validationError) {
      alert(validationError);
      return;
    }
    const optionIds = Object.values(selections).flat();
    setAdding(true);
    try {
      await addItem(product!.id, quantity, optionIds);
      navigate('/cart');
    } catch (e) {
      alert(e instanceof Error ? e.message : 'Failed to add to cart');
    } finally {
      setAdding(false);
    }
  };

  if (loading) {
    return <div className="loading"><div className="spinner" /></div>;
  }

  if (error || !product) {
    return (
      <div className="container page">
        <div className="alert alert-error">{error || 'Product not found'}</div>
        <button className="btn btn-outline" onClick={() => navigate('/menu')}>Back to Menu</button>
      </div>
    );
  }

  return (
    <div className="container page" style={{ paddingBottom: 120 }}>
      <div className="product-detail-grid">
        <div className="product-detail-image">
          {product.image ? (
            <img src={product.image} alt={product.name} />
          ) : (
            <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '5rem' }}>🥪</div>
          )}
        </div>

        <div>
          <div style={{ display: 'flex', gap: 8, marginBottom: 12 }}>
            <span className={`badge ${product.isVegetarian ? 'badge-veg' : 'badge-nonveg'}`}>
              {product.isVegetarian ? 'VEG' : 'NON-VEG'}
            </span>
            {product.isBestseller && <span className="badge badge-bestseller">Bestseller</span>}
          </div>

          <h1 className="page-title">{product.name}</h1>
          <p className="page-subtitle">{product.description}</p>
          {product.ingredients && (
            <p style={{ color: 'var(--text-muted)', marginBottom: 24, fontSize: '0.9rem' }}>
              <strong>Ingredients:</strong> {product.ingredients}
            </p>
          )}

          {product.customizationGroups.map((group) => (
            <div key={group.id} className="customization-group">
              <div className="customization-group-title">
                {group.name}
                {group.required && <span> · Required</span>}
                {group.maxSelections > 1 && <span> · Select up to {group.maxSelections}</span>}
              </div>
              <div className="customization-options">
                {group.options.map((option) => {
                  const selected = (selections[group.id] || []).includes(option.id);
                  const isRadio = group.maxSelections === 1;

                  return (
                    <label
                      key={option.id}
                      className={`customization-option ${selected ? 'selected' : ''}`}
                    >
                      <input
                        type={isRadio ? 'radio' : 'checkbox'}
                        name={group.id}
                        checked={selected}
                        onChange={() =>
                          isRadio
                            ? handleRadioChange(group.id, option.id)
                            : handleCheckboxChange(group.id, option.id, group.maxSelections)
                        }
                      />
                      <span>{option.name}</span>
                      {option.additionalPrice > 0 && (
                        <span className="option-price">+{formatPrice(option.additionalPrice)}</span>
                      )}
                    </label>
                  );
                })}
              </div>
            </div>
          ))}

          <div className="sticky-footer">
            <div>
              <div className="qty-control">
                <button className="qty-btn" onClick={() => setQuantity((q) => Math.max(1, q - 1))}>−</button>
                <span className="qty-value">{quantity}</span>
                <button className="qty-btn" onClick={() => setQuantity((q) => q + 1)}>+</button>
              </div>
            </div>
            <button className="btn btn-primary" onClick={handleAddToCart} disabled={adding}>
              Add to Cart · {formatPrice(totalPrice)}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
