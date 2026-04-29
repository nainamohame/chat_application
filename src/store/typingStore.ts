import { create } from "zustand";

interface TypingState {
    // conversationId -> set of typing userIds
    byConversation: Record<number, number[]>;
    setTyping: (conversationId: number, userId: number, on: boolean) => void;
    clear: () => void;
    typersIn: (conversationId: number) => number[];
}

export const useTypingStore = create<TypingState>((set, get) => ({
    byConversation: {},
    setTyping: (conversationId, userId, on) =>
        set((state) => {
            const current = state.byConversation[conversationId] ?? [];
            const next = on
                ? current.includes(userId)
                    ? current
                    : [...current, userId]
                : current.filter((id) => id !== userId);
            if (next === current) return state;
            return {
                byConversation: { ...state.byConversation, [conversationId]: next },
            };
        }),
    clear: () => set({ byConversation: {} }),
    typersIn: (conversationId) => get().byConversation[conversationId] ?? [],
}));
