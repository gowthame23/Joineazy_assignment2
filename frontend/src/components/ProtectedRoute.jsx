import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Spinner } from './ui';

export function ProtectedRoute({ children, role, requiredRole }) {
  const { user, loading } = useAuth();
  const location = useLocation();
  const targetRole = role || requiredRole;

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-canvas">
        <Spinner size="lg" />
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (targetRole && user.role !== targetRole) {
    const home = user.role === 'professor' ? '/professor' : '/student';
    return <Navigate to={home} replace />;
  }

  return children;
}

export default ProtectedRoute;
