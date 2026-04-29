// Browser-only "Teams-style" toast notifications using the Web Notification API.
// Active only while the browser is running. For closed-browser delivery we'd need
// a Service Worker + Web Push (out of scope for now).

let navigator: ((conversationId: number) => void) | null = null;

export const setNotificationNavigator = (
    fn: ((conversationId: number) => void) | null
) => {
    navigator = fn;
};

const isSupported = () =>
    typeof window !== "undefined" &&
    "Notification" in window &&
    typeof window.Notification !== "undefined";

export const ensureNotificationPermission = async (): Promise<NotificationPermission | "unsupported"> => {
    if (!isSupported()) {
        console.warn("[notifications] Notification API not supported in this browser");
        return "unsupported";
    }
    if (typeof window !== "undefined" && !window.isSecureContext) {
        console.warn(
            "[notifications] Page is not a secure context — browser will not prompt. " +
            "Open the app via http://localhost or HTTPS instead of an HTTP LAN IP."
        );
        return "denied";
    }
    if (Notification.permission === "granted") return "granted";
    if (Notification.permission === "denied") {
        console.warn(
            "[notifications] Permission was previously denied. Open the site settings " +
            "in the browser address bar and re-allow notifications, then refresh."
        );
        return "denied";
    }
    try {
        const result = await Notification.requestPermission();
        console.info(`[notifications] Permission: ${result}`);
        return result;
    } catch (err) {
        console.warn("[notifications] requestPermission failed:", err);
        return "denied";
    }
};

export const isInActiveConversation = (conversationId: number) => {
    if (typeof document === "undefined") return false;
    if (document.visibilityState !== "visible") return false;
    const m = window.location.pathname.match(/\/chat\/(\d+)/);
    if (!m) return false;
    return Number(m[1]) === conversationId;
};

export const showMessageNotification = (opts: {
    title: string;
    body: string;
    conversationId: number;
}) => {
    if (!isSupported()) return;
    if (Notification.permission !== "granted") return;
    try {
        const n = new Notification(opts.title, {
            body: opts.body,
            icon: "/vite.svg",
            tag: `conversation:${opts.conversationId}`,
        });
        n.onclick = () => {
            window.focus();
            n.close();
            navigator?.(opts.conversationId);
        };
    } catch {
        /* iOS Safari and a few others throw; ignore */
    }
};
