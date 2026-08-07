import React, { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import api from '../utils/api';
import { MapPin, Phone, Home, CreditCard, ShieldCheck, Check, Plus, AlertCircle, Sparkles, Trash2 } from 'lucide-react';

const Checkout = () => {
  const { user, addAddress, removeAddress, fetchCurrentUser } = useAuth();
  const { cart, clearCart } = useCart();
  const location = useLocation();
  const navigate = useNavigate();

  const usePoints = location.state?.usePoints || false;

  const [selectedAddressId, setSelectedAddressId] = useState(null);
  const [paymentMethod, setPaymentMethod] = useState('cod');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Address modal state
  const [showAddressModal, setShowAddressModal] = useState(false);
  const [phone, setPhone] = useState('');
  const [addressLine1, setAddressLine1] = useState('');
  const [addressLine2, setAddressLine2] = useState('');
  const [city, setCity] = useState('');
  const [state, setState] = useState('');
  const [country, setCountry] = useState('India');
  const [pincode, setPincode] = useState('');
  const [loadingAddress, setLoadingAddress] = useState(false);

  // Razorpay Simulation Modal State
  const [showRazorpayModal, setShowRazorpayModal] = useState(false);
  const [razorpayOrderId, setRazorpayOrderId] = useState('');
  const [razorpayAmount, setRazorpayAmount] = useState(0);

  useEffect(() => {
    if (!user) {
      navigate('/auth');
      return;
    }
    // Select first address if available
    const addresses = user.Address || [];
    if (addresses.length > 0) {
      setSelectedAddressId(addresses[0].id);
    }
  }, [user]);

  const cartItems = cart?.items || [];
  if (cartItems.length === 0) {
    return (
      <div className="container" style={{ padding: '60px', textAlign: 'center' }}>
        <h3>Your cart is empty. Please add items before checking out.</h3>
        <button className="btn btn-primary" style={{ marginTop: '20px' }} onClick={() => navigate('/')}>
          Go to Shop
        </button>
      </div>
    );
  }

  // Cost calculation
  const subTotal = cartItems.reduce((acc, item) => {
    const price = Number(item.product?.price) || 0;
    return acc + price * item.quantity;
  }, 0);

  const getPointsDiscount = (points) => {
    if (points >= 3000) return 18;
    if (points >= 2000) return 15;
    if (points >= 1000) return 10;
    return 0;
  };

  const discountPercent = getPointsDiscount(user?.loyaltyPoints || 0);
  const discountAmount = usePoints ? (subTotal * discountPercent) / 100 : 0;
  const shippingFee = subTotal > 0 ? 50 : 0;
  const finalTotal = subTotal - discountAmount + shippingFee;

  const handleAddAddressSubmit = async (e) => {
    e.preventDefault();
    setLoadingAddress(true);
    const result = await addAddress({
      phone,
      addressLine1,
      addressLine2,
      city,
      state,
      country,
      pincode,
    });
    setLoadingAddress(false);
    if (result.success) {
      setShowAddressModal(false);
      // Reset form
      setPhone('');
      setAddressLine1('');
      setAddressLine2('');
      setCity('');
      setState('');
      setPincode('');
      // Reload user details for addresses
      await fetchCurrentUser();
    }
  };

  const handleRemoveAddress = async (e, addressId) => {
    e.stopPropagation();
    if (window.confirm('Are you sure you want to delete this address?')) {
      await removeAddress(addressId);
      if (selectedAddressId === addressId) {
        setSelectedAddressId(null);
      }
    }
  };

  const placeOrder = async (payId = null, rzpOrdId = null) => {
    setIsSubmitting(true);
    try {
      const orderPayload = {
        shippingAddressId: selectedAddressId,
        paymentMethod,
        usePoints,
      };

      if (paymentMethod === 'online') {
        orderPayload.razorpay_payment_id = payId || `pay_mock_${Date.now()}`;
        orderPayload.razorpay_order_id = rzpOrdId || `order_mock_${Date.now()}`;
      }

      const response = await api.post('/order/create', orderPayload);
      if (response.data && !response.data.error) {
        // Success
        await clearCart();
        await fetchCurrentUser(); // Refresh user points
        navigate('/orders');
      } else {
        alert(response.data.message || 'Failed to place order');
      }
    } catch (error) {
      console.error(error);
      alert(error.response?.data?.message || 'Error placing order');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCheckoutSubmit = async () => {
    if (!selectedAddressId) {
      alert('Please select or add a shipping address.');
      return;
    }

    if (paymentMethod === 'cod') {
      await placeOrder();
    } else {
      // Online payment flow
      setIsSubmitting(true);
      try {
        const response = await api.post('/payment/create-order', { amount: finalTotal });
        if (response.status === 200) {
          setRazorpayOrderId(response.data.orderId);
          setRazorpayAmount(response.data.amount / 100);
          setShowRazorpayModal(true);
        }
      } catch (error) {
        console.error('Error creating payment order', error);
        // Fallback simulation even if Razorpay API fails
        setRazorpayOrderId(`order_fallback_${Date.now()}`);
        setRazorpayAmount(finalTotal);
        setShowRazorpayModal(true);
      } finally {
        setIsSubmitting(false);
      }
    }
  };

  const handleSimulatedPaymentSuccess = () => {
    setShowRazorpayModal(false);
    const mockPaymentId = `pay_mock_${Date.now()}`;
    placeOrder(mockPaymentId, razorpayOrderId);
  };

  const addresses = user?.Address || [];

  return (
    <div className="container">
      <h1>Checkout</h1>
      <p style={{ marginBottom: '32px' }}>Complete your transaction safely and quickly.</p>

      <div className="cart-grid">
        {/* Left Side: Address and Payment Method */}
        <div>
          {/* Shipping Address */}
          <div className="card" style={{ marginBottom: '30px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
              <h2 style={{ margin: 0, fontSize: '1.4rem' }}>Shipping Address</h2>
              <button className="btn btn-secondary btn-sm" onClick={() => setShowAddressModal(true)}>
                <Plus size={14} /> Add New Address
              </button>
            </div>

            {addresses.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '24px', border: '1px dashed var(--border)', borderRadius: 'var(--radius-md)' }}>
                <AlertCircle style={{ color: 'var(--warning)', marginBottom: '8px' }} />
                <p>No shipping address found. Please add one to continue.</p>
              </div>
            ) : (
              <div className="address-card-grid">
                {addresses.map((addr) => (
                  <div
                    key={addr.id}
                    className={`address-item-card ${selectedAddressId === addr.id ? 'selected' : ''}`}
                    onClick={() => setSelectedAddressId(addr.id)}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '8px' }}>
                      <span style={{ fontWeight: 600, display: 'flex', alignItems: 'center', gap: '6px', color: 'white' }}>
                        <Home size={16} /> Address
                      </span>
                      {selectedAddressId === addr.id && <span style={{ color: 'var(--primary)' }}><Check size={16} /></span>}
                    </div>
                    <p style={{ fontSize: '0.9rem', color: 'var(--text-primary)', marginBottom: '4px' }}>
                      {addr.addressLine1}
                    </p>
                    {addr.addressLine2 && (
                      <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', marginBottom: '4px' }}>
                        {addr.addressLine2}
                      </p>
                    )}
                    <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
                      {addr.city}, {addr.state} - {addr.pincode}
                    </p>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <p style={{ fontSize: '0.85rem', color: 'var(--primary)', marginTop: '8px', display: 'flex', alignItems: 'center', gap: '4px' }}>
                        <Phone size={12} /> {addr.phone}
                      </p>
                      <button
                        onClick={(e) => handleRemoveAddress(e, addr.id)}
                        className="btn btn-sm"
                        style={{ background: 'rgba(239, 68, 68, 0.1)', color: 'var(--danger)', padding: '4px 8px', marginTop: '8px' }}
                        title="Delete Address"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Payment Method */}
          <div className="card">
            <h2 style={{ marginBottom: '16px', fontSize: '1.4rem' }}>Payment Options</h2>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <label
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '16px',
                  padding: '16px',
                  borderRadius: 'var(--radius-md)',
                  border: '1px solid var(--border)',
                  background: paymentMethod === 'cod' ? 'var(--primary-glow)' : 'var(--bg-tertiary)',
                  cursor: 'pointer',
                  borderColor: paymentMethod === 'cod' ? 'var(--primary)' : 'var(--border)',
                }}
              >
                <input
                  type="radio"
                  name="payment"
                  checked={paymentMethod === 'cod'}
                  onChange={() => setPaymentMethod('cod')}
                  style={{ accentColor: 'var(--primary)' }}
                />
                <div style={{ display: 'flex', flexDirection: 'column' }}>
                  <span style={{ fontWeight: 600, color: 'white' }}>Cash On Delivery (COD)</span>
                  <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Pay cash when the package is delivered.</span>
                </div>
              </label>

              <label
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '16px',
                  padding: '16px',
                  borderRadius: 'var(--radius-md)',
                  border: '1px solid var(--border)',
                  background: paymentMethod === 'online' ? 'var(--primary-glow)' : 'var(--bg-tertiary)',
                  cursor: 'pointer',
                  borderColor: paymentMethod === 'online' ? 'var(--primary)' : 'var(--border)',
                }}
              >
                <input
                  type="radio"
                  name="payment"
                  checked={paymentMethod === 'online'}
                  onChange={() => setPaymentMethod('online')}
                  style={{ accentColor: 'var(--primary)' }}
                />
                <div style={{ display: 'flex', flexDirection: 'column' }}>
                  <span style={{ fontWeight: 600, color: 'white', display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <CreditCard size={18} /> Online Pay (Razorpay Secure)
                  </span>
                  <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Instant checkout using cards, wallets, or UPI.</span>
                </div>
              </label>
            </div>
          </div>
        </div>

        {/* Right Side: Summary & Checkout Button */}
        <div className="cart-summary">
          <h3>Order Details</h3>
          <div style={{ maxHeight: '180px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '10px', marginBottom: '16px', paddingRight: '8px' }}>
            {cartItems.map((item) => (
              <div key={item.id} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.9rem' }}>
                <span style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: '160px' }}>
                  {item.product?.name} x {item.quantity}
                </span>
                <span>₹{(Number(item.product?.price) * item.quantity).toFixed(2)}</span>
              </div>
            ))}
          </div>

          <div className="summary-row">
            <span>Subtotal</span>
            <span>₹{subTotal.toFixed(2)}</span>
          </div>

          {usePoints && discountAmount > 0 && (
            <div className="summary-row" style={{ color: 'var(--accent)' }}>
              <span>Redemption Discount ({discountPercent}%)</span>
              <span>-₹{discountAmount.toFixed(2)}</span>
            </div>
          )}

          <div className="summary-row">
            <span>Shipping Fee</span>
            <span>₹{shippingFee.toFixed(2)}</span>
          </div>

          <div className="summary-row total">
            <span>Payable Total</span>
            <span>₹{finalTotal.toFixed(2)}</span>
          </div>

          <button
            className="btn btn-primary btn-lg"
            style={{ width: '100%', marginTop: '16px' }}
            onClick={handleCheckoutSubmit}
            disabled={isSubmitting || addresses.length === 0}
          >
            {isSubmitting ? 'Processing...' : paymentMethod === 'cod' ? 'Place COD Order' : 'Pay & Place Order'}
          </button>
        </div>
      </div>

      {/* Add Address Modal Dialog */}
      {showAddressModal && (
        <div className="modal-overlay">
          <div className="modal-content">
            <h2 className="modal-title">Add Shipping Address</h2>
            <form onSubmit={handleAddAddressSubmit}>
              <div className="form-group">
                <label className="form-label">Phone Number</label>
                <input
                  type="text"
                  className="form-control"
                  placeholder="9999999999"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label">Address Line 1</label>
                <input
                  type="text"
                  className="form-control"
                  placeholder="House No, Building, Street"
                  value={addressLine1}
                  onChange={(e) => setAddressLine1(e.target.value)}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label">Address Line 2 (Optional)</label>
                <input
                  type="text"
                  className="form-control"
                  placeholder="Locality, Landmark"
                  value={addressLine2}
                  onChange={(e) => setAddressLine2(e.target.value)}
                />
              </div>

              <div className="grid-2">
                <div className="form-group">
                  <label className="form-label">City</label>
                  <input
                    type="text"
                    className="form-control"
                    placeholder="New Delhi"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">State</label>
                  <input
                    type="text"
                    className="form-control"
                    placeholder="Delhi"
                    value={state}
                    onChange={(e) => setState(e.target.value)}
                    required
                  />
                </div>
              </div>

              <div className="grid-2">
                <div className="form-group">
                  <label className="form-label">Pincode</label>
                  <input
                    type="text"
                    className="form-control"
                    placeholder="110001"
                    value={pincode}
                    onChange={(e) => setPincode(e.target.value)}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Country</label>
                  <input
                    type="text"
                    className="form-control"
                    placeholder="India"
                    value={country}
                    onChange={(e) => setCountry(e.target.value)}
                    required
                  />
                </div>
              </div>

              <div style={{ display: 'flex', gap: '12px', marginTop: '24px' }}>
                <button type="submit" className="btn btn-primary" disabled={loadingAddress}>
                  {loadingAddress ? 'Saving...' : 'Add Address'}
                </button>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setShowAddressModal(false)}
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Razorpay Simulation Modal */}
      {showRazorpayModal && (
        <div className="modal-overlay">
          <div className="modal-content" style={{ maxWidth: '440px', padding: '0', overflow: 'hidden' }}>
            {/* Header */}
            <div style={{ background: '#0c0c16', padding: '24px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: '1px solid var(--border)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <ShieldCheck className="text-primary animate-pulse" size={24} />
                <span style={{ fontWeight: 800, letterSpacing: '0.5px', color: 'white' }}>RAZORPAY SECURE</span>
              </div>
              <span className="badge badge-success">TEST ROUTE</span>
            </div>

            {/* Content */}
            <div style={{ padding: '24px' }}>
              <div style={{ textAlign: 'center', margin: '16px 0 24px 0' }}>
                <p style={{ margin: 0, fontSize: '0.9rem', color: 'var(--text-secondary)' }}>ShopVerse Merchant checkout</p>
                <h2 style={{ fontSize: '2.5rem', fontWeight: 800, color: 'white', margin: '4px 0' }}>
                  ₹{Number(razorpayAmount).toFixed(2)}
                </h2>
                <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Order ID: {razorpayOrderId}</span>
              </div>

              <div style={{ background: 'var(--bg-tertiary)', border: '1px solid var(--border)', borderRadius: 'var(--radius-md)', padding: '16px', marginBottom: '24px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.9rem', marginBottom: '8px' }}>
                  <span>Customer Name:</span>
                  <span style={{ color: 'white', fontWeight: 600 }}>{user?.name}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.9rem', marginBottom: '8px' }}>
                  <span>Email:</span>
                  <span style={{ color: 'white', fontWeight: 600 }}>{user?.email}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.9rem' }}>
                  <span>Phone:</span>
                  <span style={{ color: 'white', fontWeight: 600 }}>{user?.phone}</span>
                </div>
              </div>

              <button
                className="btn btn-primary"
                style={{ width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', padding: '14px' }}
                onClick={handleSimulatedPaymentSuccess}
              >
                <Sparkles size={18} /> Simulate Successful Payment
              </button>
            </div>

            {/* Footer */}
            <div style={{ background: 'rgba(0,0,0,0.2)', padding: '16px', textAlign: 'center', fontSize: '0.75rem', color: 'var(--text-muted)', borderTop: '1px solid var(--border)' }}>
              This is a secure simulation for development testing.
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Checkout;
