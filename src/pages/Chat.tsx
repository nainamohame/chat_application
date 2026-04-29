import { useEffect } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { MessageCircle } from "lucide-react";
import ConversationList from "../components/ConversationList";
import ChatWindow from "../components/ChatWindow";
import { useSocket } from "../hooks/useSocket";
import { useMe } from "../hooks/useAuth";
import { useAuthStore } from "../store/authStore";
import {
    ensureNotificationPermission,
    setNotificationNavigator,
} from "../services/notifications";

const Chat = () => {
    const { conversationId } = useParams();
    const activeId = conversationId ? parseInt(conversationId, 10) : null;
    const navigate = useNavigate();
    useSocket();
    const setAuth = useAuthStore((s) => s.setAuth);
    const accessToken = useAuthStore((s) => s.accessToken);
    const user = useAuthStore((s) => s.user);
    const meQuery = useMe(!!accessToken && !user);

    useEffect(() => {
        if (meQuery.data && accessToken) {
            setAuth(accessToken, meQuery.data.user);
        }
    }, [meQuery.data, accessToken, setAuth]);

    useEffect(() => {
        ensureNotificationPermission();
        setNotificationNavigator((id) => navigate(`/chat/${id}`));
        return () => setNotificationNavigator(null);
    }, [navigate]);

    return (
        <div className="h-dvh md:h-screen flex bg-gray-50 overflow-hidden">
            <div
                className={`${activeId ? "hidden md:flex" : "flex"} w-full md:w-80 flex-shrink-0`}
            >
                <ConversationList />
            </div>
            <div
                className={`${activeId ? "flex" : "hidden md:flex"} flex-1 min-w-0`}
            >
                {activeId ? (
                    <ChatWindow
                        conversationId={activeId}
                        onLeave={() => navigate("/chat", { replace: true })}
                    />
                ) : (
                    <div className="flex-1 flex items-center justify-center bg-gradient-to-br from-blue-50 to-white">
                        <div className="text-center">
                            <MessageCircle className="w-16 h-16 mx-auto text-blue-400 mb-3" />
                            <p className="text-gray-600 font-semibold">Pick a conversation</p>
                            <p className="text-sm text-gray-500">
                                Select a chat on the left or start a new one.
                            </p>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};

export default Chat;
