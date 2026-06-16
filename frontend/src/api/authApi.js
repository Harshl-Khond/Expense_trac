import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000';

const authApi = {
  register: async (data) => {
    const response = await axios.post(`${API_URL}/auth/register`, data);
    return response.data;
  },
  
  verifyRegistration: async (email, otp) => {
    const response = await axios.post(`${API_URL}/auth/verify-registration`, {
      email,
      otp,
      purpose: 'REGISTRATION'
    });
    return response.data;
  },
  
  login: async (email, password) => {
    const response = await axios.post(`${API_URL}/auth/login`, { email, password });
    return response.data;
  },
  
  loginOtpRequest: async (email) => {
    const response = await axios.post(`${API_URL}/auth/login-otp-request`, {
      email,
      purpose: 'LOGIN'
    });
    return response.data;
  },
  
  loginOtpVerify: async (email, otp) => {
    const response = await axios.post(`${API_URL}/auth/login-otp-verify`, {
      email,
      otp,
      purpose: 'LOGIN'
    });
    return response.data;
  },
  
  forgotPassword: async (email) => {
    const response = await axios.post(`${API_URL}/auth/forgot-password`, { email });
    return response.data;
  },
  
  resetPassword: async (email, otp, newPassword, confirmPassword) => {
    const response = await axios.post(`${API_URL}/auth/reset-password`, {
      email,
      otp,
      new_password: newPassword,
      confirm_password: confirmPassword
    });
    return response.data;
  },
  
  refreshToken: async (token) => {
    const response = await axios.post(`${API_URL}/auth/refresh`, {
      refresh_token: token
    });
    return response.data;
  }
};

export default authApi;
