import axios from 'axios';
import { store } from '../store/store.js';
import { logout, setTokens, refreshTokenFailure } from '../store/slices/authSlice';

const API_BASE_URL = 'http://localhost:8083';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: { 'Content-Type': 'application/json' },
});

let isRefreshing = false;
let failedQueue = [];

const processQueue = (error, token = null) => {
  failedQueue.forEach(prom => {
    if (error) {
      prom.reject(error);
    } else {
      prom.resolve(token);
    }
  });
  failedQueue = [];
};

api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;

    if (
      error.response?.status === 401 &&
      !originalRequest._retry &&
      !originalRequest.url.includes('/signIn') &&
      !originalRequest.url.includes('/signUp')
    ) {
      if (isRefreshing) {
        return new Promise((resolve, reject) => {
          failedQueue.push({ resolve, reject });
        }).then(token => {
          originalRequest.headers.Authorization = `Bearer ${token}`;
          return api(originalRequest);
        }).catch(err => Promise.reject(err));
      }

      originalRequest._retry = true;
      isRefreshing = true;

      try {
        const refreshToken = localStorage.getItem('refreshToken');
        if (!refreshToken) {
          throw new Error('No refresh token available');
        }

        const response = await api.post('/api/auth/refresh', { token: refreshToken });
        const { accessToken, refreshToken: newRefreshToken } = response.data;

        localStorage.setItem('token', accessToken);
        localStorage.setItem('refreshToken', newRefreshToken);

        store.dispatch(setTokens({ refreshToken: newRefreshToken }));

        originalRequest.headers.Authorization = `Bearer ${accessToken}`;

        processQueue(null, accessToken);

        return api(originalRequest);
      } catch (refreshError) {
        processQueue(refreshError, null);

        localStorage.removeItem('token');
        localStorage.removeItem('refreshToken');
        localStorage.removeItem('user');
        store.dispatch(refreshTokenFailure());

        return Promise.reject(refreshError);
      } finally {
        isRefreshing = false;
      }
    }

    if (error.response?.status === 401) {
      localStorage.removeItem('token');
      localStorage.removeItem('refreshToken');
      localStorage.removeItem('user');
      store.dispatch(logout());
    }

    return Promise.reject(error);
  }
);

export const authAPI = {
  signIn: (credentials) => api.post(`/api/auth/signIn`, credentials),
  signUp: (userData) => api.post(`/api/auth/signUp`, userData),
  refreshToken: (refreshToken) => api.post(`/api/auth/refresh`, { token: refreshToken }),
};

export const userAPI = {
  getByEmail: (email) => api.get(`api/users/getByEmail/${email}`),
};

export const cardInfoAPI = {
  addCardInfo: (userId, cardInfoRequestDto) => api.post(`api/cards/addCardInfoToUser/${userId}`, cardInfoRequestDto),
  getCardInfo: (userId) => api.get(`/api/cards/getCardInfoByUserId/${userId}`),
  updateCardInfo: (cardId, cardInfoRequestDto) => api.put(`/api/cards/${cardId}`, cardInfoRequestDto),
  deleteCardInfo: (cardId) => api.delete(`/api/cards/${cardId}`),
}

export const itemsAPI = {
  getAll: () => api.get(`/api/items`),
}

export const orderAPI = {
  create: (createOrderRequestDto) => api.post(`/api/orders`, createOrderRequestDto),
  getByUserEmail: (email) => api.get(`/api/orders/getByUserEmail/${email}`),
  delete: (id) => api.delete(`/api/orders/${id}`),
}

export const paymentAPI = {
  getAllPayments: (orderId, userId, status) => {
    const params = new URLSearchParams();
    if (orderId) params.append('orderId', orderId);
    if (userId) params.append('userId', userId);
    if (status) params.append('status', status);

    return api.get(`/api/payments`, { params });
  }
}

export default api;
