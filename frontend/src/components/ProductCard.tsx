import { Link } from 'react-router-dom';
import { Heart, Plus } from 'lucide-react';
import { Product, formatPrice } from '../services/api';

interface ProductCardProps {
  product: Product;
  isFavorite?: boolean;
  onToggleFavorite?: (productId: string) => void;
  onAdd?: (productId: string) => void;
  showAddButton?: boolean;
}

export default function ProductCard({
  product,
  isFavorite = false,
  onToggleFavorite,
  onAdd,
  showAddButton = true,
}: ProductCardProps) {
  const handleFavorite = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    onToggleFavorite?.(product.id);
  };

  const handleAdd = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    onAdd?.(product.id);
  };

  return (
    <Link to={`/product/${product.id}`} className="product-card">
      <div className="product-card-image">
        {product.image ? (
          <img src={product.image} alt={product.name} loading="lazy" />
        ) : (
          <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '3rem' }}>🥪</div>
        )}
        <div className="product-card-badges">
          <span className={`badge ${product.isVegetarian ? 'badge-veg' : 'badge-nonveg'}`}>
            {product.isVegetarian ? 'VEG' : 'NON-VEG'}
          </span>
          {product.isBestseller && <span className="badge badge-bestseller">Bestseller</span>}
          {product.isNew && <span className="badge badge-new">New</span>}
        </div>
        {onToggleFavorite && (
          <button
            className={`product-card-favorite ${isFavorite ? 'active' : ''}`}
            onClick={handleFavorite}
            aria-label={isFavorite ? 'Remove from favorites' : 'Add to favorites'}
          >
            <Heart size={16} fill={isFavorite ? 'currentColor' : 'none'} />
          </button>
        )}
      </div>
      <div className="product-card-body">
        <h3 className="product-card-name">{product.name}</h3>
        <div className="product-card-footer">
          <span className="product-card-price">{formatPrice(product.basePrice)}</span>
          {showAddButton && onAdd && (
            <button className="btn btn-primary btn-sm" onClick={handleAdd}>
              <Plus size={16} /> Add
            </button>
          )}
        </div>
      </div>
    </Link>
  );
}
