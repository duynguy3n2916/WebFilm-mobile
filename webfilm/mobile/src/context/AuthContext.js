import React, { createContext, useState, useEffect, useContext } from 'react';
import { authService } from '../services/authService';

const AuthContext = createContext({});

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  const checkAuth = async () => {
    try {
      console.log('Checking authentication...');
      const isAuth = await authService.isAuthenticated();
      console.log('isAuthenticated result:', isAuth);
      if (isAuth) {
        const currentUser = await authService.getCurrentUser();
        setUser(currentUser);
        setIsAuthenticated(true);
      } else {
        setIsAuthenticated(false);
        setUser(null);
      }
    } catch (error) {
      console.error('Error checking auth:', error);
      // Nếu có lỗi, mặc định là chưa đăng nhập
      setIsAuthenticated(false);
      setUser(null);
    } finally {
      setLoading(false);
      console.log('Auth check completed, loading:', false);
    }
  };

  useEffect(() => {
    console.log('AuthProvider mounted, starting auth check...');
    // Thêm timeout để tránh loading mãi mãi
    const timeoutId = setTimeout(() => {
      if (loading) {
        console.warn('Auth check timeout, setting loading to false');
        setLoading(false);
      }
    }, 5000); // 5 giây timeout

    checkAuth().finally(() => {
      clearTimeout(timeoutId);
    });

    return () => {
      clearTimeout(timeoutId);
    };
  }, []);

  const login = async (credentials) => {
    try {
      const response = await authService.login(credentials);
      const currentUser = await authService.getCurrentUser();
      setUser(currentUser);
      setIsAuthenticated(true);
      return response;
    } catch (error) {
      throw error;
    }
  };

  const register = async (userData) => {
    try {
      const response = await authService.register(userData);
      const currentUser = await authService.getCurrentUser();
      setUser(currentUser);
      setIsAuthenticated(true);
      return response;
    } catch (error) {
      throw error;
    }
  };

  const logout = async () => {
    try {
      await authService.logout();
      setUser(null);
      setIsAuthenticated(false);
      // Navigation sẽ được xử lý tự động bởi RootNavigator
    } catch (error) {
      console.error('Error logging out:', error);
    }
  };

  const updateUser = async (userData) => {
    try {
      const response = await authService.updateProfile(userData);
      // Nếu API trả về user data mới (có points và membership_level đã cập nhật), dùng nó
      if (response && response.user) {
        await authService.updateStorageUser(response.user);
        setUser(response.user);
      } else {
        // Nếu không, lấy từ storage như cũ
        const updatedUser = await authService.getCurrentUser();
        setUser(updatedUser);
      }
    } catch (error) {
      throw error;
    }
  };

  const refreshUser = async () => {
    try {
      const freshUser = await authService.getProfile();
      if (freshUser) {
        // Lưu user mới vào AsyncStorage thông qua authService
        await authService.updateStorageUser(freshUser);
        setUser(freshUser);
      }
      return freshUser;
    } catch (error) {
      console.error('Error refreshing user:', error);
      // Nếu lỗi, vẫn lấy từ AsyncStorage như cũ
      const currentUser = await authService.getCurrentUser();
      if (currentUser) {
        setUser(currentUser);
      }
      throw error;
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isAuthenticated,
        login,
        register,
        logout,
        updateUser,
        checkAuth,
        refreshUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
};

