import { useState, type FormEvent } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, Users } from "lucide-react";
import { AxiosError } from "axios";
import { useNavigate } from "react-router-dom";
import { useCreateGroup } from "../hooks/useConversations";
import { useAuthStore } from "../store/authStore";
import UserPicker from "./UserPicker";

interface Props {
    open: boolean;
    onClose: () => void;
}

const CreateGroupModal = ({ open, onClose }: Props) => {
    const navigate = useNavigate();
    const me = useAuthStore((s) => s.user);
    const create = useCreateGroup();
    const [name, setName] = useState("");
    const [memberIds, setMemberIds] = useState<number[]>([]);
    const [error, setError] = useState<string | null>(null);

    const reset = () => {
        setName("");
        setMemberIds([]);
        setError(null);
    };

    const close = () => {
        reset();
        onClose();
    };

    const onSubmit = (e: FormEvent) => {
        e.preventDefault();
        setError(null);
        if (!name.trim()) {
            setError("Group name is required");
            return;
        }
        if (memberIds.length < 1) {
            setError("Pick at least one other member");
            return;
        }
        create.mutate(
            { name: name.trim(), memberIds },
            {
                onSuccess: (conv) => {
                    close();
                    navigate(`/chat/${conv.id}`);
                },
                onError: (err) => {
                    const ax = err as AxiosError<{ message?: string }>;
                    setError(ax.response?.data?.message || "Failed to create group");
                },
            }
        );
    };

    return (
        <AnimatePresence>
            {open && (
                <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    onClick={(e) => e.target === e.currentTarget && close()}
                    className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 z-50"
                >
                    <motion.div
                        initial={{ scale: 0.95, opacity: 0, y: 20 }}
                        animate={{ scale: 1, opacity: 1, y: 0 }}
                        exit={{ scale: 0.95, opacity: 0, y: 20 }}
                        className="bg-white rounded-2xl p-4 md:p-6 max-w-lg w-full shadow-2xl flex flex-col"
                        style={{ height: "min(85dvh, 640px)" }}
                    >
                        <div className="flex items-center justify-between mb-4">
                            <div className="flex items-center gap-2">
                                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-500 to-blue-600 flex items-center justify-center">
                                    <Users className="w-5 h-5 text-white" />
                                </div>
                                <h2 className="text-xl font-bold text-gray-800">New Group</h2>
                            </div>
                            <button
                                onClick={close}
                                className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-full"
                            >
                                <X className="w-5 h-5" />
                            </button>
                        </div>

                        <form onSubmit={onSubmit} className="flex flex-col flex-1 min-h-0">
                            <input
                                type="text"
                                value={name}
                                onChange={(e) => setName(e.target.value)}
                                placeholder="Group name"
                                maxLength={100}
                                className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:outline-none focus:border-blue-500 mb-3"
                            />
                            <p className="text-xs text-gray-500 mb-2">
                                Add members ({memberIds.length} selected)
                            </p>
                            <div className="flex-1 min-h-0 mb-3">
                                <UserPicker
                                    selectedIds={memberIds}
                                    onToggle={(id) =>
                                        setMemberIds((prev) =>
                                            prev.includes(id)
                                                ? prev.filter((x) => x !== id)
                                                : [...prev, id]
                                        )
                                    }
                                    excludeIds={me ? [me.id] : []}
                                />
                            </div>
                            {error && (
                                <p className="text-sm text-red-600 mb-3">{error}</p>
                            )}
                            <div className="flex gap-2">
                                <button
                                    type="button"
                                    onClick={close}
                                    className="flex-1 py-3 border-2 border-gray-200 text-gray-700 rounded-xl font-semibold hover:bg-gray-50"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    disabled={create.isPending}
                                    className="flex-1 py-3 bg-gradient-to-r from-blue-500 to-blue-600 text-white rounded-xl font-semibold disabled:opacity-50"
                                >
                                    {create.isPending ? "Creating..." : "Create Group"}
                                </button>
                            </div>
                        </form>
                    </motion.div>
                </motion.div>
            )}
        </AnimatePresence>
    );
};

export default CreateGroupModal;
