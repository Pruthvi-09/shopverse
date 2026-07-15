import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import { Trash2, ShoppingBag, Plus, Minus, ArrowLeft, ArrowRight, ShieldCheck } from 'lucide-react';

const Cart = () => {
  const { user } = useAuth();
  const { cart, updateCartItemQuantity, removeCartItem, clearCart } = useCart();
  const [usePoints, setUsePoints] = useState(false);
  const navigate = useNavigate();

  if (!user) {
    navigate('/auth');
    return null;
  }

  const cartItems = cart?.items || [];

  // Calculation helpers
  const subTotal = cartItems.reduce((acc, item) => {
    const price = Number(item.product?.price) || 0;
    return acc + price * item.quantity;
  }, 0);

  const getPointsDiscount = (points) => {
    if (points >= 3000) return { percent: 18, pointsToUse: 3000 };
    if (points >= 2000) return { percent: 15, pointsToUse: 2000 };
    if (points >= 1000) return { percent: 10, pointsToUse: 1000 };
    return { percent: 0, pointsToUse: 0 };
  };

  const loyaltyPoints = user.loyaltyPoints || 0;
  const { percent: discountPercent, pointsToUse } = getPointsDiscount(loyaltyPoints);
  const discountAmount = usePoints ? (subTotal * discountPercent) / 100 : 0;
  const shippingFee = subTotal > 0 ? 50 : 0;
  const finalTotal = subTotal - discountAmount + shippingFee;

  const handleCheckout = () => {
    navigate('/checkout', { state: { usePoints } });
  };

  return (
    <div className="container">
      <div style={{ marginBottom: '24px' }}>
        <button className="btn btn-secondary btn-sm" onClick={() => navigate('/')} style={{ marginBottom: '12px' }}>
          <ArrowLeft size={14} /> Back to Shop
        </button>
        <h1>Your Shopping Cart</h1>
        <p style={{ margin: 0 }}>Review items before checking out</p>
      </div>

      {cartItems.length === 0 ? (
        <div className="card" style={{ padding: '60px', textAlign: 'center' }}>
          <ShoppingBag size={48} style={{ color: 'var(--text-muted)', marginBottom: '16px' }} />
          <h3>Your cart is empty.</h3>
          <p style={{ margin: '8px 0 20px 0' }}>Looks like you haven't added anything to your cart yet.</p>
          <Link to="/" className="btn btn-primary">Start Shopping</Link>
        </div>
      ) : (
        <div className="cart-grid">
          {/* Items List */}
          <div className="cart-items-list">
            {cartItems.map((item) => {
              const prod = item.product;
              if (!prod) return null;
              
              const imgArray = prod.images ? (typeof prod.images === 'string' ? JSON.parse(prod.images) : prod.images) : [];
              const firstImg = imgArray.length > 0 ? `http://localhost:3000/uploads/${imgArray[0]}` : 'https://placehold.co/100x100?text=No+Image';

              return (
                <div key={item.id} className="card cart-item">
                  <img src={firstImg} alt={prod.name} className="cart-item-img" />
                  <div>
                    <span style={{ fontSize: '0.8rem', color: 'var(--primary)', fontWeight: 600 }}>{prod.brand}</span>
                    <h3 style={{ fontSize: '1.05rem', margin: '4px 0' }}>{prod.name}</h3>
                    <span style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>Price: ₹{Number(prod.price).toFixed(2)}</span>
                  </div>

                  <div className="cart-item-qty">
                    <button
                      className="qty-btn"
                      onClick={() => updateCartItemQuantity(item.id, item.quantity - 1)}
                      disabled={item.quantity <= 1}
                    >
                      <Minus size={12} />
                    </button>
                    <span style={{ fontWeight: 600, width: '20px', textAlign: 'center' }}>{item.quantity}</span>
                    <button
                      className="qty-btn"
                      onClick={() => updateCartItemQuantity(item.id, item.quantity + 1)}
                      disabled={item.quantity >= prod.stock}
                    >
                      <Plus size={12} />
                    </button>
                  </div>

                  <div style={{ fontWeight: 700, color: 'white', textAlign: 'right' }}>
                    ₹{(Number(prod.price) * item.quantity).toFixed(2)}
                  </div>

                  <button
                    className="btn btn-secondary btn-sm"
                    style={{ padding: '8px' }}
                    onClick={() => removeCartItem(item.id)}
                  >
                    <Trash2 size={16} className="text-danger" />
                  </button>
                </div>
              );
            })}

            <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '12px' }}>
              <button className="btn btn-secondary btn-sm" onClick={clearCart}>
                Clear Shopping Cart
              </button>
            </div>
          </div>

          {/* Cart Summary */}
          <div className="cart-summary">
            <h3>Order Summary</h3>
            
            <div className="summary-row">
              <span>Subtotal</span>
              <span>₹{subTotal.toFixed(2)}</span>
            </div>

            {/* Loyalty Points Widget */}
            <div className="points-widget">
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <ShieldCheck size={18} className="text-accent" />
                <span className="points-balance">{loyaltyPoints} ShopVerse Points</span>
              </div>
              {loyaltyPoints >= 1000 ? (
                <div style={{ marginTop: '8px' }}>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}>
                    <input
                      type="checkbox"
                      checked={usePoints}
                      onChange={(e) => setUsePoints(e.target.checked)}
                      style={{ accentColor: 'var(--accent)' }}
                    />
                    <span style={{ fontSize: '0.9rem', color: 'white', fontWeight: 500 }}>
                      Redeem {pointsToUse} points for a {discountPercent}% discount
                    </span>
                  </label>
                </div>
              ) : (
                <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', margin: '4px 0 0 0' }}>
                  Unlocks a 10% discount at 1,000 points. (Earn points on orders &gt;= ₹200)
                </p>
              )}
            </div>

            {usePoints && discountAmount > 0 && (
              <div className="summary-row" style={{ color: 'var(--accent)' }}>
                <span>Points Discount ({discountPercent}%)</span>
                <span>-₹{discountAmount.toFixed(2)}</span>
              </div>
            )}

            <div className="summary-row">
              <span>Shipping Fee</span>
              <span>₹{shippingFee.toFixed(2)}</span>
            </div>

            <div className="summary-row total">
              <span>Total amount</span>
              <span>₹{finalTotal.toFixed(2)}</span>
            </div>

            {subTotal >= 200 && (
              <div style={{ background: 'var(--success-glow)', border: '1px solid rgba(16,185,129,0.2)', padding: '10px', borderRadius: 'var(--radius-md)', textAlign: 'center', fontSize: '0.85rem', color: 'var(--success)', fontWeight: 600 }}>
                🎉 You will earn 200 Loyalty Points on this purchase!
              </div>
            )}

            <button
              className="btn btn-primary btn-lg"
              style={{ width: '100%', marginTop: '16px' }}
              onClick={handleCheckout}
            >
              Proceed to Checkout
              <ArrowRight size={18} />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default Cart;
