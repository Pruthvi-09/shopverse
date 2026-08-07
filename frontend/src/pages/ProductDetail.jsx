import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import api from '../utils/api';
import { Star, Heart, ShoppingCart, Trash2, Edit2, Plus, Minus, Image as ImageIcon } from 'lucide-react';

const FormattedDescription = ({ description }) => {
  if (!description || typeof description !== 'string') return null;

  try {
    let cleanedText = description
      .replace(/^([A-Za-z0-9\s]+)–?\s*Product Description\s*/i, '')
      .replace(/Key Features:?/i, '')
      .trim();

    let bulletItems = [];

    // Split by newlines first, then by full stops (.)
    const lines = cleanedText.split('\n');
    lines.forEach(line => {
      // Split on full stop (.) or period
      const sentences = line.split('.').map(s => s.trim()).filter(Boolean);
      sentences.forEach(sentence => {
        let cleanSentence = sentence.replace(/^[-•*]\s*/, '').trim();
        if (cleanSentence.length > 0) {
          bulletItems.push(cleanSentence);
        }
      });
    });

    if (bulletItems.length === 0) {
      bulletItems = [description];
    }

    return (
      <div className="formatted-description" style={{ margin: '16px 0 24px 0' }}>
        <ul className="detail-features-list">
          {bulletItems.map((item, idx) => (
            <li key={idx} style={{ color: 'var(--text-secondary)', fontSize: '0.98rem', lineHeight: '1.65', marginBottom: '10px' }}>
              {item}
            </li>
          ))}
        </ul>
      </div>
    );
  } catch (err) {
    console.error('Error formatting description', err);
    return <p className="detail-description">{description}</p>;
  }
};

const ProductDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, showToast } = useAuth();
  const { toggleWishlist, wishlist, addToCart } = useCart();

  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [quantity, setQuantity] = useState(1);
  const [activeImage, setActiveImage] = useState('');

  // Review states
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [reviewFiles, setReviewFiles] = useState([]);
  const [editingReviewId, setEditingReviewId] = useState(null);
  const [loadingReview, setLoadingReview] = useState(false);

  const fetchProductDetails = async () => {
    setLoading(true);
    try {
      const response = await api.get(`/product/findbyid/${id}`);
      if (response.data && !response.data.error) {
        const prod = response.data.data;
        setProduct(prod);
        // Set first image as active
        const imgs = prod.images ? (typeof prod.images === 'string' ? JSON.parse(prod.images) : prod.images) : [];
        console.log(imgs);
        
        if (imgs.length > 0) {
          setActiveImage(imgs[0]);
        }
      } else {
        showToast('Product not found.', 'danger');
        navigate('/');
      }
    } catch (error) {
      console.error('Error loading product details', error);
      showToast('Error loading product details.', 'danger');
      navigate('/');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user) {
      fetchProductDetails();
    } else {
      navigate('/auth');
    }
  }, [id, user]);

  const handleQtyChange = (val) => {
    if (val < 1) return;
    if (product && val > product.stock) {
      showToast(`Only ${product.stock} items in stock.`, 'warning');
      return;
    }
    setQuantity(val);
  };

  const isInWishlist = (productId) => {
    return wishlist.some((w) => w.productId === productId || w.product?.id === productId);
  };

  const handleReviewSubmit = async (e) => {
    e.preventDefault();
    if (!comment.trim()) {
      showToast('Please type a comment.', 'warning');
      return;
    }

    setLoadingReview(true);
    try {
      const formData = new FormData();
      formData.append('productId', id);
      formData.append('rating', rating);
      formData.append('comment', comment);
      
      for (let i = 0; i < reviewFiles.length; i++) {
        formData.append('review', reviewFiles[i]);
      }

      let response;
      if (editingReviewId) {
        response = await api.patch(`/review/review/${editingReviewId}`, formData, {
          headers: { 'Content-Type': 'multipart/form-data' }
        });
      } else {
        response = await api.post('/review/add-review', formData, {
          headers: { 'Content-Type': 'multipart/form-data' }
        });
      }

      if (!response.data.error) {
        showToast(editingReviewId ? 'Review updated!' : 'Review posted!', 'success');
        setComment('');
        setRating(5);
        setReviewFiles([]);
        setEditingReviewId(null);
        await fetchProductDetails();
      } else {
        showToast(response.data.message || 'Action failed', 'danger');
      }
    } catch (error) {
      showToast(error.response?.data?.message || 'Error writing review.', 'danger');
    } finally {
      setLoadingReview(false);
    }
  };

  const handleEditClick = (rev) => {
    setEditingReviewId(rev.id);
    setRating(rev.rating);
    setComment(rev.comment);
    setReviewFiles([]);
    window.scrollTo({
      top: document.getElementById('review-form-anchor')?.offsetTop - 100,
      behavior: 'smooth'
    });
  };

  const handleDeleteReview = async (reviewId) => {
    if (!window.confirm('Are you sure you want to delete this review?')) return;
    try {
      const response = await api.delete(`/review/review/${reviewId}`);
      if (!response.data.error) {
        showToast('Review deleted successfully!', 'success');
        await fetchProductDetails();
      }
    } catch (error) {
      showToast('Could not delete review.', 'danger');
    }
  };

  if (loading) {
    return <div className="container" style={{ padding: '60px', textAlign: 'center' }}><p>Fetching details from ShopVerse...</p></div>;
  }

  if (!product) return null;

  const images = product.images ? (typeof product.images === 'string' ? JSON.parse(product.images) : product.images) : [];
  const reviews = product.reviews || [];

  return (
    <div className="container">
      <div className="detail-grid">
        {/* Gallery column */}
        <div className="detail-gallery">
          <div className="main-image-wrapper">
            {activeImage ? (
              <img src={`http://localhost:3000/uploads/${activeImage}`} alt={product.name} />
            ) : (
              <img src="https://placehold.co/600x500?text=No+Image" alt="Placeholder" />
            )}
          </div>
          {images.length > 1 && (
            <div className="gallery-thumbs">
              {images.map((img, index) => (
                <div
                  key={index}
                  className={`thumb-wrapper ${activeImage === img ? 'active' : ''}`}
                  onClick={() => setActiveImage(img)}
                >
                  <img src={`http://localhost:3000/uploads/${img}`} alt={`Thumb ${index}`} />
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Info column */}
        <div className="detail-info">
          <div className="detail-brand-row">
            <span className="badge badge-primary">{product.Category?.name || 'Store Item'}</span>
            {product.brandLogo && (
              <img
                src={`http://localhost:3000/uploads/${product.brandLogo}`}
                alt={product.brand}
                className="detail-brand-logo"
              />
            )}
            <span style={{ fontSize: '1rem', fontWeight: 700, color: 'var(--primary)' }}>{product.brand}</span>
          </div>

          <h1 style={{ margin: '8px 0', fontSize: '2.2rem', WebkitTextFillColor: 'initial', background: 'none', color: 'white' }}>
            {product.name}
          </h1>

          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <div className="product-rating" style={{ margin: 0 }}>
              {[...Array(5)].map((_, i) => (
                <Star
                  key={i}
                  size={18}
                  fill={i < Math.round(product.rating || 5) ? 'var(--warning)' : 'none'}
                  color={i < Math.round(product.rating || 5) ? 'var(--warning)' : 'var(--text-muted)'}
                />
              ))}
            </div>
            <span style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
              ({reviews.length} Customer Reviews)
            </span>
          </div>

          <div style={{ fontSize: '2rem', fontWeight: 800, color: 'white', fontFamily: 'var(--font-heading)' }}>
            ₹{Number(product.price).toFixed(2)}
          </div>

          <FormattedDescription description={product.description} />

          <div className="detail-meta-grid">
            <div className="detail-meta-item">
              <span className="detail-meta-label">Stock Status</span>
              <span className="detail-meta-val">
                {product.stock > 0 ? (
                  <span className="badge badge-success">In Stock ({product.stock})</span>
                ) : (
                  <span className="badge badge-danger">Out of Stock</span>
                )}
              </span>
            </div>
            <div className="detail-meta-item">
              <span className="detail-meta-label">Shipping</span>
              <span className="detail-meta-val">Calculated at Checkout</span>
            </div>
          </div>

          {product.stock > 0 && user?.role !== 'admin' && (
            <div style={{ display: 'flex', gap: '16px', alignItems: 'center', margin: '16px 0' }}>
              <div className="cart-item-qty" style={{ background: 'var(--bg-secondary)', padding: '6px 12px', borderRadius: 'var(--radius-md)', border: '1px solid var(--border)' }}>
                <button className="qty-btn" onClick={() => handleQtyChange(quantity - 1)}>
                  <Minus size={14} />
                </button>
                <span style={{ width: '30px', textAlign: 'center', fontWeight: 600 }}>{quantity}</span>
                <button className="qty-btn" onClick={() => handleQtyChange(quantity + 1)}>
                  <Plus size={14} />
                </button>
              </div>

              <button
                className="btn btn-primary"
                style={{ flex: 1 }}
                onClick={() => addToCart(product.id, quantity)}
              >
                <ShoppingCart size={18} />
                Add to Cart
              </button>

              <button
                className={`btn btn-secondary ${isInWishlist(product.id) ? 'active' : ''}`}
                style={{ padding: '12px' }}
                onClick={() => toggleWishlist(product.id)}
              >
                <Heart size={20} fill={isInWishlist(product.id) ? 'var(--danger)' : 'none'} color={isInWishlist(product.id) ? 'var(--danger)' : 'currentColor'} />
              </button>
            </div>
          )}
          {product.stock === 0 && user?.role !== 'admin' && (
            <div style={{ display: 'flex', gap: '16px', alignItems: 'center', margin: '16px 0' }}>
              <button
                className={`btn btn-secondary ${isInWishlist(product.id) ? 'active' : ''}`}
                style={{ padding: '12px' }}
                onClick={() => toggleWishlist(product.id)}
              >
                <Heart size={20} fill={isInWishlist(product.id) ? 'var(--danger)' : 'none'} color={isInWishlist(product.id) ? 'var(--danger)' : 'currentColor'} />
              </button>
            </div>
          )}
          {product.stock > 0 && user?.role === 'admin' && (
            <div style={{ padding: '16px', background: 'var(--bg-tertiary)', borderRadius: 'var(--radius-md)', border: '1px solid var(--border)', textAlign: 'center' }}>
              <p style={{ margin: 0, color: 'var(--text-secondary)' }}>Admin accounts cannot add items to cart. Please use a customer account.</p>
            </div>
          )}
        </div>
      </div>

      {/* Reviews section */}
      <div className="reviews-section" id="review-form-anchor">
        <div className="reviews-header">
          <h2>Customer Feedback</h2>
          <span className="badge badge-primary">{reviews.length} Total Reviews</span>
        </div>

        {/* Review Summary Score */}
        <div className="reviews-summary">
          <div className="reviews-summary-score">
            {product.rating ? Number(product.rating).toFixed(1) : '5.0'}
          </div>
          <div>
            <div style={{ display: 'flex', color: 'var(--warning)', gap: '4px', marginBottom: '4px' }}>
              {[...Array(5)].map((_, i) => (
                <Star key={i} size={16} fill={i < Math.round(product.rating || 5) ? 'currentColor' : 'none'} />
              ))}
            </div>
            <p style={{ margin: 0, fontSize: '0.9rem' }}>Based on local buyer experiences</p>
          </div>
        </div>

        {/* Review Write Form - Only show for customers */}
        {user?.role !== 'admin' && (
          <div className="review-form">
            <h3>{editingReviewId ? 'Modify Your Review' : 'Share Your Experience'}</h3>
            <form onSubmit={handleReviewSubmit}>
              <div className="form-group">
                <label className="form-label">Overall Rating</label>
                <div className="stars-selector">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      className={`star-btn ${rating >= star ? 'active' : ''}`}
                      onClick={() => setRating(star)}
                    >
                      <Star size={24} fill={rating >= star ? 'currentColor' : 'none'} />
                    </button>
                  ))}
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Review Description</label>
                <textarea
                  className="form-control"
                  rows="4"
                  placeholder="What did you like or dislike about this product?"
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label">Review Images (Max 5)</label>
                <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                  <label
                    style={{
                      flex: 1,
                      border: '1px dashed var(--border)',
                      borderRadius: 'var(--radius-md)',
                      padding: '16px',
                      textAlign: 'center',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '8px',
                      color: 'var(--text-secondary)',
                      background: 'var(--bg-tertiary)'
                    }}
                  >
                    <ImageIcon size={18} />
                    <span>Choose files</span>
                    <input
                      type="file"
                      accept="image/*"
                      multiple
                      onChange={(e) => setReviewFiles(Array.from(e.target.files).slice(0, 5))}
                      style={{ display: 'none' }}
                    />
                  </label>
                  {reviewFiles.length > 0 && (
                    <span style={{ fontSize: '0.9rem', color: 'var(--primary)' }}>
                      {reviewFiles.length} files selected
                    </span>
                  )}
                </div>
              </div>

              <div style={{ display: 'flex', gap: '12px', marginTop: '16px' }}>
                <button type="submit" className="btn btn-primary" disabled={loadingReview}>
                  {loadingReview ? 'Saving...' : editingReviewId ? 'Update Review' : 'Submit Review'}
                </button>
                {editingReviewId && (
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={() => {
                      setEditingReviewId(null);
                      setComment('');
                      setRating(5);
                      setReviewFiles([]);
                    }}
                  >
                    Cancel
                  </button>
                )}
              </div>
            </form>
          </div>
        )}

        {/* Reviews List - Only show customer reviews */}
        <div className="reviews-list">
          {reviews.filter(rev => rev.user?.role !== 'admin').length === 0 ? (
            <p style={{ textAlign: 'center', padding: '24px', color: 'var(--text-muted)' }}>No reviews yet. Be the first to review this product!</p>
          ) : (
            reviews
              .filter(rev => rev.user?.role !== 'admin')
              .map((rev) => {
                const revImgs = rev.images ? (typeof rev.images === 'string' ? JSON.parse(rev.images) : rev.images) : [];
                const isOwner = user && rev.userId === user.id;

                return (
                  <div key={rev.id} className="review-item">
                    <div className="review-header">
                      <div className="review-user-info">
                        {rev.user?.profile ? (
                          <img
                            className="review-avatar"
                            src={`http://localhost:3000/uploads/${rev.user.profile}`}
                            alt={rev.user?.name}
                            onError={(e) => {
                              e.target.onerror = null;
                              e.target.src = 'https://api.dicebear.com/7.x/adventurer/svg?seed=' + (rev.user?.name || 'User');
                            }}
                          />
                        ) : (
                          <img
                            className="review-avatar"
                            src={'https://api.dicebear.com/7.x/adventurer/svg?seed=' + (rev.user?.name || 'User')}
                            alt="Avatar"
                          />
                        )}
                        <div>
                          <div style={{ fontWeight: 600, color: 'white' }}>{rev.user?.name || 'Store Customer'}</div>
                          <div style={{ display: 'flex', color: 'var(--warning)', gap: '2px', marginTop: '2px' }}>
                            {[...Array(5)].map((_, idx) => (
                              <Star
                                key={idx}
                                size={12}
                                fill={idx < rev.rating ? 'currentColor' : 'none'}
                              />
                            ))}
                          </div>
                        </div>
                      </div>

                      <div style={{ display: 'flex', gap: '8px' }}>
                        {isOwner && (
                          <>
                            <button
                              className="btn btn-secondary btn-sm"
                              style={{ padding: '6px' }}
                              onClick={() => handleEditClick(rev)}
                              title="Edit Review"
                            >
                              <Edit2 size={12} />
                            </button>
                            <button
                              className="btn btn-danger btn-sm"
                              style={{ padding: '6px' }}
                              onClick={() => handleDeleteReview(rev.id)}
                              title="Delete Review"
                            >
                              <Trash2 size={12} />
                            </button>
                          </>
                        )}
                      </div>
                    </div>

                    <p className="review-comment">{rev.comment}</p>

                    {revImgs.length > 0 && (
                      <div className="review-images">
                        {revImgs.map((img, i) => (
                          <img
                            key={i}
                            className="review-img"
                            src={`http://localhost:3000/uploads/${img}`}
                            alt="Review attachment"
                            onClick={() => window.open(`http://localhost:3000/uploads/${img}`)}
                          />
                        ))}
                      </div>
                    )}
                  </div>
                );
              })
          )}
        </div>
      </div>
    </div>
  );
};

export default ProductDetail;
