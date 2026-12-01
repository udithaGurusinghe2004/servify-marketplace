import axios from 'axios';

const API = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000/api',
  headers: {
    'Content-Type': 'application/json',
  },
});

// Attach JWT token to requests if available
API.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('servify_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor to handle 401 errors
API.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response && error.response.status === 401) {
      // If unauthorized, clear invalid token if on a protected request
      if (!window.location.pathname.includes('/login') && !window.location.pathname.includes('/register')) {
        // localStorage.removeItem('servify_token');
        // localStorage.removeItem('servify_user');
      }
    }
    return Promise.reject(error);
  }
);

// Auth endpoints
export const authAPI = {
  login: (credentials) => API.post('/auth/login', credentials),
  register: (userData) => API.post('/auth/register', userData),
  getMe: () => API.get('/auth/me'),
  updateProfile: (data) => API.put('/auth/profile', data),
};

// Category endpoints
export const categoryAPI = {
  getAll: () => API.get('/categories'),
  getBySlug: (slug) => API.get(`/categories/${slug}`),
};

// Provider endpoints
export const providerAPI = {
  getAll: (params) => API.get('/providers', { params }),
  getById: (id) => API.get(`/providers/${id}`),
  getTopRated: (limit = 6) => API.get('/providers/top-rated', { params: { limit } }),
  toggleAvailability: () => API.patch('/providers/toggle-availability'),
};

// Booking endpoints
export const bookingAPI = {
  create: (data) => API.post('/bookings', data),
  getMyBookings: (status) => API.get('/bookings/my-bookings', { params: { status } }),
  getById: (id) => API.get(`/bookings/${id}`),
  updateStatus: (id, statusData) => API.patch(`/bookings/${id}/status`, statusData),
  confirmCallWork: (id, confirmData) => API.post(`/bookings/${id}/call-confirm`, confirmData),
  logCall: (id, callData) => API.post(`/bookings/${id}/log-call`, callData),
};

// Review endpoints
export const reviewAPI = {
  create: (reviewData) => API.post('/reviews', reviewData),
  getByProvider: (providerId) => API.get(`/reviews/provider/${providerId}`),
};

// Admin endpoints
export const adminAPI = {
  getStats: () => API.get('/admin/stats'),
  getUsers: (params) => API.get('/admin/users', { params }),
  toggleVerify: (userId) => API.patch(`/admin/users/${userId}/verify`),
  toggleStatus: (userId) => API.patch(`/admin/users/${userId}/status`),
  createCategory: (data) => API.post('/admin/categories', data),
};

export default API;
