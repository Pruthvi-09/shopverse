import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import api from '../utils/api';
import { Search, Sparkles, SlidersHorizontal, Heart, ShoppingCart, ArrowUpDown, ChevronLeft, ChevronRight } from 'lucide-react';

const Home = () => {
  const { user } = useAuth();
  const { toggleWishlist, wishlist, addToCart } = useCart();
  const navigate = useNavigate();

  const [products, setProducts] = useState([]);
  const [featuredProducts, setFeaturedProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [brands, setBrands] = useState([]);
  
  // Search & Filter State
  const [searchQuery, setSearchQuery] = useState('');
  const [isAiSearch, setIsAiSearch] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState(null);
  const [selectedBrand, setSelectedBrand] = useState(null);
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [sortBy, setSortBy] = useState('createdAt');
  const [sortOrder, setSortOrder] = useState('DESC');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  
  const [loading, setLoading] = useState(false);
  const [loadingFeatured, setLoadingFeatured] = useState(false);
  const [showFilters, setShowFilters] = useState(false);

  // Fetch Categories
  const fetchCategories = async () => {
    try {
      const response = await api.get('/category/getAll-categories');
      if (response.data && !response.data.error) {
        setCategories(response.data.data || []);
      }
    } catch (error) {
      console.error('Error fetching categories', error);
    }
  };

  // Fetch Brands
  const fetchBrands = async () => {
    try {
      const response = await api.get('/product/get-brands');
      if (response.data && !response.data.error) {
        setBrands(response.data.data || []);
      }
    } catch (error) {
      console.error('Error fetching brands', error);
    }
  };

  // Fetch Featured Products
  const fetchFeaturedProducts = async () => {
    setLoadingFeatured(true);
    try {
      const response = await api.get('/product/get-featured-products?limit=4');
      if (response.data && !response.data.error) {
        setFeaturedProducts(response.data.data.prducts || []);
      }
    } catch (error) {
      console.error('Error fetching featured products', error);
    } finally {
      setLoadingFeatured(false);
    }
  };

  // Fetch Products
  const fetchProducts = async () => {
    if (!user) return;
    setLoading(true);
    try {
      if (isAiSearch && searchQuery.trim()) {
        // AI Search Endpoint
        const response = await api.get(`/product/ai-search?query=${encodeURIComponent(searchQuery)}`);
        if (response.data && !response.data.error) {
          setProducts(response.data.data.results || []);
          setTotalPages(1);
          setPage(1);
        }
      } else {
        // Standard Search & Filtering
        let url = `/product/getAllProduct?page=${page}&limit=8&sortBy=${sortBy}&order=${sortOrder}`;
        if (selectedCategory) url += `&categoryId=${selectedCategory}`;
        if (selectedBrand) url += `&brand=${encodeURIComponent(selectedBrand)}`;
        if (minPrice) url += `&minPrice=${minPrice}`;
        if (maxPrice) url += `&maxPrice=${maxPrice}`;
        if (searchQuery.trim()) url += `&search=${encodeURIComponent(searchQuery)}`;

        const response = await api.get(url);
        if (response.data && !response.data.error) {
          setProducts(response.data.data.prducts || []);
          setTotalPages(response.data.data.pagination?.totalPages || 1);
        }
      }
    } catch (error) {
      console.error('Error fetching products', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user) {
      fetchCategories();
      fetchBrands();
      fetchFeaturedProducts();
    } else {
      navigate('/auth');
    }
  }, [user]);

  useEffect(() => {
    if (user) {
      fetchProducts();
    }
  }, [user, page, selectedCategory, selectedBrand, sortBy, sortOrder]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setPage(1);
    fetchProducts();
  };

  const handleClearFilters = () => {
    setSelectedCategory(null);
    setSelectedBrand(null);
    setMinPrice('');
    setMaxPrice('');
    setSearchQuery('');
    setIsAiSearch(false);
    setSortBy('createdAt');
    setSortOrder('DESC');
    setPage(1);
  };

  const isInWishlist = (productId) => {
    return wishlist.some((w) => w.productId === productId || w.product?.id === productId);
  };

  return (
    <div className="container">
      {/* Hero Banner */}
      <div className="hero-section">
        <h1 className="hero-title">Discover the Future of Shopping</h1>
        <p style={{ maxWidth: '600px', margin: '0 auto 24px auto', fontSize: '1.1rem' }}>
          Explore premium tech, fashion, and lifestyle brands. Powered by intelligence.
        </p>

        {/* Search Bar Form */}
        <form onSubmit={handleSearchSubmit} className="search-bar-container">
          <div style={{ position: 'relative', flex: 1 }}>
            <span style={{ position: 'absolute', left: '14px', top: '14px', color: 'var(--text-muted)' }}>
              {isAiSearch ? <Sparkles size={20} className="text-accent animate-pulse" /> : <Search size={20} />}
            </span>
            <input
              type="text"
              className="form-control"
              placeholder={isAiSearch ? "Ask AI (e.g. 'Show me affordable phones under 500')" : "Search products, brands, descriptions..."}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              style={{
                paddingLeft: '48px',
                paddingRight: '120px',
                borderColor: isAiSearch ? 'var(--accent)' : 'var(--border)',
                boxShadow: isAiSearch ? '0 0 15px var(--accent-glow)' : 'none',
              }}
            />
            <button
              type="button"
              className={`btn btn-sm ${isAiSearch ? 'btn-accent' : 'btn-secondary'}`}
              onClick={() => setIsAiSearch(!isAiSearch)}
              style={{
                position: 'absolute',
                right: '8px',
                top: '7px',
                display: 'flex',
                alignItems: 'center',
                gap: '4px',
              }}
            >
              <Sparkles size={14} />
              {isAiSearch ? 'AI Mode' : 'AI Search'}
            </button>
          </div>
          <button type="submit" className="btn btn-primary">Search</button>
        </form>
      </div>

      {/* Categories Horizontal Scroll */}
      <div className="categories-scroll">
        <div
          className={`category-pill ${selectedCategory === null ? 'active' : ''}`}
          onClick={() => { setSelectedCategory(null); setPage(1); }}
        >
          All Categories
        </div>
        {categories.map((cat) => (
          <div
            key={cat.id}
            className={`category-pill ${selectedCategory === cat.id ? 'active' : ''}`}
            onClick={() => { setSelectedCategory(cat.id); setPage(1); }}
          >
            {cat.image && (
              <img
                src={`http://localhost:3000/uploads/${cat.image}`}
                alt={cat.name}
                onError={(e) => { e.target.style.display = 'none'; }}
              />
            )}
            {cat.name}
          </div>
        ))}
      </div>

      {/* Featured Products Section */}
      {featuredProducts.length > 0 && (
        <div style={{ marginBottom: '50px' }}>
          <h2 style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Sparkles size={22} className="text-warning" />
            Featured Highlights
          </h2>
          {loadingFeatured ? (
            <p>Loading highlights...</p>
          ) : (
            <div className="product-grid" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))' }}>
              {featuredProducts.map((prod) => {
                const imgArray = prod.images ? (typeof prod.images === 'string' ? JSON.parse(prod.images) : prod.images) : [];
                const firstImg = imgArray.length > 0 ? `http://localhost:3000/uploads/${imgArray[0]}` : 'https://placehold.co/300x300?text=No+Image';

                return (
                  <div key={prod.id} className="card product-card" onClick={() => navigate(`/product/${prod.id}`)} style={{ cursor: 'pointer' }}>
                    <div className="product-image-wrapper">
                      <img src={firstImg} alt={prod.name} />
                      {user?.role !== 'admin' && (
                        <button
                          className={`wishlist-toggle ${isInWishlist(prod.id) ? 'active' : ''}`}
                          onClick={(e) => {
                            e.stopPropagation();
                            toggleWishlist(prod.id);
                          }}
                        >
                          <Heart size={18} fill={isInWishlist(prod.id) ? 'currentColor' : 'none'} />
                        </button>
                      )}
                    </div>
                    <span className="product-brand">{prod.brand}</span>
                    <h3 className="product-title">{prod.name}</h3>
                    <div className="product-rating">★ {prod.rating ? Number(prod.rating).toFixed(1) : '5.0'}</div>
                    <div className="product-price-row">
                      <span className="product-price">₹{Number(prod.price).toFixed(2)}</span>
                      <button
                        className="btn btn-primary btn-sm"
                        onClick={(e) => {
                          e.stopPropagation();
                          addToCart(prod.id, 1);
                        }}
                      >
                        <ShoppingCart size={14} /> Add
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Main Filter and Products List Section */}
      <div>
        <div style={{ display: 'flex', justifyContent: 'between', alignItems: 'center', flexWrap: 'wrap', gap: '16px', marginBottom: '24px' }}>
          <div>
            <h2>Explore Store Catalog</h2>
            <p style={{ margin: 0 }}>Showing matches in real-time</p>
          </div>

          <div style={{ display: 'flex', gap: '12px', marginLeft: 'auto' }}>
            <button
              className={`btn btn-secondary ${showFilters ? 'active' : ''}`}
              onClick={() => setShowFilters(!showFilters)}
            >
              <SlidersHorizontal size={18} />
              Filters
            </button>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', background: 'var(--bg-secondary)', border: '1px solid var(--border)', borderRadius: 'var(--radius-md)', padding: '0 12px' }}>
              <ArrowUpDown size={16} style={{ color: 'var(--text-secondary)' }} />
              <select
                value={`${sortBy}-${sortOrder}`}
                onChange={(e) => {
                  const [field, order] = e.target.value.split('-');
                  setSortBy(field);
                  setSortOrder(order);
                  setPage(1);
                }}
                style={{ background: 'none', border: 'none', color: 'white', outline: 'none', cursor: 'pointer', padding: '10px 0' }}
              >
                <option value="createdAt-DESC">Newest First</option>
                <option value="price-ASC">Price: Low to High</option>
                <option value="price-DESC">Price: High to Low</option>
                <option value="rating-DESC">Highest Rated</option>
              </select>
            </div>
          </div>
        </div>

        {/* Collapsible Filters Bar */}
        {showFilters && (
          <div className="card" style={{ marginBottom: '30px', background: 'var(--bg-tertiary)' }}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '20px' }}>
              <div className="form-group">
                <label className="form-label">Brand</label>
                <select
                  className="form-control"
                  value={selectedBrand || ''}
                  onChange={(e) => { setSelectedBrand(e.target.value || null); setPage(1); }}
                >
                  <option value="">All Brands</option>
                  {brands.map((b) => (
                    <option key={b.brand} value={b.brand}>{b.brand}</option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label className="form-label">Min Price ($)</label>
                <input
                  type="number"
                  className="form-control"
                  placeholder="0"
                  value={minPrice}
                  onChange={(e) => { setMinPrice(e.target.value); setPage(1); }}
                />
              </div>

              <div className="form-group">
                <label className="form-label">Max Price ($)</label>
                <input
                  type="number"
                  className="form-control"
                  placeholder="10000"
                  value={maxPrice}
                  onChange={(e) => { setMaxPrice(e.target.value); setPage(1); }}
                />
              </div>

              <div style={{ display: 'flex', alignItems: 'flex-end' }}>
                <button
                  className="btn btn-secondary"
                  style={{ width: '100%' }}
                  onClick={handleClearFilters}
                >
                  Reset Filters
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Brand Grid list */}
        {brands.length > 0 && !selectedCategory && (
          <div className="brand-section">
            <h3>Shop by Brand</h3>
            <div className="brand-grid">
              {brands.map((b) => (
                <div
                  key={b.brand}
                  className={`brand-card ${selectedBrand === b.brand ? 'active' : ''}`}
                  onClick={() => {
                    setSelectedBrand(selectedBrand === b.brand ? null : b.brand);
                    setPage(1);
                  }}
                  style={{ borderColor: selectedBrand === b.brand ? 'var(--primary)' : 'var(--border)' }}
                >
                  {b.brandLogo ? (
                    <img src={`http://localhost:3000/uploads/${b.brandLogo}`} alt={b.brand} />
                  ) : (
                    <div style={{ height: '48px', display: 'flex', alignItems: 'center', fontSize: '1.2rem', fontWeight: 'bold' }}>{b.brand[0]}</div>
                  )}
                  <span className="brand-name">{b.brand}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Products Grid */}
        {loading ? (
          <p style={{ textAlign: 'center', padding: '40px' }}>Analyzing ShopVerse inventory...</p>
        ) : products.length === 0 ? (
          <div className="card" style={{ padding: '60px', textAlign: 'center' }}>
            <p style={{ fontSize: '1.2rem', marginBottom: '16px' }}>No products found matching your active filters.</p>
            <button className="btn btn-primary btn-sm" onClick={handleClearFilters}>Clear all filters</button>
          </div>
        ) : (
          <>
            <div className="product-grid">
              {products.map((prod) => {
                const imgArray = prod.images ? (typeof prod.images === 'string' ? JSON.parse(prod.images) : prod.images) : [];
                const firstImg = imgArray.length > 0 ? `http://localhost:3000/uploads/${imgArray[0]}` : 'https://placehold.co/300x300?text=No+Image';

                return (
                  <div key={prod.id} className="card product-card" onClick={() => navigate(`/product/${prod.id}`)} style={{ cursor: 'pointer' }}>
                    <div className="product-image-wrapper">
                      <img src={firstImg} alt={prod.name} />
                      {user?.role !== 'admin' && (
                        <button
                          className={`wishlist-toggle ${isInWishlist(prod.id) ? 'active' : ''}`}
                          onClick={(e) => {
                            e.stopPropagation();
                            toggleWishlist(prod.id);
                          }}
                        >
                          <Heart size={18} fill={isInWishlist(prod.id) ? 'currentColor' : 'none'} />
                        </button>
                      )}
                    </div>
                    <span className="product-brand">{prod.brand}</span>
                    <h3 className="product-title">{prod.name}</h3>
                    <div className="product-rating">★ {prod.rating ? Number(prod.rating).toFixed(1) : '5.0'}</div>
                    <div className="product-price-row">
                      <span className="product-price">₹{Number(prod.price).toFixed(2)}</span>
                      {user?.role !== 'admin' && (
                        <button
                          className="btn btn-primary btn-sm"
                          disabled={prod.stock === 0}
                          onClick={(e) => {
                            e.stopPropagation();
                            if (prod.stock > 0) addToCart(prod.id, 1);
                          }}
                        >
                          <ShoppingCart size={14} />
                          {prod.stock === 0 ? 'Out of Stock' : 'Add to Cart'}
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Pagination Controls */}
            {!isAiSearch && totalPages > 1 && (
              <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '16px', marginTop: '40px' }}>
                <button
                  className="btn btn-secondary btn-sm"
                  disabled={page === 1}
                  onClick={() => setPage(page - 1)}
                >
                  <ChevronLeft size={16} />
                  Prev
                </button>
                <span>Page {page} of {totalPages}</span>
                <button
                  className="btn btn-secondary btn-sm"
                  disabled={page === totalPages}
                  onClick={() => setPage(page + 1)}
                >
                  Next
                  <ChevronRight size={16} />
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};

export default Home;
