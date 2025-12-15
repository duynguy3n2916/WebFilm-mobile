import api from './api';
import AsyncStorage from '@react-native-async-storage/async-storage';

export const authService = {
  // Đăng ký
  register: async (userData) => {
    const response = await api.post('/auth/register', userData);
    if (response.token) {
      await AsyncStorage.setItem('token', response.token);
      await AsyncStorage.setItem('user', JSON.stringify(response.user));
    }
    return response;
  },

  // Đăng nhập
  login: async (credentials) => {
    const response = await api.post('/auth/login', credentials);
    if (response.token) {
      await AsyncStorage.setItem('token', response.token);
      await AsyncStorage.setItem('user', JSON.stringify(response.user));
    }
    return response;
  },

  // Đăng xuất
  logout: async () => {
    await AsyncStorage.removeItem('token');
    await AsyncStorage.removeItem('user');
  },

  // Lấy thông tin profile
  getProfile: async () => {
    const response = await api.get('/auth/profile');
    return response.user;
  },

  // Cập nhật profile (trả về response với user data đã cập nhật)
  updateProfile: async (userData) => {
    const response = await api.put('/auth/profile', userData);
    // Cập nhật user trong AsyncStorage nếu response có user
    if (response && response.user) {
      await AsyncStorage.setItem('user', JSON.stringify(response.user));
    }
    return response;
  },

  // Kiểm tra đã đăng nhập chưa
  isAuthenticated: async () => {
    const token = await AsyncStorage.getItem('token');
    return !!token;
  },

  // Lấy user từ AsyncStorage
  getCurrentUser: async () => {
    try {
      const user = await AsyncStorage.getItem('user');
      return user ? JSON.parse(user) : null;
    } catch (error) {
      console.error('Error getting current user:', error);
      return null;
    }
  },

  // Lấy token
  getToken: async () => {
    return await AsyncStorage.getItem('token');
  },

  // Cập nhật user trong AsyncStorage (helper function)
  updateStorageUser: async (user) => {
    await AsyncStorage.setItem('user', JSON.stringify(user));
  }
};




