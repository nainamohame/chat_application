import { Link, useParams } from "react-router-dom";
import { LogOut, Search, Users, MessageSquarePlus } from "lucide-react";
import { useState } from "react";
import { useConversations } from "../hooks/useConversations";
import { useGetOrCreateDm } from "../hooks/useConversations";
import { useUsers } from "../hooks/useUsers";
import { useAuthStore } from "../store/authStore";
import { useLogout } from "../hooks/useAuth";
import { useTypingStore } from "../store/typingStore";
import CreateGroupModal from "./CreateGroupModal";
import { useNavigate } from "react-router-dom";
import type { ConversationListItem } from "../services/conversationApi";

const initials = (name: string) =>
    name
        .split(" ")
        .map((s) => s[0])
        .filter(Boolean)
        .slice(0, 2)
        .join("")
        .toUpperCase();

const formatStamp = (iso: string | null) => {
    if (!iso) return "";
    const d = new Date(iso);
    const now = new Date();
    const sameDay =
        d.getFullYear() === now.getFullYear() &&
        d.getMonth() === now.getMonth() &&
        d.getDate() === now.getDate();
    if (sameDay) return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    const yesterday = new Date(now);
    yesterday.setDate(now.getDate() - 1);
    if (
        d.getFullYear() === yesterday.getFullYear() &&
        d.getMonth() === yesterday.getMonth() &&
        d.getDate() === yesterday.getDate()
    ) {
        return "Yesterday";
    }
    return d.toLocaleDateString([], { day: "2-digit", month: "short" });
};

const conversationDisplayName = (c: ConversationListItem, myId: number | undefined) => {
    if (c.type === "group") return c.name || "Untitled group";
    const idx = c.member_ids?.findIndex((id) => id !== myId) ?? -1;
    if (idx >= 0) return c.member_names?.[idx] || "Unknown";
    return c.member_names?.[0] || "Unknown";
};

const previewText = (c: ConversationListItem, myId: number | undefined) => {
    if (!c.last_message_content) return c.type === "group" ? "Group created" : "Say hi 👋";
    const prefix = c.last_message_sender_id === myId ? "You: " : "";
    return `${prefix}${c.last_message_content}`;
};

