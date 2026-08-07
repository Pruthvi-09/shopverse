import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { User, Phone, Mail, Award, MapPin, Plus, ListCollapse, History, ArrowRight, Trash2 } from 'lucide-react';

const Profile = () => {
  const { user, addAddress, removeAddress, fetchCurrentUser } = useAuth();
  
  // New address state
  const [showForm, setShowForm] = useState(false);
  const [phone, setPhone] = useState('');
  const [addressLine1, setAddressLine1] = useState('');
  const [addressLine2, setAddressLine2] = useState('');
  const [city, setCity] = useState('');
  const [state, setState] = useState('');
  const [country, setCountry] = useState('India');
  const [pincode, setPincode] = useState('');
  const [loading, setLoading] = useState(false);

  if (!user) return null;

  const handleAddAddress = async (e) => {
    e.preventDefault();
    setLoading(true);
    const result = await addAddress({
      phone,
      addressLine1,
      addressLine2,
      city,
      state,
      country,
      pincode,
    });
    setLoading(false);
    if (result.success) {
      setShowForm(false);
      setPhone('');
      setAddressLine1('');
      setAddressLine2('');
      setCity('');
      setState('');
      setPincode('');
      await fetchCurrentUser();
    }
  };

  const handleRemoveAddress = async (addressId) => {
    if (window.confirm('Are you sure you want to delete this address?')) {
      await removeAddress(addressId);
    }
  };

  const addresses = user.Address || [];
  const transactions = user.pointsTransactions || [];

  return (
    <div className="container">
      <h1>Account Overview</h1>
      <p style={{ marginBottom: '32px' }}>
        {user.role === 'admin' ? 'Administrator account details' : 'Manage address directories and review loyalty points status.'}
      </p>

      {/* Top Section: Profile Info and Points */}
      <div style={{ display: 'grid', gridTemplateColumns: user.role === 'admin' ? '1fr' : 'repeat(auto-fit, minmax(300px, 1fr))', gap: '30px', marginBottom: '40px' }}>
        {/* User Card */}
        <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
            {user.profile ? (
              <img
                src={`http://localhost:3000/uploads/${user.profile}`}
                alt={user.name}
                style={{ width: '80px', height: '80px', borderRadius: '50%', objectFit: 'cover', border: '2px solid var(--primary)' }}
                onError={(e) => {
                  e.target.onerror = null;
                  e.target.src = 'https://api.dicebear.com/7.x/adventurer/svg?seed=' + user.name;
                }}
              />
            ) : (
              <img
                src={'https://api.dicebear.com/7.x/adventurer/svg?seed=' + user.name}
                alt={user.name}
                style={{ width: '80px', height: '80px', borderRadius: '50%', objectFit: 'cover', border: '2px solid var(--primary)' }}
              />
            )}
            <div>
              <h2 style={{ margin: 0, fontSize: '1.5rem', color: 'white' }}>{user.name}</h2>
              <span className="badge badge-primary" style={{ marginTop: '4px' }}>{user.role}</span>
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', borderTop: '1px solid var(--border)', paddingTop: '16px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: '0.95rem' }}>
              <Mail size={16} className="text-primary" />
              <span>{user.email}</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: '0.95rem' }}>
              <Phone size={16} className="text-primary" />
              <span>{user.phone}</span>
            </div>
          </div>
        </div>

        {/* Loyalty Points Card - Only for customers */}
        {user.role !== 'admin' && (
          <div className="points-balance-card">
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <span style={{ fontSize: '0.9rem', opacity: 0.85, fontWeight: 600, letterSpacing: '0.5px' }}>LOYALTY POINTS</span>
              <span style={{ fontSize: '3rem', fontWeight: 800, fontFamily: 'var(--font-heading)' }}>
                {user.loyaltyPoints}
              </span>
              <span style={{ fontSize: '0.85rem', opacity: 0.9 }}>
                Total Earned: {user.totalPointsEarned} points
              </span>
            </div>
            <Award size={64} style={{ opacity: 0.8 }} />
          </div>
        )}
      </div>

      {/* Middle Section: Addresses and Add Address - Only for customers */}
      {user.role !== 'admin' && (
        <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 0.8fr', gap: '30px', marginBottom: '40px', alignItems: 'start' }}>
          {/* Addresses list */}
          <div className="card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
              <h2 style={{ margin: 0, fontSize: '1.4rem' }}>Address Book</h2>
              {!showForm && (
                <button className="btn btn-secondary btn-sm" onClick={() => setShowForm(true)}>
                  <Plus size={14} /> Add New Address
                </button>
              )}
            </div>

            {addresses.length === 0 ? (
              <p style={{ textAlign: 'center', padding: '24px', color: 'var(--text-muted)' }}>No addresses saved yet. Use the add button to add shipping addresses.</p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                {addresses.map((addr) => (
                  <div key={addr.id} style={{ display: 'flex', gap: '12px', border: '1px solid var(--border)', background: 'var(--bg-tertiary)', padding: '16px', borderRadius: 'var(--radius-md)' }}>
                    <MapPin size={18} className="text-primary" style={{ flexShrink: 0, marginTop: '2px' }} />
                    <div>
                      <p style={{ fontWeight: 600, color: 'white', marginBottom: '4px' }}>
                        {addr.addressLine1}
                      </p>
                      {addr.addressLine2 && <p style={{ fontSize: '0.9rem', marginBottom: '4px' }}>{addr.addressLine2}</p>}
                      <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
                        {addr.city}, {addr.state} - {addr.pincode}, {addr.country}
                      </p>
                      <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginTop: '6px' }}>
                        Phone: {addr.phone}
                      </p>
                    </div>
                    <div style={{ marginLeft: 'auto' }}>
                      <button 
                        onClick={() => handleRemoveAddress(addr.id)} 
                        className="btn btn-sm" 
                        style={{ background: 'rgba(239, 68, 68, 0.1)', color: 'var(--danger)', padding: '6px 8px' }}
                        title="Delete Address"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Inline Add Address Form */}
          {showForm && (
            <div className="card">
              <h3 style={{ marginBottom: '16px' }}>New Shipping Address</h3>
              <form onSubmit={handleAddAddress}>
                <div className="form-group">
                  <label className="form-label">Phone</label>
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
                    placeholder="Flat/House, Road name"
                    value={addressLine1}
                    onChange={(e) => setAddressLine1(e.target.value)}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Address Line 2</label>
                  <input
                    type="text"
                    className="form-control"
                    placeholder="Area, Landmark"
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
                      value={country}
                      onChange={(e) => setCountry(e.target.value)}
                      required
                    />
                  </div>
                </div>

                <div style={{ display: 'flex', gap: '12px', marginTop: '20px' }}>
                  <button type="submit" className="btn btn-primary btn-sm" disabled={loading}>
                    {loading ? 'Adding...' : 'Save Address'}
                  </button>
                  <button type="button" className="btn btn-secondary btn-sm" onClick={() => setShowForm(false)}>
                    Cancel
                  </button>
                </div>
              </form>
            </div>
          )}
        </div>
      )}

      {/* Bottom Section: Points Ledger - Only for customers */}
      {user.role !== 'admin' && (
        <div className="card">
          <h2 style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '1.4rem', marginBottom: '20px' }}>
            <History size={20} className="text-accent" />
            Point Reward Ledger
          </h2>
          {transactions.length === 0 ? (
            <p style={{ textAlign: 'center', padding: '24px', color: 'var(--text-muted)' }}>No point transactions recorded yet. Place orders to earn points.</p>
          ) : (
            <div className="table-responsive">
              <table className="admin-table" style={{ margin: 0 }}>
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Transaction Type</th>
                    <th>Points</th>
                    <th>Transaction Reason</th>
                  </tr>
                </thead>
                <tbody>
                  {transactions.map((tx) => (
                    <tr key={tx.id}>
                      <td>{new Date(tx.createdAt).toLocaleDateString()}</td>
                      <td>
                        <span className={`badge ${tx.type === 'earned' ? 'badge-success' : tx.type === 'refunded' ? 'badge-primary' : 'badge-danger'}`}>
                          {tx.type}
                        </span>
                      </td>
                      <td style={{ fontWeight: 'bold', color: tx.points > 0 ? 'var(--success)' : 'var(--danger)' }}>
                        {tx.points > 0 ? `+${tx.points}` : tx.points}
                      </td>
                      <td>{tx.reason}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default Profile;
