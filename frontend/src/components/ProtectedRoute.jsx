import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { isAuthenticated, getRole, ROLE_HOME } from '../utils/auth';

/**
 * allowedRole: the single role string that may access this route (e.g. 'PATIENT').
 * If omitted, any authenticated user may access.
 */
const ProtectedRoute = ({ children, allowedRole }) => {
  const location = useLocation();

  if (!isAuthenticated()) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  const role = getRole();
  const status = localStorage.getItem('userStatus');

  if (status === 'PENDING_VERIFICATION') {
    return <Navigate to="/pending-verification" replace />;
  }

  if (allowedRole && role !== allowedRole) {
    // Redirect to the user's own home instead of a generic 403
    return <Navigate to={ROLE_HOME[role] || '/login'} replace />;
  }

  return children;
};

export default ProtectedRoute;
