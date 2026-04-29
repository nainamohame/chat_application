import axiosInstance from "./api";

export interface ChatMessage {
    id: number;
    conversation_id: number;
    sender_id: number;
    sender_name: string;
    content: string;
    created_at: string;
    delivered_count: number;
    read_count: number;
    audience_size: number;
    clientId?: string;
}

export const fetchMessages = async (conversationId: number) => {
    const { data } = await axiosInstance.get<{ success: true; messages: ChatMessage[] }>(
        `/api/conversations/${conversationId}/messages`
    );
    return data.messages;
};

export const sendMessageHttp = async (conversationId: number, content: string) => {
    const { data } = await axiosInstance.post<{ success: true; message: ChatMessage }>(
        `/api/conversations/${conversationId}/messages`,
        { content }
    );
    return data.message;
};
