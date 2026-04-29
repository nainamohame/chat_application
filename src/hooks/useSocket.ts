import { useEffect, useRef } from "react";
import { io, Socket } from "socket.io-client";
import { useQueryClient } from "@tanstack/react-query";
import { useAuthStore } from "../store/authStore";
import { useTypingStore } from "../store/typingStore";
import { useAppendMessage, messagesKey } from "./useMessages";
import { conversationsKey, conversationKey } from "./useConversations";
import { API_BASE_URL } from "../services/api";
import {
    isInActiveConversation,
    showMessageNotification,
} from "../services/notifications";
import type { ChatMessage } from "../services/messageApi";
import type { ConversationDetail, ConversationListItem } from "../services/conversationApi";

let socket: Socket | null = null;

export const getSocket = () => socket;

interface ReadPayload {
    conversationId: number;
    userId: number;
    last_read_at: string;
}

interface DeliveredPayload {
    conversationId: number;
    userId: number;
    last_delivered_at: string;
}

const recountForWatermark = (
    messages: ChatMessage[] | undefined,
    field: "delivered_count" | "read_count",
    affectedUserId: number,
    watermark: string
): ChatMessage[] | undefined => {
    if (!messages) return messages;
    // The other user just bumped their watermark — for every message NOT sent by that user
    // (i.e. messages they could have read/received), bump the count by 1 if their watermark
    // now covers it AND we hadn't already counted them.  We can't tell idempotency from the
    // payload alone, so this is best-effort: invalidate from server is the source of truth
    // on next refetch.  Here we just nudge the count up to make the UI reactive.
    return messages.map((m) => {
        if (m.sender_id === affectedUserId) return m;
        const t = new Date(watermark).getTime();
        const c = new Date(m.created_at).getTime();
        if (t < c) return m;
        const audience = m.audience_size;
        const cur = m[field];
        const nextCount = Math.min(audience, cur + (cur < audience ? 1 : 0));
        if (nextCount === cur) return m;
        return { ...m, [field]: nextCount };
    });
};

export const useSocket = () => {
    const accessToken = useAuthStore((s) => s.accessToken);
    const user = useAuthStore((s) => s.user);
    const append = useAppendMessage();
    const qc = useQueryClient();
    const socketRef = useRef<Socket | null>(null);

    useEffect(() => {
        if (!accessToken || !user) return;

        const s = io(API_BASE_URL, {
            auth: { token: accessToken },
            withCredentials: true,
            transports: ["websocket"],
        });
        socket = s;
        socketRef.current = s;

        const bumpConversations = () => qc.invalidateQueries({ queryKey: conversationsKey });

        s.on("message:receive", (msg: ChatMessage) => {
            append(msg);
            bumpConversations();

            // Toast only for incoming messages that aren't already on screen.
            if (msg.sender_id === user.id) return;
            if (isInActiveConversation(msg.conversation_id)) return;

            const conv = qc
                .getQueryData<ConversationListItem[]>(conversationsKey)
                ?.find((c) => c.id === msg.conversation_id);
            const title =
                conv?.type === "group" && conv.name
                    ? `${msg.sender_name} • ${conv.name}`
                    : msg.sender_name;
            const body =
                msg.content.length > 140
                    ? `${msg.content.slice(0, 137)}...`
                    : msg.content;
            showMessageNotification({
                title,
                body,
                conversationId: msg.conversation_id,
            });
        });
        s.on("message:sent", (msg: ChatMessage) => {
            append(msg);
            bumpConversations();
        });

        s.on("conversation:read", (p: ReadPayload) => {
            qc.setQueryData<ChatMessage[]>(messagesKey(p.conversationId), (prev) =>
                recountForWatermark(prev, "read_count", p.userId, p.last_read_at)
            );
            bumpConversations();
        });
        s.on("conversation:delivered", (p: DeliveredPayload) => {
            qc.setQueryData<ChatMessage[]>(messagesKey(p.conversationId), (prev) =>
                recountForWatermark(prev, "delivered_count", p.userId, p.last_delivered_at)
            );
        });

        s.on("typing:start", ({ conversationId, userId }: { conversationId: number; userId: number }) => {
            if (userId === user.id) return;
            useTypingStore.getState().setTyping(conversationId, userId, true);
        });
        s.on("typing:stop", ({ conversationId, userId }: { conversationId: number; userId: number }) => {
            useTypingStore.getState().setTyping(conversationId, userId, false);
        });

        s.on("conversation:created", (conv: ConversationDetail) => {
            qc.setQueryData<ConversationListItem[]>(conversationsKey, (prev) => {
                if (!prev) return prev;
                if (prev.some((c) => c.id === conv.id)) return prev;
                bumpConversations();
                return prev;
            });
            bumpConversations();
        });

        s.on("conversation:updated", (payload: { id: number }) => {
            bumpConversations();
            qc.invalidateQueries({ queryKey: conversationKey(payload.id) });
        });

        s.on("conversation:removed", ({ id }: { id: number }) => {
            qc.setQueryData<ConversationListItem[]>(conversationsKey, (prev) =>
                prev ? prev.filter((c) => c.id !== id) : prev
            );
        });

        return () => {
            s.removeAllListeners();
            s.disconnect();
            socket = null;
            socketRef.current = null;
            useTypingStore.getState().clear();
        };
    }, [accessToken, user, append, qc]);

    return socketRef;
};

export const sendMessageViaSocket = (
    conversationId: number,
    content: string,
    clientId: string
): Promise<ChatMessage | null> =>
    new Promise((resolve) => {
        if (!socket) return resolve(null);
        socket.emit(
            "message:send",
            { conversationId, content, clientId },
            (ack: { ok: boolean; message?: ChatMessage; error?: string }) => {
                resolve(ack?.ok && ack.message ? ack.message : null);
            }
        );
    });

export const emitTyping = (conversationId: number, on: boolean) => {
    if (!socket) return;
    socket.emit(on ? "typing:start" : "typing:stop", { conversationId });
};

export const emitMessageRead = (conversationId: number) => {
    if (!socket) return;
    socket.emit("message:read", { conversationId });
};
