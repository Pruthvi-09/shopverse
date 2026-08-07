import React, { useState, useEffect } from 'react';
import api from '../../utils/api';
import { useAuth } from '../../context/AuthContext';
import { Users, Award, ShieldAlert, Award as AwardIcon, X, Trash2 } from 'lucide-react';

const AdminUsers = () => {
  const { user: currentUser, showToast } = useAuth();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);

  // Points Modal States
  const [selectedUser, setSelectedUser] = useState(null);
  const [showPointsModal, setShowPointsModal] = useState(false);
  const [pointsVal, setPointsVal] = useState('');
  const [pointsType, setPointsType] = useState('add'); // 'add' or 'deduct'
  const [pointsReason, setPointsReason] = useState('');
  const [submittingPoints, setSubmittingPoints] = useState(false);

  const fetchUsers = async () => {
    setLoading(true);
    try {
      const response = await api.get('/admin-user');
      if (response.data && !response.data.error) {
        setUsers(response.data.users || []);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  const handlePointsClick = (usr) => {
    setSelectedUser(usr);
    setPointsVal('');
    setPointsType('add');
    setPointsReason('');
    setShowPointsModal(true);
  };

  const handlePointsSubmit = async (e) => {
    e.preventDefault();
    if (!selectedUser) return;
    const parsedPoints = parseInt(pointsVal);
    if (isNaN(parsedPoints) || parsedPoints < 1) {
      showToast('Points must be a positive integer.', 'warning');
      return;
    }
    if (!pointsReason.trim()) {
      showToast('Reason is required.', 'warning');
      return;
    }

    setSubmittingPoints(true);
    try {
      // Endpoint PATCH: /api/admin-user/:userId/points
      const response = await api.patch(`/admin-user/${selectedUser.id}/points`, {
        points: parsedPoints,
        type: pointsType,
        reason: pointsReason,
      });

      if (!response.data.error) {
        showToast('User loyalty points updated!', 'success');
        setShowPointsModal(false);
        await fetchUsers();
      }
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to update points.', 'danger');
    } finally {
      setSubmittingPoints(false);
    }
  };

  const handleDeleteUser = async (userId) => {
    if (!window.confirm('Are you sure you want to remove this user? This action cannot be undone.')) return;
    try {
      const response = await api.delete(`/admin-user/delete/${userId}`);
      if (response.data && !response.data.error) {
        showToast('User removed successfully!', 'success');
        await fetchUsers();
      } else {
        showToast(response.data?.message || 'Failed to remove user.', 'danger');
      }
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to remove user.', 'danger');
    }
  };

  return (
    <div>
      <h1 style={{ WebkitTextFillColor: 'initial', background: 'none', color: 'white', fontSize: '2rem', marginBottom: '8px' }}>
        Manage Users
      </h1>
      <p style={{ marginBottom: '32px' }}>Review user directory roles and adjust loyalty reward balance.</p>

      {loading ? (
        <p>Loading user list...</p>
      ) : users.length === 0 ? (
        <p>No user accounts found in database.</p>
      ) : (
        <div className="table-responsive">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Avatar</th>
                <th>Name</th>
                <th>Email</th>
                <th>Phone</th>
                <th>Role</th>
                <th>Points Balance</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {users.map((usr) => (
                <tr key={usr.id}>
                  <td>
                    {usr.profile ? (
                      <img
                        src={`http://localhost:3000/uploads/${usr.profile}`}
                        alt={usr.name}
                        style={{ width: '36px', height: '36px', borderRadius: '50%', objectFit: 'cover' }}
                        onError={(e) => {
                          e.target.onerror = null;
                          e.target.src = 'https://api.dicebear.com/7.x/adventurer/svg?seed=' + usr.name;
                        }}
                      />
                    ) : (
                      <img
                        src={'https://api.dicebear.com/7.x/adventurer/svg?seed=' + usr.name}
                        alt="Default Profile"
                        style={{ width: '36px', height: '36px', borderRadius: '50%' }}
                      />
                    )}
                  </td>
                  <td style={{ fontWeight: 600, color: 'white' }}>{usr.name}</td>
                  <td>{usr.email}</td>
                  <td>{usr.phone}</td>
                  <td>
                    <span className={`badge ${usr.role === 'admin' ? 'badge-primary' : 'badge-secondary'}`}>
                      {usr.role}
                    </span>
                  </td>
                  <td style={{ fontWeight: 'bold', color: 'white' }}>{usr.loyaltyPoints} pts</td>
                  <td>
                    <div style={{ display: 'flex', gap: '8px' }}>
                      <button
                        className="btn btn-secondary btn-sm"
                        style={{ display: 'flex', alignItems: 'center', gap: '4px' }}
                        onClick={() => handlePointsClick(usr)}
                      >
                        <Award size={14} /> Adjust Points
                      </button>
                      {currentUser && usr.id !== currentUser.id && (
                        <button
                          className="btn btn-danger btn-sm"
                          style={{ display: 'flex', alignItems: 'center', gap: '4px' }}
                          onClick={() => handleDeleteUser(usr.id)}
                        >
                          <Trash2 size={14} /> Remove User
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Adjust Points Modal */}
      {showPointsModal && selectedUser && (
        <div className="modal-overlay">
          <div className="modal-content" style={{ maxWidth: '440px' }}>
            <button className="modal-close" onClick={() => setShowPointsModal(false)}>
              <X size={20} />
            </button>
            <h2 className="modal-title">Adjust Loyalty Points</h2>
            <div style={{ marginBottom: '16px', background: 'var(--bg-tertiary)', padding: '12px', borderRadius: 'var(--radius-md)', border: '1px solid var(--border)' }}>
              <div style={{ fontSize: '0.9rem' }}>User: <strong style={{ color: 'white' }}>{selectedUser.name}</strong></div>
              <div style={{ fontSize: '0.9rem' }}>Current Balance: <strong style={{ color: 'var(--accent)' }}>{selectedUser.loyaltyPoints} pts</strong></div>
            </div>

            <form onSubmit={handlePointsSubmit}>
              <div className="form-group">
                <label className="form-label">Adjustment Type</label>
                <select
                  className="form-control"
                  value={pointsType}
                  onChange={(e) => setPointsType(e.target.value)}
                >
                  <option value="add">Add Points (+)</option>
                  <option value="deduct">Deduct Points (-)</option>
                </select>
              </div>

              <div className="form-group">
                <label className="form-label">Points Quantity</label>
                <input
                  type="number"
                  className="form-control"
                  placeholder="e.g. 500"
                  value={pointsVal}
                  onChange={(e) => setPointsVal(e.target.value)}
                  min="1"
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label">Reason for Modification</label>
                <input
                  type="text"
                  className="form-control"
                  placeholder="e.g. Goodwill support gesture, Refund adjustment"
                  value={pointsReason}
                  onChange={(e) => setPointsReason(e.target.value)}
                  required
                />
              </div>

              <div style={{ display: 'flex', gap: '12px', marginTop: '24px' }}>
                <button type="submit" className="btn btn-primary" style={{ flex: 1 }} disabled={submittingPoints}>
                  {submittingPoints ? 'Processing...' : 'Apply Adjustment'}
                </button>
                <button type="button" className="btn btn-secondary" onClick={() => setShowPointsModal(false)}>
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

export default AdminUsers;
