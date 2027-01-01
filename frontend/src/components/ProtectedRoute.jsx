import { Navigate, Outlet } from "react-router-dom";

import { useAuth } from "../context/AuthContext.jsx";


export default function ProtectedRoute() {

    const { isAuthenticated, loading } = useAuth();


    if (loading) {

        return (

            <div className="text-center py-5">

                <div
                    className="spinner-border text-primary"
                    role="status"
                />

                <p className="mt-3">
                    Loading session...
                </p>

            </div>

        );
    }


    if (!isAuthenticated) {

        return <Navigate to="/login" replace />;
    }


    return <Outlet />;
}