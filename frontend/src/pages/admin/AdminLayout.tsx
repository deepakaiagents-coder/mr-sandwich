import { useState } from 'react';
import { Outlet, NavLink, Link } from 'react-router-dom';
import {
  LayoutDashboard, ShoppingBag, Package, FolderOpen, Users,
  Ticket, BarChart3, Settings, Menu, ArrowLeft,
} from 'lucide-react';

const navItems = [
  { to: '/admin', end: true, icon: LayoutDashboard, label: 'Dashboard' },
  { to: '/admin/orders', icon: ShoppingBag, label: 'Orders' },
  { to: '/admin/products', icon: Package, label: 'Products' },
  { to: '/admin/categories', icon: FolderOpen, label: 'Categories' },
  { to: '/admin/customers', icon: Users, label: 'Customers' },
  { to: '/admin/coupons', icon: Ticket, label: 'Coupons' },
  { to: '/admin/analytics', icon: BarChart3, label: 'Analytics' },
  { to: '/admin/settings', icon: Settings, label: 'Settings' },
];

export default function AdminLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <div className="admin-layout">
      <aside className={`admin-sidebar ${sidebarOpen ? 'open' : ''}`}>
        <div className="admin-sidebar-logo">MR. SANDWICH Admin</div>
        <nav className="admin-nav">
          {navItems.map(({ to, end, icon: Icon, label }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              onClick={() => setSidebarOpen(false)}
              className={({ isActive }) => isActive ? 'active' : ''}
            >
              <Icon size={18} /> {label}
            </NavLink>
          ))}
          <Link to="/" style={{ marginTop: 24 }}>
            <ArrowLeft size={18} /> Back to Store
          </Link>
        </nav>
      </aside>

      <div className="admin-main">
        <div className="admin-header">
          <button className="btn-icon" onClick={() => setSidebarOpen(!sidebarOpen)} style={{ display: 'block' }}>
            <Menu size={24} />
          </button>
          <h1 style={{ fontSize: '1.25rem' }}>Admin Panel</h1>
          <div />
        </div>
        <Outlet />
      </div>
    </div>
  );
}
