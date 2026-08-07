import React, { useState, useEffect } from 'react';
import api from '../../utils/api';
import { useAuth } from '../../context/AuthContext';
import { ClipboardList, Eye, Trash2, ShieldAlert, Truck, ChevronRight, X } from 'lucide-react';

const AdminOrders = () => {
  const { showToast } = useAuth();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);

  // Detail Modal States
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [trackingNumber, setTrackingNumber] = useState('');
  const [submittingTracking, setSubmittingTracking] = useState(false);

  const fetchOrders = async () => {
    setLoading(true);
    try {
      const response = await api.get('/admin-order');
      if (response.data && !response.data.error) {
        setOrders(response.data.orders || []);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrders();
  }, []);

  const handleViewDetails = async (orderId) => {
    try {
      const response = await api.get(`/admin-order/${orderId}`);
      if (response.data && !response.data.error) {
        setSelectedOrder(response.data.order);
        setTrackingNumber(response.data.order.trackingNumber || '');
        setShowDetailModal(true);
      }
    } catch (err) {
      showToast('Could not fetch order details.', 'danger');
    }
  };

  const handleUpdateStatus = async (orderId, status) => {
    try {
      // Endpoint is PATCH: /api/admin-order/status/:orderId/
      const response = await api.patch(`/admin-order/status/${orderId}/`, { orderStatus: status });
      if (!response.data.error) {
        showToast('Order status updated!', 'success');
        if (selectedOrder && selectedOrder.id === orderId) {
          setSelectedOrder({ ...selectedOrder, orderStatus: status });
        }
        await fetchOrders();
      }
    } catch (err) {
      showToast('Failed to update status.', 'danger');
    }
  };

  const handleUpdatePaymentStatus = async (orderId, status) => {
    try {
      // Endpoint is PATCH: /api/admin-order/payment/:orderId/
      const response = await api.patch(`/admin-order/payment/${orderId}/`, { paymentStatus: status });
      if (!response.data.error) {
        showToast('Payment status updated!', 'success');
        if (selectedOrder && selectedOrder.id === orderId) {
          setSelectedOrder({ ...selectedOrder, paymentStatus: status });
        }
        await fetchOrders();
      }
    } catch (err) {
      showToast('Failed to update payment status.', 'danger');
    }
  };

  const handleAddTracking = async (e) => {
    e.preventDefault();
    if (!selectedOrder) return;
    setSubmittingTracking(true);
    try {
      // Endpoint is PATCH: /api/admin-order/tracking/:orderId/
      const response = await api.patch(`/admin-order/tracking/${selectedOrder.id}/`, { trackingNumber });
      if (!response.data.error) {
        showToast('Tracking number added!', 'success');
        setSelectedOrder({ ...selectedOrder, trackingNumber });
        await fetchOrders();
      }
    } catch (err) {
      showToast('Failed to update tracking info.', 'danger');
    } finally {
      setSubmittingTracking(false);
    }
  };

  const handleDeleteOrder = async (orderId) => {
    if (!window.confirm('Are you sure you want to delete this order permanently?')) return;
    try {
      const response = await api.delete(`/admin-order/${orderId}`);
      if (!response.data.error) {
        showToast('Order deleted successfully.', 'success');
        setShowDetailModal(false);
        await fetchOrders();
      }
    } catch (err) {
      showToast('Failed to delete order.', 'danger');
    }
  };

  return (
    <div>
      <h1 style={{ WebkitTextFillColor: 'initial', background: 'none', color: 'white', fontSize: '2rem', marginBottom: '8px' }}>
        Manage Orders
      </h1>
      <p style={{ marginBottom: '32px' }}>Review buyer transactions, process logistics tracking, and update status.</p>

      {loading ? (
        <p>Loading transactions...</p>
      ) : orders.length === 0 ? (
        <div className="card" style={{ padding: '40px', textAlign: 'center' }}>
          <h3>No customer orders placed yet.</h3>
          <p>Orders will show here as users buy products.</p>
        </div>
      ) : (
        <div className="table-responsive">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Order Number</th>
                <th>Client</th>
                <th>Order Status</th>
                <th>Payment Status</th>
                <th>Amount</th>
                <th>Date</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {orders.map((ord) => (
                <tr key={ord.id}>
                  <td style={{ fontWeight: 700, color: 'white' }}>{ord.orderNumber}</td>
                  <td>{ord.user?.name || `ID: ${ord.userId}`}</td>
                  <td>
                    <select
                      value={ord.orderStatus}
                      onChange={(e) => handleUpdateStatus(ord.id, e.target.value)}
                      style={{
                        background: 'var(--bg-tertiary)',
                        border: '1px solid var(--border)',
                        color: 'white',
                        borderRadius: 'var(--radius-sm)',
                        padding: '4px 8px',
                        outline: 'none',
                        cursor: 'pointer',
                      }}
                    >
                      <option value="pending">Pending</option>
                      <option value="confirmed">Confirmed</option>
                      <option value="processing">Processing</option>
                      <option value="shipped">Shipped</option>
                      <option value="delivered">Delivered</option>
                      <option value="cancelled">Cancelled</option>
                      <option value="returned">Returned</option>
                    </select>
                  </td>
                  <td>
                    <select
                      value={ord.paymentStatus}
                      onChange={(e) => handleUpdatePaymentStatus(ord.id, e.target.value)}
                      style={{
                        background: 'var(--bg-tertiary)',
                        border: '1px solid var(--border)',
                        color: 'white',
                        borderRadius: 'var(--radius-sm)',
                        padding: '4px 8px',
                        outline: 'none',
                        cursor: 'pointer',
                      }}
                    >
                      <option value="pending">Pending</option>
                      <option value="completed">Completed</option>
                      <option value="failed">Failed</option>
                      <option value="unpaid">Unpaid</option>
                    </select>
                  </td>
                  <td style={{ fontWeight: 600, color: 'white' }}>₹{Number(ord.totalAmount).toFixed(2)}</td>
                  <td>{new Date(ord.createdAt).toLocaleDateString()}</td>
                  <td>
                    <div style={{ display: 'flex', gap: '8px' }}>
                      <button
                        className="btn btn-secondary btn-sm"
                        style={{ padding: '6px' }}
                        onClick={() => handleViewDetails(ord.id)}
                        title="View Details"
                      >
                        <Eye size={14} />
                      </button>
                      <button
                        className="btn btn-danger btn-sm"
                        style={{ padding: '6px' }}
                        onClick={() => handleDeleteOrder(ord.id)}
                        title="Delete permanently"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Order Details Modal */}
      {showDetailModal && selectedOrder && (
        <div className="modal-overlay">
          <div className="modal-content" style={{ maxWidth: '680px' }}>
            <button className="modal-close" onClick={() => setShowDetailModal(false)}>
              <X size={20} />
            </button>
            <h2 className="modal-title">Transaction Details: {selectedOrder.orderNumber}</h2>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px', marginBottom: '24px' }}>
              <div>
                <h4 style={{ color: 'white', marginBottom: '6px' }}>Client Info</h4>
                <p style={{ margin: 0, fontSize: '0.9rem' }}>{selectedOrder.user?.name}</p>
                <p style={{ margin: 0, fontSize: '0.9rem' }}>{selectedOrder.user?.email}</p>
                <p style={{ margin: 0, fontSize: '0.9rem' }}>{selectedOrder.user?.phone}</p>
              </div>

              <div>
                <h4 style={{ color: 'white', marginBottom: '6px' }}>Shipping Address</h4>
                {selectedOrder.shippingAddress ? (
                  <p style={{ margin: 0, fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
                    {selectedOrder.shippingAddress.addressLine1}, {selectedOrder.shippingAddress.city},{' '}
                    {selectedOrder.shippingAddress.state} - {selectedOrder.shippingAddress.pincode}
                  </p>
                ) : (
                  <p style={{ margin: 0, fontSize: '0.9rem', color: 'var(--text-muted)' }}>No address attached</p>
                )}
              </div>
            </div>

            {/* Tracking form */}
            <form onSubmit={handleAddTracking} style={{ background: 'var(--bg-tertiary)', border: '1px solid var(--border)', borderRadius: 'var(--radius-md)', padding: '16px', marginBottom: '24px' }}>
              <div className="form-group" style={{ margin: 0 }}>
                <label className="form-label">Carrier Tracking Number</label>
                <div style={{ display: 'flex', gap: '10px', marginTop: '6px' }}>
                  <input
                    type="text"
                    className="form-control"
                    placeholder="Enter FedEx, DHL or UPS ID"
                    value={trackingNumber}
                    onChange={(e) => setTrackingNumber(e.target.value)}
                  />
                  <button type="submit" className="btn btn-primary btn-sm" disabled={submittingTracking}>
                    {submittingTracking ? 'Saving...' : 'Update'}
                  </button>
                </div>
              </div>
            </form>

            {/* Order Items */}
            <h4 style={{ color: 'white', marginBottom: '10px' }}>Items Purchase</h4>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', marginBottom: '24px' }}>
              {(selectedOrder.orderItems || []).map((item) => (
                <div key={item.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid rgba(255,255,255,0.04)', paddingBottom: '8px' }}>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontWeight: 600, color: 'white', fontSize: '0.95rem' }}>{item.productName}</div>
                    <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                      Quantity: {item.quantity} x Price: ₹{Number(item.price).toFixed(2)}
                    </div>
                  </div>
                  <div style={{ fontWeight: 600, color: 'white' }}>
                    ₹{(Number(item.price) * item.quantity).toFixed(2)}
                  </div>
                </div>
              ))}
            </div>

            {/* Cost breakdown */}
            <div style={{ borderTop: '1px solid var(--border)', paddingTop: '16px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.9rem', marginBottom: '6px' }}>
                <span>Subtotal:</span>
                <span>₹{Number(selectedOrder.subTotal).toFixed(2)}</span>
              </div>
              {selectedOrder.discount > 0 && (
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.9rem', marginBottom: '6px', color: 'var(--accent)' }}>
                  <span>Points Discount:</span>
                  <span>-₹{Number(selectedOrder.discount).toFixed(2)}</span>
                </div>
              )}
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.9rem', marginBottom: '6px' }}>
                <span>Shipping Fee:</span>
                <span>₹{Number(selectedOrder.shippingFee).toFixed(2)}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '1.1rem', fontWeight: 'bold', color: 'white', marginTop: '10px' }}>
                <span>Total amount:</span>
                <span>₹{Number(selectedOrder.totalAmount).toFixed(2)}</span>
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '24px' }}>
              <button className="btn btn-secondary btn-sm" onClick={() => setShowDetailModal(false)}>
                Close Details
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminOrders;
