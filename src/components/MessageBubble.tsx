import { Check, CheckCheck } from "lucide-react";
import type { ChatMessage } from "../services/messageApi";

interface Props {
    message: ChatMessage;
    mine: boolean;
    showSender?: boolean;
}

const formatTime = (iso: string) => {
    const d = new Date(iso);
    return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
};

const StatusTicks = ({ message }: { message: ChatMessage }) => {
    if (message.id < 0) {
        return <Check className="w-3.5 h-3.5 opacity-60" />;
    }
    const audience = message.audience_size;
    if (audience <= 0) return <Check className="w-3.5 h-3.5 opacity-80" />;
    if (message.read_count >= audience) {
        return <CheckCheck className="w-3.5 h-3.5 text-sky-300" />;
    }
    if (message.delivered_count >= audience) {
        return <CheckCheck className="w-3.5 h-3.5 opacity-80" />;
    }
    return <Check className="w-3.5 h-3.5 opacity-80" />;
};

const MessageBubble = ({ message, mine, showSender }: Props) => {
    const tooltip =
        mine && message.audience_size > 0
            ? `Read by ${message.read_count}/${message.audience_size} · Delivered to ${message.delivered_count}/${message.audience_size}`
            : undefined;

    return (
        <div className={`flex ${mine ? "justify-end" : "justify-start"} mb-2`}>
            <div
                className={`max-w-[70%] px-4 py-2 rounded-2xl ${mine
                    ? "bg-gradient-to-r from-blue-500 to-blue-600 text-white rounded-br-sm"
                    : "bg-white text-gray-800 border border-gray-200 rounded-bl-sm"
                    }`}
            >
                {showSender && !mine && (
                    <p className="text-[11px] font-semibold text-blue-700 mb-0.5">
                        {message.sender_name}
                    </p>
                )}
                <p className="text-sm whitespace-pre-wrap break-words">{message.content}</p>
                <div
                    className={`flex items-center justify-end gap-1 mt-1 text-[10px] ${mine ? "text-blue-100" : "text-gray-400"
                        }`}
                    title={tooltip}
                >
                    <span>{formatTime(message.created_at)}</span>
                    {mine && <StatusTicks message={message} />}
                </div>
            </div>
        </div>
    );
};

export default MessageBubble;
