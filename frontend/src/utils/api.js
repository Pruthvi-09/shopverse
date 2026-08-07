import axios from 'axios';

const api = axios.create({
  baseURL: 'http://localhost:3000/api',
  withCredentials: true,
});

// Add a response interceptor to universally override generic validation errors
// with precise specific messages whenever the backend validation fails.
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.data?.errors?.length > 0) {
      // Prioritize the specific validation error message (e.g., "Password must be at least 6 characters")
      error.response.data.message = error.response.data.errors[0].msg;
    }
    return Promise.reject(error);
  }
);

export default api;
