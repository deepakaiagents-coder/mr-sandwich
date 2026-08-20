import { Outlet, Link, NavLink, useNavigate } from 'react-router-dom';
import { Home, UtensilsCrossed, Heart, ClipboardList, User, ShoppingCart } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useCart } from '../contexts/CartContext';

export default function Layout() {
  const { user, isAdmin } = useAuth();
  const { count } = useCart();
  const navigate = useNavigate();

  const navClass = ({ isActive }: { isActive: boolean }) => isActive ? 'active' : '';

  return (
    <>
      <header className="header">
        <div className="container header-inner">
          <Link to="/" className="logo">
            MR. <span>SANDWICH</span>
          </Link>

          <nav className="nav-desktop">
            <NavLink to="/" end className={navClass}>Home</NavLink>
            <NavLink to="/menu" className={navClass}>Menu</NavLink>
            <NavLink to="/offers" className={navClass}>Offers</NavLink>
            {user && <NavLink to="/orders" className={navClass}>Orders</NavLink>}
            {isAdmin && <NavLink to="/admin" className={navClass}>Admin</NavLink>}
          </nav>

          <div className="header-actions">
            {user ? (
              <>
                <button className="btn-icon cart-badge-wrap" onClick={() => navigate('/cart')} aria-label="Cart">
                  <ShoppingCart size={22} />
                  {count > 0 && <span className="cart-badge">{count > 99 ? '99+' : count}</span>}
                </button>
                <button className="btn btn-ghost btn-sm" onClick={() => navigate('/profile')}>
                  {user.name.split(' ')[0]}
                </button>
              </>
            ) : (
              <>
                <Link to="/login" className="btn btn-ghost btn-sm">Login</Link>
                <Link to="/register" className="btn btn-primary btn-sm">Sign Up</Link>
              </>
            )}
          </div>
        </div>
      </header>

      <main>
        <Outlet />
      </main>

      <nav className="bottom-nav">
        <NavLink to="/" end className={({ isActive }) => `bottom-nav-item ${isActive ? 'active' : ''}`}>
          <Home size={22} />
          Home
        </NavLink>
        <NavLink to="/menu" className={({ isActive }) => `bottom-nav-item ${isActive ? 'active' : ''}`}>
          <UtensilsCrossed size={22} />
          Menu
        </NavLink>
        <NavLink to="/favorites" className={({ isActive }) => `bottom-nav-item ${isActive ? 'active' : ''}`}>
          <Heart size={22} />
          Favorites
        </NavLink>
        <NavLink to="/orders" className={({ isActive }) => `bottom-nav-item ${isActive ? 'active' : ''}`}>
          <ClipboardList size={22} />
          Orders
        </NavLink>
        <NavLink to={user ? '/profile' : '/login'} className={({ isActive }) => `bottom-nav-item ${isActive ? 'active' : ''}`}>
          <User size={22} />
          Profile
        </NavLink>
      </nav>
    </>
  );
}
