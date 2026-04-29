import axiosInstance from "./api";

export type ConversationType = "dm" | "group";

export interface ConversationMember {
    user_id: number;
    name: string;
    email: string;
    role: "admin" | "member";
    joined_at: string;
    last_read_at: string | null;
    last_delivered_at: string | null;
}

export interface ConversationListItem {
    id: number;
    type: ConversationType;
    name: string | null;
    created_by: number | null;
    created_at: string;
    updated_at: string;
    last_message_at: string | null;
    last_message_content: string | null;
    last_message_sender_id: number | null;
    unread_count: number;
    member_ids: number[];
    member_names: string[];
    dm_partner_id: number | null;
}

export interface ConversationDetail {
    id: number;
    type: ConversationType;
    name: string | null;
    created_by: number | null;
    created_at: string;
    updated_at: string;
    members: ConversationMember[];
}

export const fetchConversations = async () => {
    const { data } = await axiosInstance.get<{ success: true; conversations: ConversationListItem[] }>(
        "/api/conversations"
    );
    return data.conversations;
};

export const fetchConversation = async (id: number) => {
    const { data } = await axiosInstance.get<{ success: true; conversation: ConversationDetail }>(
        `/api/conversations/${id}`
    );
    return data.conversation;
};

export const createGroup = async (payload: { name: string; memberIds: number[] }) => {
    const { data } = await axiosInstance.post<{ success: true; conversation: ConversationDetail }>(
        "/api/conversations",
        payload
    );
    return data.conversation;
};

export const getOrCreateDm = async (userId: number) => {
    const { data } = await axiosInstance.post<{ success: true; conversation: ConversationDetail }>(
        `/api/conversations/dm/${userId}`
    );
    return data.conversation;
};

export const renameGroup = async (id: number, name: string) => {
    const { data } = await axiosInstance.patch<{ success: true; conversation: ConversationDetail }>(
        `/api/conversations/${id}`,
        { name }
    );
    return data.conversation;
};

export const addMembers = async (id: number, userIds: number[]) => {
    const { data } = await axiosInstance.post<{ success: true; addedUserIds: number[] }>(
        `/api/conversations/${id}/members`,
        { userIds }
    );
    return data.addedUserIds;
};

export const removeMember = async (id: number, userId: number) => {
    const { data } = await axiosInstance.delete<{ success: true; removed: boolean }>(
        `/api/conversations/${id}/members/${userId}`
    );
    return data.removed;
};
