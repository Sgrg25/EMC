import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';

const ProtectedRoute = ({ children }) => {
    const location = useLocation();
    const userStr = localStorage.getItem('organizer_user');

    if (!userStr) {
        // Redirect to login but save the current location to redirect back after login
        return <Navigate to="/organizer/login" state={{ from: location }} replace />;
    }

    try {
        const user = JSON.parse(userStr);
        if (!user || !user.id) {
            throw new Error('Invalid session');
        }
    } catch (err) {
        localStorage.removeItem('organizer_user');
        return <Navigate to="/organizer/login" state={{ from: location }} replace />;
    }

    return children;
};

export default ProtectedRoute;
