import axiosInstance from "./api";

export interface UserListItem {
    id: number;
    name: string;
    email: string;
    last_message_at: string | null;
    last_message_content: string | null;
    last_message_sender_id: number | null;
    unread_count: number;
}

export const fetchUsers = async () => {
    const { data } = await axiosInstance.get<{ success: true; users: UserListItem[] }>(
        "/api/users"
    );
    return data.users;
};
