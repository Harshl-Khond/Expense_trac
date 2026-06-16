import React, { createContext, useState, useEffect, useContext } from 'react';
import authApi from '../api/authApi';
import apiClient from '../api/apiClient';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(null);
  const [loading, setLoading] = useState(true);

  // Initialize Auth state from localStorage
  useEffect(() => {
    const initializeAuth = async () => {
      const storedToken = localStorage.getItem('token');
      const storedUser = localStorage.getItem('user');

      if (storedToken && storedUser) {
        try {
          setToken(storedToken);
          setUser(JSON.parse(storedUser));
          
          // Verify with server in background to ensure token is valid
          const response = await apiClient.get('/users/me', {
            headers: { Authorization: `Bearer ${storedToken}` }
          });
          
          setUser(response.data);
          localStorage.setItem('user', JSON.stringify(response.data));
        } catch (error) {
          console.error("Session verification failed, logging out.", error);
          logout();
        }
      }
      setLoading(false);
    };

    initializeAuth();
  }, []);

  const login = async (email, password) => {
    setLoading(true);
    try {
      const data = await authApi.login(email, password);
      localStorage.setItem('token', data.access_token);
      localStorage.setItem('refreshToken', data.refresh_token);
      
      const userObj = {
        email: data.email,
        full_name: data.full_name,
        role: data.role
      };
      
      localStorage.setItem('user', JSON.stringify(userObj));
      setToken(data.access_token);
      setUser(userObj);
      return userObj;
    } catch (error) {
      throw error;
    } finally {
      setLoading(false);
    }
  };

  const loginViaOtp = async (email, otp) => {
    setLoading(true);
    try {
      const data = await authApi.loginOtpVerify(email, otp);
      localStorage.setItem('token', data.access_token);
      localStorage.setItem('refreshToken', data.refresh_token);
      
      const userObj = {
        email: data.email,
        full_name: data.full_name,
        role: data.role
      };
      
      localStorage.setItem('user', JSON.stringify(userObj));
      setToken(data.access_token);
      setUser(userObj);
      return userObj;
    } catch (error) {
      throw error;
    } finally {
      setLoading(false);
    }
  };

  const register = async (userData) => {
    setLoading(true);
    try {
      return await authApi.register(userData);
    } catch (error) {
      throw error;
    } finally {
      setLoading(false);
    }
  };

  const verifyRegistrationOtp = async (email, otp) => {
    setLoading(true);
    try {
      const data = await authApi.verifyRegistration(email, otp);
      localStorage.setItem('token', data.access_token);
      localStorage.setItem('refreshToken', data.refresh_token);
      
      const userObj = {
        email: data.email,
        full_name: data.full_name,
        role: data.role
      };
      
      localStorage.setItem('user', JSON.stringify(userObj));
      setToken(data.access_token);
      setUser(userObj);
      return userObj;
    } catch (error) {
      throw error;
    } finally {
      setLoading(false);
    }
  };

  const logout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('refreshToken');
    localStorage.removeItem('user');
    setToken(null);
    setUser(null);
  };

  const updateProfile = async (profileData) => {
    try {
      const response = await apiClient.put('/users/me', profileData);
      const updatedUser = response.data;
      
      const userObj = {
        email: updatedUser.email,
        full_name: updatedUser.full_name,
        role: updatedUser.role
      };
      
      localStorage.setItem('user', JSON.stringify(userObj));
      setUser(userObj);
      return userObj;
    } catch (error) {
      throw error;
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        login,
        loginViaOtp,
        register,
        verifyRegistrationOtp,
        logout,
        updateProfile
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
