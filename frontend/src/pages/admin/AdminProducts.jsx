import React, { useState, useEffect } from 'react';
import api from '../../utils/api';
import { useAuth } from '../../context/AuthContext';
import { Plus, Edit, Trash2, CheckCircle, Search, SlidersHorizontal, Upload, X, ShieldAlert, ArrowUpDown } from 'lucide-react';

const AdminProducts = () => {
  const { showToast } = useAuth();
  
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);

  // Filter and search states
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');
  const [sortBy, setSortBy] = useState('createdAt');
  const [order, setOrder] = useState('DESC');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  // Form states
  const [showModal, setShowModal] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [price, setPrice] = useState('');
  const [stock, setStock] = useState('');
  const [brand, setBrand] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [isFeatured, setIsFeatured] = useState(false);
  
  // Image states
  const [brandLogoFile, setBrandLogoFile] = useState(null);
  const [brandLogoPreview, setBrandLogoPreview] = useState('');
  const [productImageFiles, setProductImageFiles] = useState([]);
  const [productImagePreviews, setProductImagePreviews] = useState([]);
  const [submitting, setSubmitting] = useState(false);

  // Quick stock edit state
  const [quickStockId, setQuickStockId] = useState(null);
  const [quickStockVal, setQuickStockVal] = useState('');

  const fetchCategories = async () => {
    try {
      const response = await api.get('/category/getAll-categories');
      if (response.data && !response.data.error) {
        setCategories(response.data.data || []);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const fetchProducts = async () => {
    setLoading(true);
    try {
      let url = `/product/getAllProduct?page=${page}&limit=8&sortBy=${sortBy}&order=${order}`;
      if (selectedCategory) url += `&categoryId=${selectedCategory}`;
      if (search.trim()) url += `&search=${encodeURIComponent(search)}`;

      const response = await api.get(url);
      if (response.data && !response.data.error) {
        setProducts(response.data.data.prducts || []);
        setTotalPages(response.data.data.pagination?.totalPages || 1);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCategories();
  }, []);

  useEffect(() => {
    fetchProducts();
  }, [page, selectedCategory, sortBy, order]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setPage(1);
    fetchProducts();
  };

  const handleBrandLogoChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setBrandLogoFile(file);
      setBrandLogoPreview(URL.createObjectURL(file));
    }
  };

  const handleProductImagesChange = (e) => {
    const files = Array.from(e.target.files).slice(0, 5);
    setProductImageFiles(files);
    
    const previews = files.map((file) => URL.createObjectURL(file));
    setProductImagePreviews(previews);
  };

  const handleCreateClick = () => {
    setEditingProduct(null);
    setName('');
    setDescription('');
    setPrice('');
    setStock('');
    setBrand('');
    setCategoryId(categories.length > 0 ? categories[0].id : '');
    setIsFeatured(false);
    setBrandLogoFile(null);
    setBrandLogoPreview('');
    setProductImageFiles([]);
    setProductImagePreviews([]);
    setShowModal(true);
  };

  const handleEditClick = (prod) => {
    setEditingProduct(prod);
    setName(prod.name);
    setDescription(prod.description);
    setPrice(prod.price);
    setStock(prod.stock);
    setBrand(prod.brand);
    setCategoryId(prod.categoryId || '');
    setIsFeatured(prod.isFeatured || false);
    
    setBrandLogoFile(null);
    setBrandLogoPreview(prod.brandLogo ? `http://localhost:3000/uploads/${prod.brandLogo}` : '');
    setProductImageFiles([]);
    
    // Parse existing images
    const imgs = prod.images ? (typeof prod.images === 'string' ? JSON.parse(prod.images) : prod.images) : [];
    setProductImagePreviews(imgs.map((img) => `http://localhost:3000/uploads/${img}`));
    setShowModal(true);
  };

  const handleDeleteProduct = async (prodId) => {
    if (!window.confirm('Are you sure you want to delete this product?')) return;
    try {
      const response = await api.delete(`/product/delete-product/${prodId}`);
      if (!response.data.error) {
        showToast('Product deleted!', 'success');
        await fetchProducts();
      }
    } catch (err) {
      showToast('Could not delete product.', 'danger');
    }
  };

  const handleQuickStockUpdate = async (prodId) => {
    const parsedStock = parseInt(quickStockVal);
    if (isNaN(parsedStock) || parsedStock < 0) {
      showToast('Please enter a valid stock amount.', 'warning');
      return;
    }
    try {
      const response = await api.patch(`/product/update-stock/${prodId}`, { stock: parsedStock });
      if (!response.data.error) {
        showToast('Stock level updated!', 'success');
        setQuickStockId(null);
        await fetchProducts();
      }
    } catch (err) {
      showToast('Failed to update stock.', 'danger');
    }
  };

  // Remove image from existing product
  const handleDeleteExistingImage = async (imageIndex) => {
    if (!editingProduct) return;
    if (!window.confirm('Delete this image permanently from product?')) return;

    try {
      const response = await api.delete(`/product/delete-image/${editingProduct.id}`, {
        data: { imageIndex }
      });
      if (!response.data.error) {
        showToast('Image removed!', 'success');
        // Refresh product in edit modal
        const updatedProduct = response.data.data;
        setEditingProduct(updatedProduct);
        const imgs = updatedProduct.images ? (typeof updatedProduct.images === 'string' ? JSON.parse(updatedProduct.images) : updatedProduct.images) : [];
        setProductImagePreviews(imgs.map((img) => `http://localhost:3000/uploads/${img}`));
        // Refresh main products table
        await fetchProducts();
      }
    } catch (err) {
      showToast('Could not delete image.', 'danger');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);

    try {
      const formData = new FormData();
      formData.append('name', name);
      formData.append('description', description);
      formData.append('price', price);
      formData.append('stock', stock);
      formData.append('brand', brand);
      formData.append('categoryId', categoryId);
      formData.append('isFeatured', isFeatured);
      
      if (brandLogoFile) {
        formData.append('brandLogo', brandLogoFile);
      }
      
      for (let i = 0; i < productImageFiles.length; i++) {
        formData.append('images', productImageFiles[i]);
      }

      let response;
      if (editingProduct) {
        response = await api.post(`/product/update-product/${editingProduct.id}`, formData, {
          headers: { 'Content-Type': 'multipart/form-data' }
        });
      } else {
        response = await api.post('/product/create-product', formData, {
          headers: { 'Content-Type': 'multipart/form-data' }
        });
      }

      if (!response.data.error) {
        showToast(editingProduct ? 'Product updated!' : 'Product created!', 'success');
        setShowModal(false);
        await fetchProducts();
      } else {
        showToast(response.data.message || 'Action failed', 'danger');
      }
    } catch (err) {
      showToast(err.response?.data?.message || 'Error processing product details.', 'danger');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px', flexWrap: 'wrap', gap: '16px' }}>
        <div>
          <h1 style={{ WebkitTextFillColor: 'initial', background: 'none', color: 'white', fontSize: '2rem', margin: 0 }}>
            Manage Products
          </h1>
          <p style={{ margin: 0 }}>Create, update, and manage inventory stock levels.</p>
        </div>
        <button className="btn btn-primary" onClick={handleCreateClick}>
          <Plus size={18} /> Add Product
        </button>
      </div>

      {/* Filters & Search Row */}
      <div className="card" style={{ marginBottom: '24px', background: 'var(--bg-tertiary)' }}>
        <form onSubmit={handleSearchSubmit} style={{ display: 'flex', gap: '16px', flexWrap: 'wrap', alignItems: 'center' }}>
          <div style={{ position: 'relative', flex: 1, minWidth: '240px' }}>
            <span style={{ position: 'absolute', left: '12px', top: '14px', color: 'var(--text-muted)' }}>
              <Search size={18} />
            </span>
            <input
              type="text"
              className="form-control"
              placeholder="Search by title, brand, details..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              style={{ paddingLeft: '40px' }}
            />
          </div>

          <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
            <select
              className="form-control"
              value={selectedCategory}
              onChange={(e) => { setSelectedCategory(e.target.value); setPage(1); }}
              style={{ width: '180px' }}
            >
              <option value="">All Categories</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>

            <select
              className="form-control"
              value={`${sortBy}-${order}`}
              onChange={(e) => {
                const [field, sortOrder] = e.target.value.split('-');
                setSortBy(field);
                setOrder(sortOrder);
                setPage(1);
              }}
              style={{ width: '180px' }}
            >
              <option value="createdAt-DESC">Newest First</option>
              <option value="price-ASC">Price: Low to High</option>
              <option value="price-DESC">Price: High to Low</option>
              <option value="stock-ASC">Lowest Stock</option>
            </select>

            <button type="submit" className="btn btn-primary btn-sm">Search</button>
          </div>
        </form>
      </div>

      {/* Products Table */}
      {loading ? (
        <p>Loading catalog items...</p>
      ) : products.length === 0 ? (
        <div className="card" style={{ padding: '40px', textAlign: 'center' }}>
          <h3>No products in database.</h3>
          <p>Create a product to populate your catalog.</p>
        </div>
      ) : (
        <div className="table-responsive">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Image</th>
                <th>Product Name</th>
                <th>Brand</th>
                <th>Price</th>
                <th>Stock</th>
                <th>Featured</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {products.map((prod) => {
                const imgArray = prod.images ? (typeof prod.images === 'string' ? JSON.parse(prod.images) : prod.images) : [];
                const firstImg = imgArray.length > 0 ? `http://localhost:3000/uploads/${imgArray[0]}` : 'https://placehold.co/50x50?text=No+Image';
                const isQuickEditing = quickStockId === prod.id;

                return (
                  <tr key={prod.id}>
                    <td>
                      <img
                        src={firstImg}
                        alt={prod.name}
                        style={{ width: '40px', height: '40px', objectFit: 'cover', borderRadius: 'var(--radius-sm)' }}
                        onError={(e) => {
                          e.target.onerror = null;
                          e.target.src = 'https://placehold.co/40px?text=Err';
                        }}
                      />
                    </td>
                    <td>
                      <div style={{ fontWeight: 600, color: 'white' }}>{prod.name}</div>
                      <span style={{ fontSize: '0.8rem', color: 'var(--primary)' }}>{prod.Category?.name || 'Category Unlinked'}</span>
                    </td>
                    <td>{prod.brand}</td>
                    <td style={{ fontWeight: 600 }}>₹{Number(prod.price).toFixed(2)}</td>
                    <td>
                      {isQuickEditing ? (
                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                          <input
                            type="number"
                            className="form-control"
                            value={quickStockVal}
                            onChange={(e) => setQuickStockVal(e.target.value)}
                            style={{ width: '70px', padding: '6px', fontSize: '0.85rem' }}
                            min="0"
                          />
                          <button className="btn btn-primary btn-sm" onClick={() => handleQuickStockUpdate(prod.id)} style={{ padding: '6px' }}>✓</button>
                          <button className="btn btn-secondary btn-sm" onClick={() => setQuickStockId(null)} style={{ padding: '6px' }}>✗</button>
                        </div>
                      ) : (
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <span style={{ fontWeight: 600, color: prod.stock < 10 ? 'var(--danger)' : 'white' }}>
                            {prod.stock}
                          </span>
                          <button
                            className="btn btn-secondary btn-sm"
                            style={{ padding: '2px 6px', fontSize: '0.75rem' }}
                            onClick={() => {
                              setQuickStockId(prod.id);
                              setQuickStockVal(prod.stock);
                            }}
                          >
                            Edit
                          </button>
                        </div>
                      )}
                    </td>
                    <td>
                      {prod.isFeatured ? (
                        <span className="badge badge-success">Featured</span>
                      ) : (
                        <span style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>No</span>
                      )}
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: '8px' }}>
                        <button className="btn btn-secondary btn-sm" onClick={() => handleEditClick(prod)} style={{ padding: '6px' }} title="Edit">
                          <Edit size={14} />
                        </button>
                        <button className="btn btn-danger btn-sm" onClick={() => handleDeleteProduct(prod.id)} style={{ padding: '6px' }} title="Delete">
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Pagination controls */}
      {totalPages > 1 && (
        <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '16px', marginTop: '24px' }}>
          <button className="btn btn-secondary btn-sm" disabled={page === 1} onClick={() => setPage(page - 1)}>Prev</button>
          <span>Page {page} of {totalPages}</span>
          <button className="btn btn-secondary btn-sm" disabled={page === totalPages} onClick={() => setPage(page + 1)}>Next</button>
        </div>
      )}

      {/* Create / Edit Modal Dialog */}
      {showModal && (
        <div className="modal-overlay">
          <div className="modal-content" style={{ maxWidth: '640px' }}>
            <h2 className="modal-title">{editingProduct ? 'Edit Product details' : 'Create New Product'}</h2>
            
            <form onSubmit={handleSubmit}>
              <div className="grid-2">
                <div className="form-group">
                  <label className="form-label">Product Title</label>
                  <input
                    type="text"
                    className="form-control"
                    placeholder="e.g. iPhone 15 Pro"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Brand Name</label>
                  <input
                    type="text"
                    className="form-control"
                    placeholder="e.g. Apple"
                    value={brand}
                    onChange={(e) => setBrand(e.target.value)}
                    required
                  />
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Product Description</label>
                <textarea
                  className="form-control"
                  rows="3"
                  placeholder="Detailed specifications, features, sizes..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  required
                />
              </div>

              <div className="grid-2">
                <div className="form-group">
                  <label className="form-label">Price ($)</label>
                  <input
                    type="number"
                    step="0.01"
                    className="form-control"
                    placeholder="999.00"
                    value={price}
                    onChange={(e) => setPrice(e.target.value)}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Initial Stock Level</label>
                  <input
                    type="number"
                    className="form-control"
                    placeholder="50"
                    value={stock}
                    onChange={(e) => setStock(e.target.value)}
                    required
                  />
                </div>
              </div>

              <div className="grid-2">
                <div className="form-group">
                  <label className="form-label">Category</label>
                  <select
                    className="form-control"
                    value={categoryId}
                    onChange={(e) => setCategoryId(e.target.value)}
                    required
                  >
                    <option value="">Select a category</option>
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>{c.name}</option>
                    ))}
                  </select>
                </div>
                
                <div className="form-group" style={{ flexDirection: 'row', alignItems: 'center', gap: '8px', height: '100%', marginTop: '20px' }}>
                  <input
                    type="checkbox"
                    id="isFeaturedCheck"
                    checked={isFeatured}
                    onChange={(e) => setIsFeatured(e.target.checked)}
                    style={{ width: '18px', height: '18px', accentColor: 'var(--primary)' }}
                  />
                  <label htmlFor="isFeaturedCheck" style={{ cursor: 'pointer', fontWeight: 500 }}>
                    Mark as Featured Highlight
                  </label>
                </div>
              </div>

              {/* Uploads */}
              <div className="form-group" style={{ marginTop: '10px' }}>
                <label className="form-label">Brand Logo (Optional)</label>
                <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                  <label
                    style={{
                      flex: 1,
                      border: '1px dashed var(--border)',
                      borderRadius: 'var(--radius-md)',
                      padding: '12px',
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
                    <Upload size={16} />
                    <span>Choose file</span>
                    <input type="file" accept="image/*" onChange={handleBrandLogoChange} style={{ display: 'none' }} />
                  </label>
                  {brandLogoPreview && (
                    <img
                      src={brandLogoPreview}
                      alt="Brand Logo"
                      style={{ height: '40px', maxWidth: '80px', objectFit: 'contain', border: '1px solid var(--border)', padding: '2px', background: 'white' }}
                    />
                  )}
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">
                  Product Images {editingProduct ? '(Add new files, max 5 total)' : '(Upload files, max 5)'}
                </label>
                <label
                  style={{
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
                    background: 'var(--bg-tertiary)',
                    marginBottom: '12px'
                  }}
                >
                  <Upload size={16} />
                  <span>Choose multiple images</span>
                  <input type="file" accept="image/*" multiple onChange={handleProductImagesChange} style={{ display: 'none' }} />
                </label>

                {/* Previews & deletion */}
                <div className="image-preview-grid">
                  {productImagePreviews.map((url, index) => {
                    const isExisting = editingProduct && url.includes('/uploads/');
                    return (
                      <div key={index} className="image-preview-item">
                        <img src={url} alt={`Preview ${index}`} />
                        {isExisting && (
                          <button
                            type="button"
                            className="remove-preview"
                            onClick={() => handleDeleteExistingImage(index)}
                            title="Delete this image permanently"
                          >
                            <X size={12} />
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              <div style={{ display: 'flex', gap: '12px', marginTop: '24px' }}>
                <button type="submit" className="btn btn-primary" disabled={submitting}>
                  {submitting ? 'Saving...' : editingProduct ? 'Save Changes' : 'Create Product'}
                </button>
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminProducts;
