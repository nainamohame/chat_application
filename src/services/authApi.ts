import axiosInstance from "./api";
import type { AuthUser } from "../store/authStore";

export interface RegisterPayload {
    name: string;
    email: string;
    password: string;
}

export interface VerifyOtpPayload {
    email: string;
    code: string;
}

export interface LoginPayload {
    email: string;
    password: string;
}

export interface AuthResponse {
    success: true;
    accessToken: string;
    user: AuthUser;
}

export const registerUser = async (payload: RegisterPayload) => {
    const { data } = await axiosInstance.post<{ success: true; email: string }>(
        "/api/auth/register",
        payload
    );
    return data;
};

export const verifyOtp = async (payload: VerifyOtpPayload) => {
    const { data } = await axiosInstance.post<AuthResponse>("/api/auth/verify-otp", payload);
    return data;
};

export const resendOtp = async (email: string) => {
    const { data } = await axiosInstance.post<{ success: true }>("/api/auth/resend-otp", { email });
    return data;
};

export const loginUser = async (payload: LoginPayload) => {
    const { data } = await axiosInstance.post<AuthResponse>("/api/auth/login", payload);
    return data;
};

export const logoutUser = async () => {
    const { data } = await axiosInstance.post<{ success: true }>("/api/auth/logout");
    return data;
};

export const refreshSession = async () => {
    const { data } = await axiosInstance.post<AuthResponse>("/api/auth/refresh");
    return data;
};

export const fetchMe = async () => {
    const { data } = await axiosInstance.get<{ success: true; user: AuthUser }>("/api/auth/me");
    return data;
};
