import React from 'react';
import { NavLink, Outlet, Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { LayoutDashboard, ShoppingBag, FolderTree, ClipboardList, Users, Star, ArrowLeft } from 'lucide-react';

const AdminLayout = () => {
  const { user } = useAuth();
  const navigate = useNavigate();

  // Route protection
  if (!user || user.role !== 'admin') {
    return (
      <div className="container" style={{ padding: '80px', textAlign: 'center' }}>
        <h2>Unauthorized Access</h2>
        <p>You must be an administrator to access this area.</p>
        <Link to="/" className="btn btn-primary" style={{ marginTop: '20px' }}>
          Back to Storefront
        </Link>
      </div>
    );
  }

  return (
    <div className="admin-layout">
      {/* Sidebar navigation */}
      <aside className="admin-sidebar">
        <div>
          <Link to="/" style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '32px' }}>
            <span style={{ fontSize: '1.4rem', fontWeight: 800, color: 'white' }}>
              Shop<span style={{ background: 'linear-gradient(135deg, var(--primary) 0%, var(--accent) 100%)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>Verse</span> Admin
            </span>
          </Link>
          
          <nav className="admin-nav">
            <NavLink to="/admin" end className={({ isActive }) => `admin-nav-item ${isActive ? 'active' : ''}`}>
              <LayoutDashboard size={18} />
              Dashboard Overview
            </NavLink>
            <NavLink to="/admin/products" className={({ isActive }) => `admin-nav-item ${isActive ? 'active' : ''}`}>
              <ShoppingBag size={18} />
              Manage Products
            </NavLink>
            <NavLink to="/admin/categories" className={({ isActive }) => `admin-nav-item ${isActive ? 'active' : ''}`}>
              <FolderTree size={18} />
              Manage Categories
            </NavLink>
            <NavLink to="/admin/orders" className={({ isActive }) => `admin-nav-item ${isActive ? 'active' : ''}`}>
              <ClipboardList size={18} />
              Manage Orders
            </NavLink>
            <NavLink to="/admin/users" className={({ isActive }) => `admin-nav-item ${isActive ? 'active' : ''}`}>
              <Users size={18} />
              Manage Users
            </NavLink>
            <NavLink to="/admin/reviews" className={({ isActive }) => `admin-nav-item ${isActive ? 'active' : ''}`}>
              <Star size={18} />
              Manage Reviews
            </NavLink>
          </nav>
        </div>

        <div style={{ marginTop: 'auto', borderTop: '1px solid var(--border)', paddingTop: '20px' }}>
          <Link to="/" className="admin-nav-item" style={{ color: 'var(--text-secondary)' }}>
            <ArrowLeft size={18} />
            Back to Catalog
          </Link>
        </div>
      </aside>

      {/* Main panel body */}
      <main className="admin-panel">
        <Outlet />
      </main>
    </div>
  );
};

export default AdminLayout;
