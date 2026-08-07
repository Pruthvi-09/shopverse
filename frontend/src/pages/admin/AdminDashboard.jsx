import React, { useState, useEffect } from 'react';
import api from '../../utils/api';
import { DollarSign, ShoppingCart, Users, Package, AlertTriangle, TrendingUp, Star } from 'lucide-react';

const AdminDashboard = () => {
  const [stats, setStats] = useState(null);
  const [revenueData, setRevenueData] = useState([]);
  const [topProducts, setTopProducts] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchDashboardData = async () => {
    setLoading(true);
    try {
      const statsRes = await api.get('/admin-dashboard/dashboard');
      const revRes = await api.get('/admin-dashboard/revenue?period=daily');
      const topRes = await api.get('/admin-dashboard/products/top?limit=5');

      if (statsRes.data && !statsRes.data.error) setStats(statsRes.data.stats);
      if (revRes.data && !revRes.data.error) setRevenueData(revRes.data.data || []);
      if (topRes.data && !topRes.data.error) setTopProducts(topRes.data.topProducts || []);
    } catch (error) {
      console.error('Error fetching admin dashboard data', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, []);

  if (loading) {
    return <p>Analyzing ShopVerse dashboard operations...</p>;
  }

  // Find max revenue value to scale CSS chart bars proportionally
  const maxRevenue = revenueData.reduce((max, item) => Math.max(max, parseFloat(item.revenue || 0)), 1);

  return (
    <div>
      <h1 style={{ WebkitTextFillColor: 'initial', background: 'none', color: 'white', fontSize: '2rem', marginBottom: '8px' }}>
        Dashboard Overview
      </h1>
      <p style={{ marginBottom: '32px' }}>Real-time business performance analytics.</p>

      {/* Stats Cards */}
      {stats && (
        <div className="admin-stats-grid">
          <div className="stat-card">
            <div>
              <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>TOTAL REVENUE</span>
              <div className="stat-value">₹{Number(stats.totalRevenue).toFixed(2)}</div>
            </div>
            <div className="stat-icon" style={{ background: 'var(--success-glow)', color: 'var(--success)' }}>
              <DollarSign size={24} />
            </div>
          </div>

          <div className="stat-card">
            <div>
              <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>TOTAL ORDERS</span>
              <div className="stat-value">{stats.totalOrders}</div>
              <span style={{ fontSize: '0.8rem', color: 'var(--warning)' }}>{stats.pendingOrders} Pending</span>
            </div>
            <div className="stat-icon">
              <ShoppingCart size={24} />
            </div>
          </div>

          <div className="stat-card">
            <div>
              <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>ACTIVE CLIENTS</span>
              <div className="stat-value">{stats.totalUsers}</div>
            </div>
            <div className="stat-icon" style={{ background: 'var(--accent-glow)', color: 'var(--accent)' }}>
              <Users size={24} />
            </div>
          </div>

          <div className="stat-card">
            <div>
              <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>CATALOG PRODUCTS</span>
              <div className="stat-value">{stats.totalProducts}</div>
              {stats.lowStockProducts > 0 && (
                <span style={{ fontSize: '0.8rem', color: 'var(--danger)', display: 'flex', alignItems: 'center', gap: '4px', marginTop: '4px' }}>
                  <AlertTriangle size={12} /> {stats.lowStockProducts} Low Stock Items
                </span>
              )}
            </div>
            <div className="stat-icon" style={{ background: 'rgba(245, 158, 11, 0.1)', color: 'var(--warning)' }}>
              <Package size={24} />
            </div>
          </div>
        </div>
      )}

      {/* Analytics Row */}
      <div className="analytics-grid">
        {/* Revenue chart (daily) */}
        <div className="card">
          <h2 style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '1.25rem', marginBottom: '20px' }}>
            <TrendingUp size={20} className="text-primary" /> Daily Revenue Performance
          </h2>
          {revenueData.length === 0 ? (
            <p style={{ textAlign: 'center', padding: '40px', color: 'var(--text-muted)' }}>No completed sales recorded for this period.</p>
          ) : (
            <div style={{ marginTop: '10px' }}>
              {revenueData.slice(-6).map((item, idx) => {
                const pct = (parseFloat(item.revenue) / maxRevenue) * 100;
                return (
                  <div key={idx} className="analytics-bar-item">
                    <div className="analytics-bar-label">
                      <span style={{ fontWeight: 600 }}>{item.date}</span>
                      <span style={{ color: 'white', fontWeight: 700 }}>
                        ₹{Number(item.revenue).toFixed(2)} ({item.orderCount} orders)
                      </span>
                    </div>
                    <div className="analytics-bar-track">
                      <div className="analytics-bar-fill" style={{ width: `${Math.max(pct, 5)}%` }}></div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Top selling products */}
        <div className="card">
          <h2 style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '1.25rem', marginBottom: '20px' }}>
            <Star size={20} className="text-warning" /> Top Sellers
          </h2>
          {topProducts.length === 0 ? (
            <p style={{ textAlign: 'center', padding: '40px', color: 'var(--text-muted)' }}>No product sales recorded yet.</p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              {topProducts.map((p, idx) => (
                <div key={idx} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: idx < topProducts.length - 1 ? '1px solid var(--border)' : 'none', paddingBottom: '12px' }}>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontWeight: 600, color: 'white' }}>{p.productName}</div>
                    <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                      Total Sales: {p.totalSales} items sold
                    </div>
                  </div>
                  <div style={{ fontWeight: 700, color: 'white' }}>
                    ₹{Number(p.totalRevenue).toFixed(2)}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default AdminDashboard;
