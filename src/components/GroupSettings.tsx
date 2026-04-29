import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, UserPlus, LogOut, Pencil, Trash2, Check } from "lucide-react";
import { AxiosError } from "axios";
import {
    useAddMembers,
    useConversation,
    useRemoveMember,
    useRenameGroup,
} from "../hooks/useConversations";
import { useAuthStore } from "../store/authStore";
import UserPicker from "./UserPicker";

interface Props {
    open: boolean;
    onClose: () => void;
    conversationId: number;
    onLeave: () => void;
}

const initials = (name: string) =>
    name
        .split(" ")
        .map((s) => s[0])
        .filter(Boolean)
        .slice(0, 2)
        .join("")
        .toUpperCase();

const GroupSettings = ({ open, onClose, conversationId, onLeave }: Props) => {
    const me = useAuthStore((s) => s.user);
    const { data: conv } = useConversation(open ? conversationId : null);
    const rename = useRenameGroup(conversationId);
    const addMembers = useAddMembers(conversationId);
    const removeMember = useRemoveMember(conversationId);

    const [editingName, setEditingName] = useState(false);
    const [nameDraft, setNameDraft] = useState("");
    const [showAdd, setShowAdd] = useState(false);
    const [pickIds, setPickIds] = useState<number[]>([]);
    const [error, setError] = useState<string | null>(null);

    const myMember = conv?.members.find((m) => m.user_id === me?.id);
    const isAdmin = myMember?.role === "admin";

    const startRename = () => {
        setNameDraft(conv?.name || "");
        setEditingName(true);
    };

    const submitRename = () => {
        const next = nameDraft.trim();
        if (!next || next === conv?.name) {
            setEditingName(false);
            return;
        }
        rename.mutate(next, {
            onSuccess: () => setEditingName(false),
            onError: (err) => {
                const ax = err as AxiosError<{ message?: string }>;
                setError(ax.response?.data?.message || "Rename failed");
            },
        });
    };

    const submitAdd = () => {
        if (!pickIds.length) {
            setShowAdd(false);
            return;
        }
        addMembers.mutate(pickIds, {
            onSuccess: () => {
                setPickIds([]);
                setShowAdd(false);
            },
            onError: (err) => {
                const ax = err as AxiosError<{ message?: string }>;
                setError(ax.response?.data?.message || "Adding members failed");
            },
        });
    };

    const handleLeave = () => {
        if (!me) return;
        if (!confirm("Leave this group?")) return;
        removeMember.mutate(me.id, {
            onSuccess: () => {
                onLeave();
                onClose();
            },
        });
    };

    const handleRemove = (userId: number) => {
        if (!confirm("Remove this member?")) return;
        removeMember.mutate(userId);
    };

    return (
        <AnimatePresence>
            {open && (
                <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    onClick={(e) => e.target === e.currentTarget && onClose()}
                    className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 z-40"
                >
                    <motion.div
                        initial={{ scale: 0.95, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        exit={{ scale: 0.95, opacity: 0 }}
                        className="bg-white rounded-2xl p-4 md:p-6 max-w-md w-full shadow-2xl flex flex-col"
                        style={{ maxHeight: "min(85dvh, 720px)" }}
                    >
                        <div className="flex items-center justify-between mb-4">
                            <h2 className="text-xl font-bold text-gray-800">Group settings</h2>
                            <button
                                onClick={onClose}
                                className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-full"
                            >
                                <X className="w-5 h-5" />
                            </button>
                        </div>

                        <div className="mb-4 pb-4 border-b border-gray-100">
                            <p className="text-xs text-gray-500 uppercase font-semibold mb-1">Name</p>
                            {editingName ? (
                                <div className="flex gap-2">
                                    <input
                                        autoFocus
                                        value={nameDraft}
                                        onChange={(e) => setNameDraft(e.target.value)}
                                        className="flex-1 px-3 py-2 border-2 border-gray-200 rounded-lg focus:outline-none focus:border-blue-500"
                                    />
                                    <button
                                        onClick={submitRename}
                                        className="p-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                                    >
                                        <Check className="w-4 h-4" />
                                    </button>
                                </div>
                            ) : (
                                <div className="flex items-center justify-between">
                                    <p className="text-lg font-semibold">{conv?.name || "..."}</p>
                                    {isAdmin && (
                                        <button
                                            onClick={startRename}
                                            className="p-2 text-gray-500 hover:bg-gray-100 rounded-lg"
                                        >
                                            <Pencil className="w-4 h-4" />
                                        </button>
                                    )}
                                </div>
                            )}
                        </div>

                        <div className="flex items-center justify-between mb-2">
                            <p className="text-xs text-gray-500 uppercase font-semibold">
                                Members ({conv?.members.length ?? 0})
                            </p>
                            {isAdmin && !showAdd && (
                                <button
                                    onClick={() => setShowAdd(true)}
                                    className="flex items-center gap-1 text-sm text-blue-600 font-semibold hover:text-blue-700"
                                >
                                    <UserPlus className="w-4 h-4" />
                                    Add
                                </button>
                            )}
                        </div>

                        {showAdd ? (
                            <div className="flex flex-col flex-1 min-h-0 mb-3">
                                <div className="flex-1 min-h-[200px] mb-2">
                                    <UserPicker
                                        selectedIds={pickIds}
                                        onToggle={(id) =>
                                            setPickIds((prev) =>
                                                prev.includes(id)
                                                    ? prev.filter((x) => x !== id)
                                                    : [...prev, id]
                                            )
                                        }
                                        excludeIds={conv?.members.map((m) => m.user_id) ?? []}
                                    />
                                </div>
                                <div className="flex gap-2">
                                    <button
                                        onClick={() => {
                                            setShowAdd(false);
                                            setPickIds([]);
                                        }}
                                        className="flex-1 py-2 border-2 border-gray-200 rounded-lg text-sm font-semibold"
                                    >
                                        Cancel
                                    </button>
                                    <button
                                        onClick={submitAdd}
                                        disabled={addMembers.isPending}
                                        className="flex-1 py-2 bg-blue-600 text-white rounded-lg text-sm font-semibold disabled:opacity-50"
                                    >
                                        Add {pickIds.length > 0 ? `(${pickIds.length})` : ""}
                                    </button>
                                </div>
                            </div>
                        ) : (
                            <div className="flex-1 overflow-y-auto -mx-4 md:-mx-6 px-4 md:px-6 mb-3">
                                {conv?.members.map((m) => (
                                    <div
                                        key={m.user_id}
                                        className="flex items-center gap-3 py-2 border-b border-gray-100"
                                    >
                                        <div className="w-9 h-9 rounded-full bg-gradient-to-br from-blue-400 to-blue-600 flex items-center justify-center text-white font-semibold text-sm">
                                            {initials(m.name)}
                                        </div>
                                        <div className="flex-1 min-w-0">
                                            <p className="text-sm font-semibold truncate">
                                                {m.name}
                                                {m.user_id === me?.id && (
                                                    <span className="text-xs text-gray-500 font-normal"> (you)</span>
                                                )}
                                            </p>
                                            <p className="text-xs text-gray-500 truncate">
                                                {m.role === "admin" ? "Admin" : "Member"} · {m.email}
                                            </p>
                                        </div>
                                        {isAdmin && m.user_id !== me?.id && (
                                            <button
                                                onClick={() => handleRemove(m.user_id)}
                                                className="p-2 text-red-500 hover:bg-red-50 rounded-lg"
                                                title="Remove from group"
                                            >
                                                <Trash2 className="w-4 h-4" />
                                            </button>
                                        )}
                                    </div>
                                ))}
                            </div>
                        )}

                        {error && (
                            <p className="text-sm text-red-600 mb-2">{error}</p>
                        )}

                        <button
                            onClick={handleLeave}
                            className="w-full py-3 border-2 border-red-200 text-red-600 rounded-xl font-semibold flex items-center justify-center gap-2 hover:bg-red-50"
                        >
                            <LogOut className="w-4 h-4" />
                            Leave group
                        </button>
                    </motion.div>
                </motion.div>
            )}
        </AnimatePresence>
    );
};

export default GroupSettings;
