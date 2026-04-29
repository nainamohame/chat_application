import { useEffect, useState } from "react";
import { Navigate, Outlet } from "react-router-dom";
import { useAuthStore } from "../store/authStore";
import { refreshSession } from "../services/authApi";

const ProtectedRoute = () => {
    const accessToken = useAuthStore((s) => s.accessToken);
    const setAuth = useAuthStore((s) => s.setAuth);
    const [bootstrapped, setBootstrapped] = useState(false);

    useEffect(() => {
        if (accessToken) {
            setBootstrapped(true);
            return;
        }
        refreshSession()
            .then((data) => setAuth(data.accessToken, data.user))
            .catch(() => {})
            .finally(() => setBootstrapped(true));
    }, [accessToken, setAuth]);

    if (!bootstrapped) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-blue-50">
                <div className="w-12 h-12 border-4 border-blue-500 border-t-transparent rounded-full animate-spin" />
            </div>
        );
    }

    if (!accessToken) {
        return <Navigate to="/login" replace />;
    }

    return <Outlet />;
};

export default ProtectedRoute;
