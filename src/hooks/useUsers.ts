import { useQuery } from "@tanstack/react-query";
import { fetchUsers } from "../services/userApi";

export const useUsers = () =>
    useQuery({
        queryKey: ["users"],
        queryFn: fetchUsers,
        staleTime: 30_000,
    });
