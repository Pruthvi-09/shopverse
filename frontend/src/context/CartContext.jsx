import React, { createContext, useState, useEffect, useContext } from 'react';
import api from '../utils/api';
import { useAuth } from './AuthContext';

const CartContext = createContext(null);

export const CartProvider = ({ children }) => {
  const { user, showToast } = useAuth();
  const [cart, setCart] = useState(null);
  const [cartCount, setCartCount] = useState(0);
  const [wishlist, setWishlist] = useState([]);

  const fetchCart = async () => {
    if (!user) return;
    try {
      const response = await api.get('/cart/getCart');
      if (response.data && !response.data.error) {
        setCart(response.data.data);
      }
    } catch (error) {
      console.error('Error fetching cart', error);
    }
  };

  const fetchCartCount = async () => {
    if (!user) return;
    try {
      const response = await api.get('/cart/getcount');
      if (response.data && !response.data.error) {
        setCartCount(response.data.data?.count || 0);
      }
    } catch (error) {
      console.error('Error fetching cart count', error);
    }
  };

  const fetchWishlist = async () => {
    if (!user) return;
    try {
      const response = await api.get('/wishlist/getallwishlist');
      if (response.data && !response.data.error) {
        setWishlist(response.data.data.items || []);
      }
    } catch (error) {
      console.error('Error fetching wishlist', error);
    }
  };

  useEffect(() => {
    if (user) {
      fetchCart();
      fetchCartCount();
      fetchWishlist();
    } else {
      setCart(null);
      setCartCount(0);
      setWishlist([]);
    }
  }, [user]);

  const addToCart = async (productId, quantity = 1) => {
    if (!user) {
      showToast('Please sign in to add items to cart.', 'warning');
      return { success: false, loginRequired: true };
    }
    try {
      const response = await api.post('/cart/create-cart', { productId, quantity });
      if (!response.data.error) {
        showToast('Product added to cart!', 'success');
        await fetchCart();
        await fetchCartCount();
        return { success: true };
      }
      showToast(response.data.message || 'Could not add to cart', 'danger');
      return { success: false };
    } catch (error) {
      const msg = error.response?.data?.message || 'Error adding to cart';
      showToast(msg, 'danger');
      return { success: false, message: msg };
    }
  };

  const updateCartItemQuantity = async (cartItemId, quantity) => {
    try {
      const response = await api.patch(`/cart/update-quantity/${cartItemId}`, { quantity });
      if (!response.data.error) {
        await fetchCart();
        await fetchCartCount();
        return { success: true };
      }
      return { success: false };
    } catch (error) {
      const msg = error.response?.data?.message || 'Error updating quantity';
      showToast(msg, 'danger');
      return { success: false, message: msg };
    }
  };

  const removeCartItem = async (cartItemId) => {
    try {
      const response = await api.delete(`/cart/delete-cartitem/${cartItemId}`);
      if (!response.data.error) {
        showToast('Item removed from cart.', 'success');
        await fetchCart();
        await fetchCartCount();
        return { success: true };
      }
      return { success: false };
    } catch (error) {
      showToast('Error removing cart item.', 'danger');
      return { success: false };
    }
  };

  const clearCart = async () => {
    try {
      await api.delete('/cart/clear-cart');
      setCart(null);
      setCartCount(0);
    } catch (error) {
      console.error('Error clearing cart', error);
    }
  };

  const addToWishlist = async (productId) => {
    if (!user) {
      showToast('Please sign in to add items to wishlist.', 'warning');
      return { success: false };
    }
    try {
      const response = await api.post('/wishlist/addtowishlist', { productId });
      if (!response.data.error) {
        showToast('Added to wishlist!', 'success');
        await fetchWishlist();
        return { success: true };
      }
      return { success: false };
    } catch (error) {
      const msg = error.response?.data?.message || 'Error adding to wishlist';
      showToast(msg, 'danger');
      return { success: false };
    }
  };

  const removeFromWishlist = async (wishlistId) => {
    try {
      const response = await api.post(`/wishlist/removefromwishlist/${wishlistId}`);
      if (!response.data.error) {
        showToast('Removed from wishlist.', 'success');
        await fetchWishlist();
        return { success: true };
      }
      return { success: false };
    } catch (error) {
      showToast('Error removing from wishlist.', 'danger');
      return { success: false };
    }
  };

  const toggleWishlist = async (productId) => {
    if (!user) {
      showToast('Please sign in to manage wishlist.', 'warning');
      return;
    }
    const item = wishlist.find((w) => w.productId === productId || w.product?.id === productId);
    if (item) {
      await removeFromWishlist(item.id);
    } else {
      await addToWishlist(productId);
    }
  };

  const moveToCart = async (wishlistId) => {
    try {
      const response = await api.post(`/wishlist/movetocart/${wishlistId}`, { quantity: 1 });
      if (!response.data.error) {
        showToast('Moved item to cart!', 'success');
        await fetchWishlist();
        await fetchCart();
        await fetchCartCount();
        return { success: true };
      }
      showToast(response.data.message || 'Could not move to cart', 'danger');
      return { success: false };
    } catch (error) {
      const msg = error.response?.data?.message || 'Error moving to cart';
      showToast(msg, 'danger');
      return { success: false };
    }
  };

  return (
    <CartContext.Provider
      value={{
        cart,
        cartCount,
        wishlist,
        fetchCart,
        fetchWishlist,
        addToCart,
        updateCartItemQuantity,
        removeCartItem,
        clearCart,
        addToWishlist,
        removeFromWishlist,
        toggleWishlist,
        moveToCart,
      }}
    >
      {children}
    </CartContext.Provider>
  );
};

export const useCart = () => useContext(CartContext);