const ConversationList = () => {
    const { conversationId } = useParams();
    const activeId = conversationId ? parseInt(conversationId, 10) : null;
    const me = useAuthStore((s) => s.user);
    const { data: conversations, isLoading } = useConversations();
    const { data: allUsers } = useUsers();
    const logout = useLogout();
    const dm = useGetOrCreateDm();
    const typing = useTypingStore((s) => s.byConversation);
    const navigate = useNavigate();

    const [query, setQuery] = useState("");
    const [showCreate, setShowCreate] = useState(false);

    const filteredConvs = (conversations || []).filter((c) => {
        const display = conversationDisplayName(c, me?.id).toLowerCase();
        return display.includes(query.toLowerCase());
    });

    const knownDmIds = new Set(
        (conversations || [])
            .filter((c) => c.type === "dm" && c.dm_partner_id != null)
            .map((c) => c.dm_partner_id as number)
    );
    const usersWithoutDm = (allUsers || []).filter(
        (u) =>
            !knownDmIds.has(u.id) &&
            (u.name.toLowerCase().includes(query.toLowerCase()) ||
                u.email.toLowerCase().includes(query.toLowerCase()))
    );

    const startDm = (userId: number) =>
        dm.mutate(userId, {
            onSuccess: (conv) => navigate(`/chat/${conv.id}`),
        });

    return (
        <aside className="w-full md:border-r border-gray-200 bg-white flex flex-col h-full">
            <div className="p-4 border-b border-gray-200">
                <div className="flex items-center justify-between mb-3">
                    <h1 className="text-lg font-bold text-gray-800">Chats</h1>
                    <button
                        onClick={() => setShowCreate(true)}
                        className="p-2 rounded-lg bg-blue-50 text-blue-600 hover:bg-blue-100"
                        title="New group"
                    >
                        <MessageSquarePlus className="w-4 h-4" />
                    </button>
                </div>
                <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                    <input
                        value={query}
                        onChange={(e) => setQuery(e.target.value)}
                        placeholder="Search or start a new chat..."
                        className="w-full pl-9 pr-3 py-2 bg-gray-50 border border-gray-200 rounded-lg text-sm focus:outline-none focus:border-blue-500"
                    />
                </div>
            </div>

            <div className="flex-1 overflow-y-auto">
                {isLoading && <p className="p-4 text-sm text-gray-500">Loading...</p>}
                {!isLoading && filteredConvs.length === 0 && usersWithoutDm.length === 0 && (
                    <p className="p-4 text-sm text-gray-500">No chats yet.</p>
                )}

                {filteredConvs.map((c) => {
                    const display = conversationDisplayName(c, me?.id);
                    const isActive = activeId === c.id;
                    const hasUnread = c.unread_count > 0 && !isActive;
                    const typingIds = (typing[c.id] || []).filter((id) => id !== me?.id);
                    const typingNames = typingIds
                        .map((id) => {
                            const i = c.member_ids?.indexOf(id) ?? -1;
                            return i >= 0 ? c.member_names?.[i] : null;
                        })
                        .filter(Boolean) as string[];
                    const typingLabel =
                        typingNames.length === 0
                            ? null
                            : typingNames.length === 1
                                ? `${typingNames[0]} is typing…`
                                : typingNames.length === 2
                                    ? `${typingNames[0]} and ${typingNames[1]} are typing…`
                                    : "Several are typing…";

                    return (
                        <Link
                            key={c.id}
                            to={`/chat/${c.id}`}
                            className={`flex items-center gap-3 px-4 py-3 hover:bg-gray-50 transition border-b border-gray-100 ${isActive ? "bg-blue-50" : ""
                                }`}
                        >
                            <div
                                className={`w-11 h-11 rounded-full flex items-center justify-center text-white font-semibold flex-shrink-0 ${c.type === "group"
                                    ? "bg-gradient-to-br from-purple-400 to-purple-600"
                                    : "bg-gradient-to-br from-blue-400 to-blue-600"
                                    }`}
                            >
                                {c.type === "group" ? <Users className="w-5 h-5" /> : initials(display)}
                            </div>
                            <div className="flex-1 min-w-0">
                                <div className="flex items-center justify-between gap-2">
                                    <p
                                        className={`text-sm truncate ${hasUnread ? "font-bold text-gray-900" : "font-semibold text-gray-800"
                                            }`}
                                    >
                                        {display}
                                        {c.type === "group" && (
                                            <span className="text-xs text-gray-400 font-normal">
                                                {" "}· {c.member_ids?.length ?? 0}
                                            </span>
                                        )}
                                    </p>
                                    {c.last_message_at && (
                                        <span
                                            className={`text-[10px] flex-shrink-0 ${hasUnread ? "text-blue-600 font-semibold" : "text-gray-400"
                                                }`}
                                        >
                                            {formatStamp(c.last_message_at)}
                                        </span>
                                    )}
                                </div>
                                <div className="flex items-center justify-between gap-2 mt-0.5">
                                    <p
                                        className={`text-xs truncate ${typingLabel
                                            ? "text-blue-600 font-medium italic"
                                            : hasUnread
                                                ? "text-gray-700 font-medium"
                                                : "text-gray-500"
                                            }`}
                                    >
                                        {typingLabel || previewText(c, me?.id)}
                                    </p>
                                    {hasUnread && (
                                        <span className="bg-blue-600 text-white text-[10px] font-bold rounded-full px-1.5 min-w-[18px] h-[18px] flex items-center justify-center flex-shrink-0">
                                            {c.unread_count > 99 ? "99+" : c.unread_count}
                                        </span>
                                    )}
                                </div>
                            </div>
                        </Link>
                    );
                })}

                {usersWithoutDm.length > 0 && (
                    <>
                        <p className="px-4 py-2 text-[11px] uppercase text-gray-400 font-semibold tracking-wide bg-gray-50">
                            Start a new chat
                        </p>
                        {usersWithoutDm.map((u) => (
                            <button
                                key={u.id}
                                onClick={() => startDm(u.id)}
                                className="w-full flex items-center gap-3 px-4 py-3 hover:bg-gray-50 transition border-b border-gray-100 text-left"
                            >
                                <div className="w-11 h-11 rounded-full bg-gradient-to-br from-gray-300 to-gray-400 flex items-center justify-center text-white font-semibold flex-shrink-0">
                                    {initials(u.name)}
                                </div>
                                <div className="flex-1 min-w-0">
                                    <p className="text-sm font-semibold truncate">{u.name}</p>
                                    <p className="text-xs text-gray-500 truncate">{u.email}</p>
                                </div>
                            </button>
                        ))}
                    </>
                )}
            </div>

            <div className="flex items-center justify-between p-3 border-t border-gray-200 bg-gray-50">
                <div className="flex items-center gap-2 min-w-0">
                    <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-blue-600 rounded-full flex items-center justify-center text-white font-bold flex-shrink-0">
                        {me ? initials(me.name) : "?"}
                    </div>
                    <div className="min-w-0">
                        <p className="font-semibold text-sm truncate">{me?.name}</p>
                        <p className="text-xs text-gray-500 truncate">{me?.email}</p>
                    </div>
                </div>
                <button
                    onClick={() => logout.mutate()}
                    title="Log out"
                    className="p-2 rounded-lg hover:bg-gray-100 text-gray-600 flex-shrink-0"
                >
                    <LogOut className="w-4 h-4" />
                </button>
            </div>

            <CreateGroupModal open={showCreate} onClose={() => setShowCreate(false)} />
        </aside>
    );
};

export default ConversationList;
