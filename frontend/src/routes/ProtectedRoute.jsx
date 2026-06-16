import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const ProtectedRoute = ({ children, allowedRoles }) => {
  const { user, token, loading, logout } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="d-flex justify-content-center align-items-center vh-100 bg-dark text-light">
        <div className="spinner-border text-primary" role="status">
          <span className="visually-hidden">Loading...</span>
        </div>
      </div>
    );
  }

  if (!token || !user) {
    // Redirect to login page but save the current location
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    // Role not authorized, redirect to their respective dashboard
    const roleRedirects = {
      EMPLOYEE: '/employee/dashboard',
      MANAGER: '/manager/dashboard',
      FINANCE: '/finance/dashboard',
      AUDITOR: '/auditor/dashboard'
    };
    const defaultRedirect = roleRedirects[user.role];
    if (defaultRedirect) {
      return <Navigate to={defaultRedirect} replace />;
    } else {
      logout();
      return <Navigate to="/login" replace />;
    }
  }

  return children;
};

export default ProtectedRoute;
