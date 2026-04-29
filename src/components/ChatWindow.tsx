import { useEffect, useMemo, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { ArrowLeft, Send, Settings, Users } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { useAuthStore } from "../store/authStore";
import { useConversation, conversationsKey } from "../hooks/useConversations";
import { useAppendMessage, useMessages } from "../hooks/useMessages";
import {
    sendMessageViaSocket,
    emitTyping,
    emitMessageRead,
} from "../hooks/useSocket";
import { sendMessageHttp, type ChatMessage } from "../services/messageApi";
import { useTypingStore } from "../store/typingStore";
import MessageBubble from "./MessageBubble";
import GroupSettings from "./GroupSettings";

interface Props {
    conversationId: number;
    onLeave?: () => void;
}

const TYPING_PAUSE_MS = 1500;
const EMPTY_TYPERS: number[] = [];

const initials = (name: string) =>
    name
        .split(" ")
        .map((s) => s[0])
        .filter(Boolean)
        .slice(0, 2)
        .join("")
        .toUpperCase();

const ChatWindow = ({ conversationId, onLeave }: Props) => {
    const me = useAuthStore((s) => s.user);
    const navigate = useNavigate();
    const qc = useQueryClient();
    const { data: conv } = useConversation(conversationId);
    const { data: messages, isLoading } = useMessages(conversationId);
    const append = useAppendMessage();
    const typersRaw = useTypingStore((s) => s.byConversation[conversationId]);
    const typers = typersRaw ?? EMPTY_TYPERS;

    const [text, setText] = useState("");
    const [showSettings, setShowSettings] = useState(false);
    const scrollRef = useRef<HTMLDivElement>(null);
    const typingTimerRef = useRef<number | null>(null);
    const wasTypingRef = useRef(false);

    const isGroup = conv?.type === "group";
    const otherDmMember = useMemo(
        () =>
            conv?.type === "dm"
                ? conv.members.find((m) => m.user_id !== me?.id) || null
                : null,
        [conv, me]
    );

    const headerName = isGroup ? conv?.name || "Group" : otherDmMember?.name || "...";
    const headerSubtitle = isGroup
        ? `${conv?.members.length ?? 0} members`
        : otherDmMember?.email || "";

    const typingNames = typers
        .filter((id) => id !== me?.id)
        .map((id) => conv?.members.find((m) => m.user_id === id)?.name)
        .filter(Boolean) as string[];
    const typingLabel =
        typingNames.length === 0
            ? null
            : typingNames.length === 1
                ? `${typingNames[0]} is typing…`
                : typingNames.length === 2
                    ? `${typingNames[0]} and ${typingNames[1]} are typing…`
                    : "Several are typing…";

    useEffect(() => {
        scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight });
    }, [messages, typingLabel]);

    // Mark unread incoming messages from this conversation as read.
    useEffect(() => {
        if (!me || !messages) return;
        const hasUnread = messages.some(
            (m) => m.sender_id !== me.id && m.read_count < m.audience_size
        );
        if (hasUnread) {
            emitMessageRead(conversationId);
            qc.invalidateQueries({ queryKey: conversationsKey });
        }
    }, [messages, conversationId, me, qc]);

    // Refresh sidebar badge for this conversation when opened.
    useEffect(() => {
        qc.invalidateQueries({ queryKey: conversationsKey });
    }, [conversationId, qc]);

    // Stop typing when switching chats or unmounting.
    useEffect(() => {
        const id = conversationId;
        return () => {
            if (wasTypingRef.current) {
                emitTyping(id, false);
                wasTypingRef.current = false;
            }
            if (typingTimerRef.current) {
                window.clearTimeout(typingTimerRef.current);
                typingTimerRef.current = null;
            }
        };
    }, [conversationId]);

    const handleTextChange = (e: ChangeEvent<HTMLInputElement>) => {
        setText(e.target.value);
        if (e.target.value.length === 0) {
            if (wasTypingRef.current) {
                emitTyping(conversationId, false);
                wasTypingRef.current = false;
            }
            return;
        }
        if (!wasTypingRef.current) {
            emitTyping(conversationId, true);
            wasTypingRef.current = true;
        }
        if (typingTimerRef.current) window.clearTimeout(typingTimerRef.current);
        typingTimerRef.current = window.setTimeout(() => {
            emitTyping(conversationId, false);
            wasTypingRef.current = false;
        }, TYPING_PAUSE_MS);
    };

    const onSubmit = async (e: FormEvent) => {
        e.preventDefault();
        const content = text.trim();
        if (!content || !me) return;
        setText("");
        if (wasTypingRef.current) {
            emitTyping(conversationId, false);
            wasTypingRef.current = false;
        }
        if (typingTimerRef.current) {
            window.clearTimeout(typingTimerRef.current);
            typingTimerRef.current = null;
        }

        const clientId = `c-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
        const audience = (conv?.members.length ?? 1) - 1;

        const optimistic: ChatMessage = {
            id: -Date.now(),
            conversation_id: conversationId,
            sender_id: me.id,
            sender_name: me.name,
            content,
            created_at: new Date().toISOString(),
            delivered_count: 0,
            read_count: 0,
            audience_size: Math.max(audience, 0),
            clientId,
        };
        append(optimistic);

        const sent = await sendMessageViaSocket(conversationId, content, clientId);
        if (!sent) {
            try {
                const fallback = await sendMessageHttp(conversationId, content);
                append({ ...fallback, clientId });
            } catch {
                /* keep optimistic; could mark as failed */
            }
        }
    };

    return (
        <section className="flex-1 flex flex-col bg-gradient-to-br from-blue-50 to-white">
            <header className="px-3 md:px-6 py-3 md:py-4 border-b border-gray-200 bg-white flex items-center gap-2 md:gap-3">
                <button
                    onClick={() => navigate("/chat")}
                    className="md:hidden p-2 -ml-1 rounded-lg hover:bg-gray-100 text-gray-600"
                    aria-label="Back to chats"
                >
                    <ArrowLeft className="w-5 h-5" />
                </button>
                <div
                    className={`w-10 h-10 rounded-full flex items-center justify-center text-white font-semibold flex-shrink-0 ${isGroup
                        ? "bg-gradient-to-br from-purple-400 to-purple-600"
                        : "bg-gradient-to-br from-blue-400 to-blue-600"
                        }`}
                >
                    {isGroup ? <Users className="w-5 h-5" /> : initials(headerName)}
                </div>
                <div className="flex-1 min-w-0">
                    <p className="font-semibold truncate">{headerName}</p>
                    <p className="text-xs text-gray-500 truncate">
                        {typingLabel ? (
                            <span className="text-blue-600 font-medium italic">{typingLabel}</span>
                        ) : (
                            headerSubtitle
                        )}
                    </p>
                </div>
                {isGroup && (
                    <button
                        onClick={() => setShowSettings(true)}
                        className="p-2 rounded-lg hover:bg-gray-100 text-gray-600"
                        title="Group settings"
                    >
                        <Settings className="w-4 h-4" />
                    </button>
                )}
            </header>

            <div ref={scrollRef} className="flex-1 overflow-y-auto p-6">
                {isLoading && <p className="text-center text-gray-500 text-sm">Loading...</p>}
                {!isLoading && (messages?.length ?? 0) === 0 && (
                    <p className="text-center text-gray-500 text-sm">
                        No messages yet — say hi!
                    </p>
                )}
                {messages?.map((m, idx) => {
                    const prev = idx > 0 ? messages[idx - 1] : null;
                    const showSender =
                        isGroup &&
                        m.sender_id !== me?.id &&
                        (!prev || prev.sender_id !== m.sender_id);
                    return (
                        <MessageBubble
                            key={`${m.id}-${m.clientId ?? ""}`}
                            message={m}
                            mine={m.sender_id === me?.id}
                            showSender={showSender}
                        />
                    );
                })}
                {typingLabel && (
                    <div className="flex justify-start mb-2">
                        <div className="bg-white border border-gray-200 rounded-2xl rounded-bl-sm px-4 py-2 inline-flex items-center gap-1">
                            <span className="w-1.5 h-1.5 rounded-full bg-gray-400 animate-bounce [animation-delay:-0.3s]" />
                            <span className="w-1.5 h-1.5 rounded-full bg-gray-400 animate-bounce [animation-delay:-0.15s]" />
                            <span className="w-1.5 h-1.5 rounded-full bg-gray-400 animate-bounce" />
                        </div>
                    </div>
                )}
            </div>

            <form
                onSubmit={onSubmit}
                className="p-4 border-t border-gray-200 bg-white flex items-center gap-3"
            >
                <input
                    value={text}
                    onChange={handleTextChange}
                    placeholder="Type a message..."
                    className="flex-1 px-4 py-3 border-2 border-gray-200 rounded-xl focus:outline-none focus:border-blue-500"
                />
                <button
                    type="submit"
                    disabled={!text.trim()}
                    className="p-3 bg-gradient-to-r from-blue-500 to-blue-600 text-white rounded-xl shadow-lg disabled:opacity-50"
                >
                    <Send className="w-5 h-5" />
                </button>
            </form>

            {isGroup && (
                <GroupSettings
                    open={showSettings}
                    onClose={() => setShowSettings(false)}
                    conversationId={conversationId}
                    onLeave={() => onLeave && onLeave()}
                />
            )}
        </section>
    );
};

export default ChatWindow;
