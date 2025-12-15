import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';
import { Platform } from 'react-native';

// Lấy API URL từ config hoặc mặc định
let API_BASE_URL = 'http://localhost:5000/api';

try {
  if (Constants.expoConfig?.extra?.apiUrl) {
    API_BASE_URL = Constants.expoConfig.extra.apiUrl;
  }
} catch (error) {
  console.warn('Could not read API URL from config, using default:', error);
}

// Trên thiết bị thật (iOS/Android), localhost không hoạt động
// Cần dùng IP của máy tính thay vì localhost
if (Platform.OS !== 'web' && API_BASE_URL.includes('localhost')) {
  console.warn('⚠️ WARNING: localhost không hoạt động trên thiết bị thật!');
  console.warn('Vui lòng cập nhật app.json với IP của máy tính:');
  console.warn('  "extra": { "apiUrl": "http://192.168.1.XXX:5000/api" }');
  console.warn('Tìm IP: Windows (ipconfig) hoặc Mac/Linux (ifconfig)');
}

// Tạo axios instance
const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 10000,
});

// Request interceptor - thêm token vào header
api.interceptors.request.use(
  async (config) => {
    try {
      const token = await AsyncStorage.getItem('token');
      if (token) {
        config.headers.Authorization = `Bearer ${token}`;
      }
      
      // Chỉ log request trong development mode
      if (__DEV__) {
        console.log('📤 API Request:', {
          method: config.method?.toUpperCase(),
          url: config.url,
        });
      }
    } catch (error) {
      console.error('Error getting token:', error);
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor - xử lý lỗi
api.interceptors.response.use(
  (response) => response.data,
  async (error) => {
    const url = error.config?.url || '';
    const status = error.response?.status;
    
    // Không log 404 cho các endpoint có thể không có dữ liệu (đây là bình thường)
    const silent404Endpoints = ['/movies/coming-soon', '/movies/now-showing', '/movies/hot'];
    const isSilent404 = status === 404 && silent404Endpoints.some(endpoint => url.includes(endpoint));
    
    if (!isSilent404) {
      // Log chi tiết lỗi để debug (chỉ cho các lỗi quan trọng)
      if (error.code === 'ECONNREFUSED' || error.code === 'ENOTFOUND' || error.code === 'NETWORK_ERROR') {
        console.error('❌ Lỗi kết nối API:', {
          code: error.code,
          message: error.message,
          url: url,
          baseURL: API_BASE_URL,
          platform: Platform.OS,
        });
        console.error('💡 Hướng dẫn: Nếu đang chạy trên thiết bị thật, cần thay localhost bằng IP máy tính');
        console.error('💡 Ví dụ: http://192.168.1.XXX:5000/api (thay XXX bằng IP của máy)');
      } else if (error.response && status !== 404) {
        // Chỉ log các lỗi server (500+) hoặc lỗi khác, bỏ qua 404
        if (status >= 500) {
          console.error('❌ Lỗi server:', {
            status: status,
            data: error.response.data,
            url: url,
          });
        } else if (status === 401) {
          // 401 sẽ được xử lý riêng bên dưới, không cần log ở đây
        }
      } else if (error.request && !error.response) {
        // Request được gửi nhưng không nhận được response
        console.error('❌ Không nhận được response từ server:', {
          url: url,
          baseURL: API_BASE_URL,
          platform: Platform.OS,
        });
      }
    } else {
      // Chỉ log nhẹ cho silent 404
      if (__DEV__) {
        console.log(`ℹ️ Endpoint ${url} trả về 404 (không có dữ liệu)`);
      }
    }

    if (status === 401) {
      // Token hết hạn hoặc không hợp lệ
      try {
        await AsyncStorage.removeItem('token');
        await AsyncStorage.removeItem('user');
      } catch (e) {
        console.error('Error clearing storage:', e);
      }
    }
    return Promise.reject(error);
  }
);

export default api;

