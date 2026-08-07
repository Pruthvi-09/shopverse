import React from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { Home, Heart, ShoppingCart, User, LogOut, LayoutDashboard, Briefcase, Sparkles, Menu, X } from 'lucide-react';

const Navbar = () => {
  const { user, signout } = useAuth();
  const { cartCount, wishlist } = useCart();
  const navigate = useNavigate();
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  const toggleMenu = () => setIsMenuOpen(!isMenuOpen);
  const closeMenu = () => setIsMenuOpen(false);

  const handleLogout = async () => {
    await signout();
    navigate('/auth');
  };

  return (
    <nav className="navbar">
      <div className="container navbar-container">
        <Link to="/" className="brand-logo">
          <Sparkles size={24} className="brand-icon" />
          <span>Shop</span>Verse
        </Link>

        <div className={`nav-menu-wrapper ${isMenuOpen ? 'open' : ''}`}>
          <ul className="nav-menu">
            <li>
              <NavLink to="/" onClick={closeMenu} className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
                <Home size={19} />
                <span>Home</span>
              </NavLink>
            </li>

            {user && user.role !== 'admin' && (
              <>
                <li>
                  <NavLink to="/wishlist" onClick={closeMenu} className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
                    <Heart size={19} className={wishlist.length > 0 ? 'fill-current text-danger' : ''} />
                    <span>Wishlist</span>
                    {wishlist.length > 0 && <span className="nav-badge badge-danger">{wishlist.length}</span>}
                  </NavLink>
                </li>
                <li>
                  <NavLink to="/cart" onClick={closeMenu} className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
                    <ShoppingCart size={19} />
                    <span>Cart</span>
                    {cartCount > 0 && <span className="nav-badge badge-primary">{cartCount}</span>}
                  </NavLink>
                </li>
                <li>
                  <NavLink to="/orders" onClick={closeMenu} className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
                    <Briefcase size={19} />
                    <span>Orders</span>
                  </NavLink>
                </li>
              </>
            )}

            {user && (
              <>
                <li>
                  <NavLink to="/profile" onClick={closeMenu} className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
                    <User size={19} />
                    <span>Profile</span>
                  </NavLink>
                </li>
              </>
            )}

            {user && user.role === 'admin' && (
              <li>
                <NavLink to="/admin" onClick={closeMenu} className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
                  <LayoutDashboard size={19} />
                  <span>Admin Panel</span>
                </NavLink>
              </li>
            )}
          </ul>
        </div>

        <div className="nav-actions">
          {user ? (
            <div className="user-profile-pill">
              <div className="user-avatar-wrap">
                {user.profile ? (
                  <img
                    src={`http://localhost:3000/uploads/${user.profile}`}
                    alt={user.name}
                    className="user-avatar"
                    onError={(e) => {
                      e.target.onerror = null;
                      e.target.src = 'https://api.dicebear.com/7.x/adventurer/svg?seed=' + user.name;
                    }}
                  />
                ) : (
                  <img
                    src={'https://api.dicebear.com/7.x/adventurer/svg?seed=' + user.name}
                    alt={user.name}
                    className="user-avatar"
                  />
                )}
                <span className="user-name">{user.name}</span>
                {user.role === 'admin' && <span className="admin-pill-tag">admin</span>}
              </div>
              <button className="btn-logout" onClick={handleLogout} title="Log Out">
                <LogOut size={16} />
              </button>
            </div>
          ) : (
            <Link to="/auth" className="btn btn-primary btn-sm">
              Sign In
            </Link>
          )}
          
          <button className="mobile-menu-btn" onClick={toggleMenu} aria-label="Toggle Menu">
            {isMenuOpen ? <X size={24} /> : <Menu size={24} />}
          </button>
        </div>
      </div>
    </nav>
  );
};

export default Navbar;
