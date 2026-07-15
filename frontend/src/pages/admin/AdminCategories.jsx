import React, { useState, useEffect } from 'react';
import api from '../../utils/api';
import { useAuth } from '../../context/AuthContext';
import { Plus, Edit, Trash2, CheckCircle2, XCircle, Upload, Image as ImageIcon } from 'lucide-react';

const AdminCategories = () => {
  const { showToast } = useAuth();
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);

  // Form states
  const [showModal, setShowModal] = useState(false);
  const [editingCategory, setEditingCategory] = useState(null);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [isActive, setIsActive] = useState(true);
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const fetchCategories = async () => {
    setLoading(true);
    try {
      const response = await api.get('/category/getAll-categories');
      if (response.data && !response.data.error) {
        setCategories(response.data.data || []);
      }
    } catch (error) {
      console.error('Error fetching categories', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCategories();
  }, []);

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setImageFile(file);
      setImagePreview(URL.createObjectURL(file));
    }
  };

  const handleEditClick = (cat) => {
    setEditingCategory(cat);
    setName(cat.name);
    setDescription(cat.description || '');
    setIsActive(cat.isActive);
    setImageFile(null);
    setImagePreview(cat.image ? `http://localhost:3000/uploads/${cat.image}` : '');
    setShowModal(true);
  };

  const handleCreateClick = () => {
    setEditingCategory(null);
    setName('');
    setDescription('');
    setIsActive(true);
    setImageFile(null);
    setImagePreview('');
    setShowModal(true);
  };

  const handleDelete = async (catId) => {
    if (!window.confirm('Are you sure you want to delete this category?')) return;
    try {
      const response = await api.delete(`/category/delete-categories/${catId}`);
      if (!response.data.error) {
        showToast('Category deleted successfully!', 'success');
        await fetchCategories();
      }
    } catch (error) {
      showToast(error.response?.data?.message || 'Could not delete category', 'danger');
    }
  };

  const handleToggleStatus = async (catId) => {
    try {
      const response = await api.patch(`/category/toggle-categories/${catId}`);
      if (!response.data.error) {
        showToast('Category status updated!', 'success');
        await fetchCategories();
      }
    } catch (error) {
      showToast('Could not toggle category status.', 'danger');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!name.trim()) return;

    setSubmitting(true);
    try {
      const formData = new FormData();
      formData.append('name', name);
      formData.append('description', description);
      formData.append('isActive', isActive);
      if (imageFile) {
        formData.append('image', imageFile);
      }

      let response;
      if (editingCategory) {
        // Edit is POST endpoint: /api/category/update-categories/:id
        response = await api.post(`/category/update-categories/${editingCategory.id}`, formData, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
      } else {
        // Create is POST endpoint: /api/category/create-category
        response = await api.post('/category/create-category', formData, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
      }

      if (!response.data.error) {
        showToast(editingCategory ? 'Category updated!' : 'Category created!', 'success');
        setShowModal(false);
        await fetchCategories();
      } else {
        showToast(response.data.message || 'Action failed', 'danger');
      }
    } catch (error) {
      showToast(error.response?.data?.message || 'Error processing category', 'danger');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
        <div>
          <h1 style={{ WebkitTextFillColor: 'initial', background: 'none', color: 'white', fontSize: '2rem', margin: 0 }}>
            Manage Categories
          </h1>
          <p style={{ margin: 0 }}>Create and organize category taxonomy for products.</p>
        </div>
        <button className="btn btn-primary" onClick={handleCreateClick}>
          <Plus size={18} /> Create Category
        </button>
      </div>

      {loading ? (
        <p>Loading category data...</p>
      ) : categories.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: '60px' }}>
          <h3>No categories created yet.</h3>
          <p>Click "Create Category" to get started.</p>
        </div>
      ) : (
        <div className="table-responsive">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Image</th>
                <th>Category Name</th>
                <th>Description</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {categories.map((cat) => (
                <tr key={cat.id}>
                  <td>
                    {cat.image ? (
                      <img
                        src={`http://localhost:3000/uploads/${cat.image}`}
                        alt={cat.name}
                        style={{ width: '40px', height: '40px', objectFit: 'cover', borderRadius: 'var(--radius-sm)' }}
                      />
                    ) : (
                      <div style={{ width: '40px', height: '40px', background: 'var(--bg-tertiary)', borderRadius: 'var(--radius-sm)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        <ImageIcon size={18} />
                      </div>
                    )}
                  </td>
                  <td style={{ fontWeight: 600, color: 'white' }}>{cat.name}</td>
                  <td>{cat.description || <span style={{ color: 'var(--text-muted)' }}>No description</span>}</td>
                  <td>
                    <button
                      onClick={() => handleToggleStatus(cat.id)}
                      style={{ background: 'none', border: 'none', cursor: 'pointer', display: 'flex' }}
                      title="Click to toggle status"
                    >
                      {cat.isActive ? (
                        <span className="badge badge-success" style={{ gap: '4px' }}>
                          <CheckCircle2 size={12} /> Active
                        </span>
                      ) : (
                        <span className="badge badge-danger" style={{ gap: '4px' }}>
                          <XCircle size={12} /> Inactive
                        </span>
                      )}
                    </button>
                  </td>
                  <td>
                    <div style={{ display: 'flex', gap: '8px' }}>
                      <button className="btn btn-secondary btn-sm" onClick={() => handleEditClick(cat)} style={{ padding: '6px' }} title="Edit">
                        <Edit size={14} />
                      </button>
                      <button className="btn btn-danger btn-sm" onClick={() => handleDelete(cat.id)} style={{ padding: '6px' }} title="Delete">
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

      {/* Create/Edit Modal Dialog */}
      {showModal && (
        <div className="modal-overlay">
          <div className="modal-content">
            <h2 className="modal-title">{editingCategory ? 'Modify Category' : 'Create New Category'}</h2>
            
            <form onSubmit={handleSubmit}>
              <div className="form-group">
                <label className="form-label">Category Name</label>
                <input
                  type="text"
                  className="form-control"
                  placeholder="e.g. Smartphones, Electronics"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label">Description (Optional)</label>
                <textarea
                  className="form-control"
                  rows="3"
                  placeholder="Short description of the category..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                />
              </div>

              <div className="form-group">
                <label className="form-label">Category Icon / Image</label>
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
                    <Upload size={18} />
                    <span>Upload image</span>
                    <input type="file" accept="image/*" onChange={handleFileChange} style={{ display: 'none' }} />
                  </label>
                  {imagePreview && (
                    <img
                      src={imagePreview}
                      alt="Preview"
                      style={{ width: '60px', height: '60px', borderRadius: 'var(--radius-sm)', objectFit: 'cover', border: '1px solid var(--border)' }}
                    />
                  )}
                </div>
              </div>

              <div className="form-group" style={{ flexDirection: 'row', alignItems: 'center', gap: '10px', marginTop: '10px' }}>
                <input
                  type="checkbox"
                  id="isActiveCheck"
                  checked={isActive}
                  onChange={(e) => setIsActive(e.target.checked)}
                  style={{ accentColor: 'var(--primary)', width: '18px', height: '18px' }}
                />
                <label htmlFor="isActiveCheck" style={{ cursor: 'pointer', fontWeight: 500 }}>
                  Make category active immediately
                </label>
              </div>

              <div style={{ display: 'flex', gap: '12px', marginTop: '24px' }}>
                <button type="submit" className="btn btn-primary" disabled={submitting}>
                  {submitting ? 'Saving...' : editingCategory ? 'Save Changes' : 'Create Category'}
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

export default AdminCategories;
