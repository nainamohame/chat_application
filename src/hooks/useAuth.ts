import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
    registerUser,
    verifyOtp,
    resendOtp,
    loginUser,
    logoutUser,
    fetchMe,
    type RegisterPayload,
    type VerifyOtpPayload,
    type LoginPayload,
    type AuthResponse,
} from "../services/authApi";
import { useAuthStore } from "../store/authStore";

export const useRegister = () =>
    useMutation({
        mutationFn: (payload: RegisterPayload) => registerUser(payload),
    });

export const useVerifyOtp = () => {
    const setAuth = useAuthStore((s) => s.setAuth);
    return useMutation({
        mutationFn: (payload: VerifyOtpPayload) => verifyOtp(payload),
        onSuccess: (data: AuthResponse) => setAuth(data.accessToken, data.user),
    });
};

export const useResendOtp = () =>
    useMutation({
        mutationFn: (email: string) => resendOtp(email),
    });

export const useLogin = () => {
    const setAuth = useAuthStore((s) => s.setAuth);
    return useMutation({
        mutationFn: (payload: LoginPayload) => loginUser(payload),
        onSuccess: (data: AuthResponse) => setAuth(data.accessToken, data.user),
    });
};

export const useLogout = () => {
    const clear = useAuthStore((s) => s.clear);
    const qc = useQueryClient();
    return useMutation({
        mutationFn: () => logoutUser(),
        onSettled: () => {
            clear();
            qc.clear();
        },
    });
};

export const useMe = (enabled = true) =>
    useQuery({
        queryKey: ["me"],
        queryFn: fetchMe,
        enabled,
    });
