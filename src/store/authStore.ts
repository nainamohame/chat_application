import { create } from 'zustand';

export interface AuthUser {
    id: number;
    name: string;
    email: string;
}

interface AuthState {
    accessToken: string | null;
    user: AuthUser | null;
    setAuth: (accessToken: string, user: AuthUser) => void;
    setAccessToken: (accessToken: string) => void;
    clear: () => void;
}

export const useAuthStore = create<AuthState>((set) => ({
    accessToken: null,
    user: null,
    setAuth: (accessToken, user) => set({ accessToken, user }),
    setAccessToken: (accessToken) => set({ accessToken }),
    clear: () => set({ accessToken: null, user: null }),
}));

export const getAccessToken = () => useAuthStore.getState().accessToken;
