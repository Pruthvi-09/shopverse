import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../utils/api';
import { Package, ShieldAlert, CheckCircle, Clock, XCircle, Ban, ArrowRight, Truck } from 'lucide-react';

const Orders = () => {
  const { user, showToast } = useAuth();
  const navigate = useNavigate();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchOrders = async () => {
    setLoading(true);
    try {
      const response = await api.get('/order/my-orders');
      if (response.data && !response.data.error) {
        setOrders(response.data.orders || []);
      }
    } catch (error) {
      console.error('Error fetching orders', error);
      showToast('Error loading orders.', 'danger');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user) {
      fetchOrders();
    } else {
      navigate('/auth');
    }
  }, [user]);

  const handleCancelOrder = async (orderId) => {
    if (!window.confirm('Are you sure you want to cancel this order?')) return;
    try {
      const response = await api.patch(`/order/cancelorder/${orderId}`);
      if (response.status === 200) {
        showToast('Order cancelled successfully.', 'success');
        await fetchOrders();
      }
    } catch (error) {
      showToast(error.response?.data?.message || 'Error cancelling order.', 'danger');
    }
  };

  const getStatusBadge = (status) => {
    switch (status) {
      case 'pending':
        return <span className="badge badge-warning"><Clock size={12} /> Pending</span>;
      case 'processing':
        return <span className="badge badge-warning"><Clock size={12} /> Processing</span>;
      case 'shipped':
        return <span className="badge badge-primary"><Truck size={12} /> Shipped</span>;
      case 'delivered':
        return <span className="badge badge-success"><CheckCircle size={12} /> Delivered</span>;
      case 'cancelled':
        return <span className="badge badge-danger"><XCircle size={12} /> Cancelled</span>;
      default:
        return <span className="badge">{status}</span>;
    }
  };

  const getPaymentStatusBadge = (status) => {
    switch (status) {
      case 'completed':
        return <span className="badge badge-success">Paid</span>;
      case 'pending':
        return <span className="badge badge-warning">Payment Pending</span>;
      case 'unpaid':
        return <span className="badge badge-danger">Unpaid</span>;
      default:
        return <span className="badge">{status}</span>;
    }
  };

  if (loading) {
    return <div className="container" style={{ padding: '60px', textAlign: 'center' }}><p>Fetching your orders from ShopVerse records...</p></div>;
  }

  return (
    <div className="container">
      <h1>Your Order History</h1>
      <p style={{ marginBottom: '32px' }}>Track shipment details and cancel pending transactions.</p>

      {orders.length === 0 ? (
        <div className="card" style={{ padding: '60px', textAlign: 'center' }}>
          <Package size={48} style={{ color: 'var(--text-muted)', marginBottom: '16px' }} />
          <h3>No orders placed yet.</h3>
          <p style={{ margin: '8px 0 20px 0' }}>When you buy products, they will appear here.</p>
          <button className="btn btn-primary" onClick={() => navigate('/')}>Go Shopping</button>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '30px' }}>
          {orders.map((order) => {
            const items = order.orderItems || [];
            const date = new Date(order.createdAt).toLocaleDateString('en-US', {
              year: 'numeric',
              month: 'long',
              day: 'numeric',
            });

            return (
              <div key={order.id} className="card" style={{ padding: '0', overflow: 'hidden' }}>
                {/* Header info bar */}
                <div style={{ background: 'rgba(255,255,255,0.02)', borderBottom: '1px solid var(--border)', padding: '20px 24px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '16px' }}>
                  <div>
                    <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>ORDER NUMBER</span>
                    <div style={{ fontWeight: 700, color: 'white' }}>{order.orderNumber}</div>
                  </div>
                  <div>
                    <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>DATE PLACED</span>
                    <div style={{ fontWeight: 600 }}>{date}</div>
                  </div>
                  <div>
                    <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>TOTAL</span>
                    <div style={{ fontWeight: 700, color: 'var(--primary)' }}>₹{Number(order.totalAmount).toFixed(2)}</div>
                  </div>
                  <div style={{ display: 'flex', gap: '8px' }}>
                    {getStatusBadge(order.orderStatus)}
                    {getPaymentStatusBadge(order.paymentStatus)}
                  </div>
                </div>

                {/* Body Content */}
                <div style={{ padding: '24px' }}>
                  {/* Items Sublist */}
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', marginBottom: '24px' }}>
                    {items.map((item) => {
                      return (
                        <div key={item.id} style={{ display: 'flex', gap: '16px', alignItems: 'center', borderBottom: '1px solid rgba(255,255,255,0.04)', paddingBottom: '12px' }}>
                          <img
                            src={item.productImage ? `http://localhost:3000/uploads/${item.productImage}` : 'https://placehold.co/60x60?text=No+Image'}
                            alt={item.productName}
                            style={{ width: '50px', height: '50px', objectFit: 'cover', borderRadius: 'var(--radius-sm)' }}
                            onError={(e) => {
                              e.target.onerror = null;
                              e.target.src = 'https://placehold.co/60x60?text=No+Image';
                            }}
                          />
                          <div style={{ flex: 1 }}>
                            <div style={{ fontWeight: 600, color: 'white' }}>{item.productName}</div>
                            <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                              Quantity: {item.quantity} | Price: ₹{Number(item.price).toFixed(2)}
                            </div>
                          </div>
                          <div style={{ fontWeight: 600, color: 'white' }}>
                            ₹{(Number(item.price) * item.quantity).toFixed(2)}
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Order Footer & Actions */}
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '16px' }}>
                    {/* Shipping info */}
                    <div style={{ fontSize: '0.9rem' }}>
                      <span style={{ fontWeight: 600, color: 'white' }}>Shipping To:</span>{' '}
                      {order.shippingAddress ? (
                        <span style={{ color: 'var(--text-secondary)' }}>
                          {order.shippingAddress.addressLine1}, {order.shippingAddress.city} ({order.shippingAddress.pincode})
                        </span>
                      ) : (
                        <span style={{ color: 'var(--text-muted)' }}>No address attached</span>
                      )}
                    </div>

                    {/* Points detail */}
                    <div style={{ display: 'flex', gap: '16px' }}>
                      {order.pointsUsed > 0 && (
                        <div style={{ fontSize: '0.85rem', color: 'var(--accent)', background: 'var(--accent-glow)', padding: '4px 10px', borderRadius: 'var(--radius-sm)' }}>
                          Redeemed: {order.pointsUsed} points
                        </div>
                      )}
                      {order.pointsEarned > 0 && (
                        <div style={{ fontSize: '0.85rem', color: 'var(--success)', background: 'var(--success-glow)', padding: '4px 10px', borderRadius: 'var(--radius-sm)' }}>
                          Earned: +{order.pointsEarned} points
                        </div>
                      )}

                      {/* Cancel Button */}
                      {!['cancelled', 'delivered', 'shipped'].includes(order.orderStatus) && (
                        <button
                          className="btn btn-danger btn-sm"
                          onClick={() => handleCancelOrder(order.id)}
                          style={{ display: 'flex', alignItems: 'center', gap: '4px' }}
                        >
                          <Ban size={14} /> Cancel Order
                        </button>
                      )}
                    </div>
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

export default Orders;
