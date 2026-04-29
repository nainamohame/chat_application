import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
    fetchConversations,
    fetchConversation,
    createGroup,
    getOrCreateDm,
    renameGroup,
    addMembers,
    removeMember,
} from "../services/conversationApi";

export const conversationsKey = ["conversations"] as const;
export const conversationKey = (id: number) => ["conversation", id] as const;

export const useConversations = () =>
    useQuery({
        queryKey: conversationsKey,
        queryFn: fetchConversations,
        staleTime: 30_000,
    });

export const useConversation = (id: number | null) =>
    useQuery({
        queryKey: id ? conversationKey(id) : ["conversation", "none"],
        queryFn: () => fetchConversation(id as number),
        enabled: id != null,
    });

export const useCreateGroup = () => {
    const qc = useQueryClient();
    return useMutation({
        mutationFn: createGroup,
        onSuccess: () => qc.invalidateQueries({ queryKey: conversationsKey }),
    });
};

export const useGetOrCreateDm = () => {
    const qc = useQueryClient();
    return useMutation({
        mutationFn: getOrCreateDm,
        onSuccess: () => qc.invalidateQueries({ queryKey: conversationsKey }),
    });
};

export const useRenameGroup = (id: number) => {
    const qc = useQueryClient();
    return useMutation({
        mutationFn: (name: string) => renameGroup(id, name),
        onSuccess: () => {
            qc.invalidateQueries({ queryKey: conversationsKey });
            qc.invalidateQueries({ queryKey: conversationKey(id) });
        },
    });
};

export const useAddMembers = (id: number) => {
    const qc = useQueryClient();
    return useMutation({
        mutationFn: (userIds: number[]) => addMembers(id, userIds),
        onSuccess: () => {
            qc.invalidateQueries({ queryKey: conversationsKey });
            qc.invalidateQueries({ queryKey: conversationKey(id) });
        },
    });
};

export const useRemoveMember = (id: number) => {
    const qc = useQueryClient();
    return useMutation({
        mutationFn: (userId: number) => removeMember(id, userId),
        onSuccess: () => {
            qc.invalidateQueries({ queryKey: conversationsKey });
            qc.invalidateQueries({ queryKey: conversationKey(id) });
        },
    });
};
