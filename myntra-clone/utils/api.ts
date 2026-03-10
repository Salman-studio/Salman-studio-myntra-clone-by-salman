import axios from 'axios';
import { getToken } from './storage';

// Create axios instance
const api = axios.create({
  baseURL: 'http://192.168.0.151:5000/api', // Change to your IP for mobile testing
  timeout: 10000,
});

// Request interceptor to add token
api.interceptors.request.use(
  async (config) => {
    const token = await getToken();
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor
api.interceptors.response.use(
  (response) => response.data,
  (error) => {
    if (error.response?.status === 401) {
      // Handle unauthorized
      console.log('Unauthorized - redirect to login');
    }
    return Promise.reject(error.response?.data || error.message);
  }
);

export default api;