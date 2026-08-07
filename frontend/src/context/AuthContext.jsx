import React, { createContext, useState, useEffect, useContext } from 'react';
import api from '../utils/api';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState(null);

  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => {
      setToast(null);
    }, 4000);
  };

  const fetchCurrentUser = async () => {
    try {
      const response = await api.get('/user/current');
      if (response.data && !response.data.error) {
        setUser(response.data.data);
      } else {
        setUser(null);
      }
    } catch (error) {
      setUser(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCurrentUser();
  }, []);

  const signin = async (email, password) => {
    try {
      const response = await api.post('/auth/signin', { email, password });
      if (!response.data.error) {
        showToast('Logged in successfully!', 'success');
        await fetchCurrentUser();
        return { success: true };
      }
      return { success: false, message: response.data.message };
    } catch (error) {
      let msg = error.response?.data?.message || 'Invalid credentials';
      if (error.response?.data?.errors?.length > 0) {
        msg = error.response.data.errors[0].msg;
      }
      showToast(msg, 'danger');
      return { success: false, message: msg };
    }
  };

  const signup = async (formData) => {
    try {
      const response = await api.post('/auth/signup', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });
      if (!response.data.error) {
        showToast('Registered successfully! Welcome aboard.', 'success');
        await fetchCurrentUser();
        return { success: true };
      }
      return { success: false, message: response.data.message };
    } catch (error) {
      let msg = error.response?.data?.message || 'Registration failed';
      if (error.response?.data?.errors?.length > 0) {
        msg = error.response.data.errors[0].msg;
      }
      showToast(msg, 'danger');
      return { success: false, message: msg };
    }
  };

  const signout = async () => {
    try {
      await api.post('/auth/signout');
      setUser(null);
      showToast('Logged out successfully!', 'success');
    } catch (error) {
      setUser(null);
    }
  };

  const addAddress = async (addressData) => {
    try {
      const response = await api.post('/user/add-address', addressData);
      if (!response.data.error) {
        showToast('Address added successfully!', 'success');
        await fetchCurrentUser(); // Refresh addresses
        return { success: true };
      }
      return { success: false, message: response.data.message };
    } catch (error) {
      let msg = error.response?.data?.message || 'Error adding address';
      if (error.response?.data?.errors?.length > 0) {
        msg = error.response.data.errors[0].msg;
      }
      showToast(msg, 'danger');
      return { success: false, message: msg };
    }
  };

  const removeAddress = async (addressId) => {
    try {
      const response = await api.delete(`/user/delete-address/${addressId}`);
      if (!response.data.error) {
        showToast('Address removed successfully!', 'success');
        await fetchCurrentUser(); // Refresh addresses
        return { success: true };
      }
      return { success: false, message: response.data.message };
    } catch (error) {
      const msg = error.response?.data?.message || 'Error removing address';
      showToast(msg, 'danger');
      return { success: false, message: msg };
    }
  };

  return (
    <AuthContext.Provider value={{ user, loading, signin, signup, signout, addAddress, removeAddress, fetchCurrentUser, toast, showToast }}>
      {children}
      {toast && (
        <div className="toast-container">
          <div className={`toast toast-${toast.type}`}>
            {toast.message}
          </div>
        </div>
      )}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
