import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';

// ✅ baseURL com /api
const api = axios.create({
  baseURL: 'http://192.168.15.12:3000/api',
  headers: {
    'Content-Type': 'application/json',
  },
});

// 🔐 Interceptor para adicionar token
api.interceptors.request.use(
  async (config) => {
    const token = await AsyncStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// ⚠️ Interceptor para tratar erros 401
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    if (error.response?.status === 401) {
      await AsyncStorage.multiRemove(['token', 'user']);
    }
    return Promise.reject(error);
  }
);

export default api;

