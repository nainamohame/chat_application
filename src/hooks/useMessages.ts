import { useQuery, useQueryClient } from "@tanstack/react-query";
import { fetchMessages, type ChatMessage } from "../services/messageApi";

export const messagesKey = (conversationId: number) =>
    ["messages", conversationId] as const;

export const useMessages = (conversationId: number | null) =>
    useQuery({
        queryKey: conversationId ? messagesKey(conversationId) : ["messages", "none"],
        queryFn: () => fetchMessages(conversationId as number),
        enabled: conversationId != null,
    });

export const useAppendMessage = () => {
    const qc = useQueryClient();
    return (message: ChatMessage) => {
        qc.setQueryData<ChatMessage[]>(messagesKey(message.conversation_id), (prev) => {
            const list = prev ?? [];
            const replaced = message.clientId
                ? list.map((m) =>
                    m.clientId && m.clientId === message.clientId ? message : m
                )
                : list;
            const exists = replaced.some(
                (m) => m.id > 0 && m.id === message.id
            );
            return exists ? replaced : [...replaced, message];
        });
    };
};
