import axios, { AxiosError, type InternalAxiosRequestConfig } from "axios";
import { useAuthStore } from "../store/authStore";

// Empty string = same origin as the page (uses Vite proxy in dev). Set VITE_API_URL only when calling a separate-origin backend directly.
export const API_BASE_URL =
    import.meta.env.VITE_API_URL || "http://localhost:5000";
    
const axiosInstance = axios.create({
    baseURL: API_BASE_URL,
    timeout: 10000,
    withCredentials: true,
});

axiosInstance.interceptors.request.use((config) => {
    const token = useAuthStore.getState().accessToken;
    if (token && config.headers) {
        config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
});

let refreshPromise: Promise<string> | null = null;

const performRefresh = async (): Promise<string> => {
    const { data } = await axios.post(
        `${API_BASE_URL}/api/auth/refresh`,
        {},
        { withCredentials: true }
    );
    useAuthStore.getState().setAuth(data.accessToken, data.user);
    return data.accessToken;
};

axiosInstance.interceptors.response.use(
    (r) => r,
    async (error: AxiosError) => {
        const original = error.config as InternalAxiosRequestConfig & { _retry?: boolean };
        const status = error.response?.status;
        const isAuthEndpoint = original?.url?.includes("/api/auth/");

        if (status === 401 && !original._retry && !isAuthEndpoint) {
            original._retry = true;
            try {
                refreshPromise = refreshPromise || performRefresh();
                const newToken = await refreshPromise;
                refreshPromise = null;
                if (original.headers) {
                    original.headers.Authorization = `Bearer ${newToken}`;
                }
                return axiosInstance(original);
            } catch (refreshErr) {
                refreshPromise = null;
                useAuthStore.getState().clear();
                if (typeof window !== "undefined") {
                    window.location.href = "/login";
                }
                return Promise.reject(refreshErr);
            }
        }
        return Promise.reject(error);
    }
);

export default axiosInstance;
