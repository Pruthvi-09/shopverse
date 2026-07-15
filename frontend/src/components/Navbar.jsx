import React from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { Home, Heart, ShoppingCart, User, LogOut, LayoutDashboard, Briefcase } from 'lucide-react';

const Navbar = () => {
  const { user, signout } = useAuth();
  const { cartCount, wishlist } = useCart();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await signout();
    navigate('/auth');
  };

  return (
    <nav className="navbar">
      <div className="container navbar-container">
        <Link to="/" className="brand-logo">
          <span>Shop</span>Verse
        </Link>

        <ul className="nav-menu">
          <li>
            <NavLink to="/" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
              <Home size={18} />
              Home
            </NavLink>
          </li>

          {user && user.role !== 'admin' && (
            <>
              <li>
                <NavLink to="/wishlist" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
                  <Heart size={18} className={wishlist.length > 0 ? 'fill-current text-danger' : ''} />
                  Wishlist
                  {wishlist.length > 0 && <span style={{ fontSize: '0.8rem', background: 'var(--danger)', color: 'white', borderRadius: '50%', padding: '2px 6px', marginLeft: '4px' }}>{wishlist.length}</span>}
                </NavLink>
              </li>
              <li>
                <NavLink to="/cart" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
                  <ShoppingCart size={18} />
                  Cart
                  {cartCount > 0 && <span style={{ fontSize: '0.8rem', background: 'var(--primary)', color: 'white', borderRadius: '50%', padding: '2px 6px', marginLeft: '4px' }}>{cartCount}</span>}
                </NavLink>
              </li>
              <li>
                <NavLink to="/orders" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
                  <Briefcase size={18} />
                  Orders
                </NavLink>
              </li>
            </>
          )}

          {user && (
            <>
              <li>
                <NavLink to="/profile" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
                  <User size={18} />
                  Profile
                </NavLink>
              </li>
            </>
          )}

          {user && user.role === 'admin' && (
            <li>
              <NavLink to="/admin" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
                <LayoutDashboard size={18} />
                Admin Panel
              </NavLink>
            </li>
          )}
        </ul>

        <div className="nav-actions">
          {user ? (
            <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                {user.profile ? (
                  <img
                    src={`http://localhost:3000/uploads/${user.profile}`}
                    alt={user.name}
                    style={{ width: '32px', height: '32px', borderRadius: '50%', objectFit: 'cover', border: '1px solid var(--primary)' }}
                    onError={(e) => {
                      e.target.onerror = null;
                      e.target.src = 'https://api.dicebear.com/7.x/adventurer/svg?seed=' + user.name;
                    }}
                  />
                ) : (
                  <img
                    src={'https://api.dicebear.com/7.x/adventurer/svg?seed=' + user.name}
                    alt={user.name}
                    style={{ width: '32px', height: '32px', borderRadius: '50%', objectFit: 'cover' }}
                  />
                )}
                <span style={{ fontSize: '0.9rem', fontWeight: 600 }}>{user.name}</span>
              </div>
              <button className="btn btn-secondary btn-sm" onClick={handleLogout} title="Log Out">
                <LogOut size={16} />
              </button>
            </div>
          ) : (
            <Link to="/auth" className="btn btn-primary btn-sm">
              Sign In
            </Link>
          )}
        </div>
      </div>
    </nav>
  );
};

export default Navbar;
