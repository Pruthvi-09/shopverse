import React, { useState, useEffect } from 'react';
import api from '../../utils/api';
import { useAuth } from '../../context/AuthContext';
import { Star, Trash2 } from 'lucide-react';

const AdminReviews = () => {
  const { showToast } = useAuth();
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchReviews = async () => {
    setLoading(true);
    try {
      const response = await api.get('/admin-review');
      if (response.data && !response.data.error) {
        setReviews(response.data.reviews || []);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReviews();
  }, []);

  const handleDeleteReview = async (reviewId) => {
    if (!window.confirm('Are you sure you want to delete this review permanently?')) return;
    try {
      const response = await api.delete(`/admin-review/${reviewId}`);
      if (!response.data.error) {
        showToast('Review deleted successfully.', 'success');
        await fetchReviews();
      }
    } catch (err) {
      showToast('Failed to delete review.', 'danger');
    }
  };

  return (
    <div>
      <h1 style={{ WebkitTextFillColor: 'initial', background: 'none', color: 'white', fontSize: '2rem', marginBottom: '8px' }}>
        Manage Reviews
      </h1>
      <p style={{ marginBottom: '32px' }}>Monitor and moderate product reviews and ratings.</p>

      {loading ? (
        <p>Loading review list...</p>
      ) : reviews.length === 0 ? (
        <p>No product reviews found in database.</p>
      ) : (
        <div className="table-responsive">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Product</th>
                <th>Client</th>
                <th>Rating</th>
                <th>Comment</th>
                <th>Date</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {reviews.map((rev) => (
                <tr key={rev.id}>
                  <td style={{ fontWeight: 600, color: 'white' }}>{rev.product?.name || `ID: ${rev.productId}`}</td>
                  <td>{rev.user?.name || `ID: ${rev.userId}`}</td>
                  <td>
                    <div style={{ display: 'flex', color: 'var(--warning)', gap: '2px' }}>
                      {[...Array(5)].map((_, i) => (
                        <Star key={i} size={14} fill={i < rev.rating ? 'currentColor' : 'none'} />
                      ))}
                    </div>
                  </td>
                  <td style={{ maxWidth: '300px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={rev.comment}>
                    {rev.comment}
                  </td>
                  <td>{new Date(rev.createdAt).toLocaleDateString()}</td>
                  <td>
                    <button
                      className="btn btn-danger btn-sm"
                      style={{ padding: '6px' }}
                      onClick={() => handleDeleteReview(rev.id)}
                      title="Delete review"
                    >
                      <Trash2 size={14} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

export default AdminReviews;
