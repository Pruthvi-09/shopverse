import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import { Trash2, ShoppingCart, HeartOff, ArrowLeft } from 'lucide-react';

const Wishlist = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { wishlist, removeFromWishlist, moveToCart } = useCart();

  if (!user) {
    navigate('/auth');
    return null;
  }

  return (
    <div className="container">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px', flexWrap: 'wrap', gap: '16px' }}>
        <div>
          <button className="btn btn-secondary btn-sm" onClick={() => navigate('/')} style={{ marginBottom: '12px' }}>
            <ArrowLeft size={14} /> Back to Catalog
          </button>
          <h1>Your Saved Wishlist</h1>
          <p style={{ margin: 0 }}>Review items you saved for later</p>
        </div>
      </div>

      {wishlist.length === 0 ? (
        <div className="card" style={{ padding: '60px', textAlign: 'center' }}>
          <HeartOff size={48} style={{ color: 'var(--text-muted)', marginBottom: '16px' }} />
          <h3>Your wishlist is currently empty.</h3>
          <p style={{ margin: '8px 0 20px 0' }}>Explore our home page to add products you like!</p>
          <button className="btn btn-primary" onClick={() => navigate('/')}>Explore Products</button>
        </div>
      ) : (
        <div className="product-grid">
          {wishlist.map((item) => {
            const prod = item.product;
            if (!prod) return null;
            
            const imgArray = prod.images ? (typeof prod.images === 'string' ? JSON.parse(prod.images) : prod.images) : [];
            const firstImg = imgArray.length > 0 ? `http://localhost:3000/uploads/${imgArray[0]}` : 'https://placehold.co/300x300?text=No+Image';

            return (
              <div key={item.id} className="card product-card">
                <div className="product-image-wrapper" onClick={() => navigate(`/product/${prod.id}`)} style={{ cursor: 'pointer' }}>
                  <img src={firstImg} alt={prod.name} />
                </div>
                <span className="product-brand">{prod.brand}</span>
                <h3 className="product-title" onClick={() => navigate(`/product/${prod.id}`)} style={{ cursor: 'pointer' }}>{prod.name}</h3>
                <div className="product-price-row" style={{ marginTop: 'auto' }}>
                  <span className="product-price">₹{Number(prod.price).toFixed(2)}</span>
                  <div style={{ display: 'flex', gap: '8px' }}>
                    <button
                      className="btn btn-secondary btn-sm"
                      onClick={() => removeFromWishlist(item.id)}
                      title="Remove"
                      style={{ padding: '8px' }}
                    >
                      <Trash2 size={16} className="text-danger" />
                    </button>
                    <button
                      className="btn btn-primary btn-sm"
                      disabled={prod.stock === 0}
                      onClick={() => moveToCart(item.id)}
                      style={{ padding: '8px 12px' }}
                    >
                      <ShoppingCart size={14} />
                      {prod.stock === 0 ? 'Sold Out' : 'Move'}
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default Wishlist;
