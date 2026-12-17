import { useEffect, useRef, useState, type FormEvent } from "react";
import { useNavigate, useParams } from "react-router-dom";

import {
    ArrowLeft,
    Send,
    Users,
    UserCircle,
    MessageCircle,
    LogOut,
    LoaderCircle,
    Circle,
} from "lucide-react";

import { getGroupDetails, getGroupMessages } from "../../api/group.api";
import { getUser, logout } from "../../api/auth.api";
import socket from "../../socket/socket.js";

type Participant = {
    _id: string;
    name?: string;
    email?: string;
    ProfileImage?: string;
};

type GroupDetails = {
    _id: string;
    grpName: string;
    grpImage_url?: string;
    grpAdminName?: string;
    grpAdmin?: string | Participant;
    participants: Participant[];
    isGrp?: boolean;
};

type GroupMessage = {
    _id: string;
    conversationId: string;
    senderId: string;
    msg: string;
    messageType?: string;
    createdAt?: string;
    _optimistic?: boolean;
};

type IncomingMessage = {
    _id?: string;
    conversationId?: string;
    senderId?: string | { _id?: string };
    msg?: string;
    messageType?: string;
    createdAt?: string;
    clientTempId?: string;
};

const getId = (id?: string | { _id?: string }): string => {
    if (!id) return "";
    return typeof id === "string" ? id : id._id || "";
};

const formatTime = (date?: string) => {
    if (!date) return "";
    const parsedDate = new Date(date);
    if (Number.isNaN(parsedDate.getTime())) return "";
    return parsedDate.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
};

export default function GroupChat() {
    const navigate = useNavigate();
    const { conversationId } = useParams<{ conversationId: string }>();

    const [userId, setUserId] = useState("");
    const [group, setGroup] = useState<GroupDetails | null>(null);
    const [messages, setMessages] = useState<GroupMessage[]>([]);
    const [message, setMessage] = useState("");

    const [loading, setLoading] = useState(true);
    const [loadingMessages, setLoadingMessages] = useState(true);
    const [socketConnected, setSocketConnected] = useState(false);
    const [groupJoined, setGroupJoined] = useState(false);
    const [sendingMessage, setSendingMessage] = useState(false);
    const [error, setError] = useState("");
    const [loggingOut, setLoggingOut] = useState(false);

    const messagesEndRef = useRef<HTMLDivElement | null>(null);
    const joinedRef = useRef(false);
    const tempIdCounter = useRef(0);

    // Load group + messages
    useEffect(() => {
        if (!conversationId) {
            navigate("/groups", { replace: true });
            return;
        }

        let mounted = true;

        const loadGroup = async () => {
            try {
                setLoading(true);
                setLoadingMessages(true);
                setError("");

                const [userResponse, groupResponse, messagesResponse] =
                    await Promise.all([
                        getUser(),
                        getGroupDetails(conversationId),
                        getGroupMessages(conversationId, 1, 100),
                    ]);

                if (!mounted) return;

                const currentUserId = userResponse?.user?._id;
                if (!currentUserId) {
                    navigate("/login", { replace: true });
                    return;
                }

                setUserId(currentUserId);
                setGroup(groupResponse.data);

                const fetchedMessages: GroupMessage[] = (
                    messagesResponse.data || []
                ).map((item: any) => ({
                    _id: item._id,
                    conversationId: item.conversationId?.toString() || conversationId,
                    senderId: getId(item.senderId),
                    msg: item.msg || "",
                    messageType: item.messageType || "text",
                    createdAt: item.createdAt,
                }));

                setMessages(fetchedMessages);
            } catch (err: any) {
                console.error("Load Group Error:", err);
                if (mounted) {
                    setError(err.response?.data?.message || "Unable to load group.");
                }
            } finally {
                if (mounted) {
                    setLoading(false);
                    setLoadingMessages(false);
                }
            }
        };

        loadGroup();

        return () => {
            mounted = false;
        };
    }, [conversationId, navigate]);

    // Socket room + listeners
    useEffect(() => {
        if (!conversationId || !userId || loading) return;

        joinedRef.current = false;
        setGroupJoined(false);

        const joinRoom = () => {
            setSocketConnected(true);
            joinedRef.current = false;
            setGroupJoined(false);
            socket.emit("joinGroup", { conversationId });
        };

        const handleConnect = () => {
            console.log("Group socket connected:", socket.id);
            joinRoom();
        };

        const handleDisconnect = () => {
            setSocketConnected(false);
            setGroupJoined(false);
            joinedRef.current = false;
        };

        const handleConnectError = (err: Error) => {
            console.error("Group socket error:", err.message);
            setError("Unable to connect to chat server.");
        };

        const handleGroupJoined = (data: { conversationId?: string; message?: string }) => {
            if (data.conversationId !== conversationId) return;
            joinedRef.current = true;
            setGroupJoined(true);
            setError("");
        };

        const handleGroupJoinError = (data: { message?: string }) => {
            joinedRef.current = false;
            setGroupJoined(false);
            setError(data?.message || "Unable to join group chat.");
        };

        // ✅ FIXED: clientTempId + fallback dedupe
        const handleReceiveMessage = (data: IncomingMessage) => {
            if (data.conversationId !== conversationId) return;
            if (!data._id || !data.msg) return;

            const senderId = getId(data.senderId);
            if (!senderId) return;

            const newMessage: GroupMessage = {
                _id: data._id,
                conversationId,
                senderId,
                msg: data.msg,
                messageType: data.messageType || "text",
                createdAt: data.createdAt,
            };

            setMessages((previous) => {
                // 1) clientTempId match
                let filtered = data.clientTempId
                    ? previous.filter((m) => m._id !== data.clientTempId)
                    : previous;

                // 2) Fallback: optimistic temp-* same sender + same msg (10s window)
                if (!data.clientTempId && senderId === userId) {
                    const now = Date.now();
                    filtered = filtered.filter((m) => {
                        if (!m._id.startsWith("temp-")) return true;
                        if (m.senderId !== senderId) return true;
                        if (m.msg !== newMessage.msg) return true;
                        const created = m.createdAt
                            ? new Date(m.createdAt).getTime()
                            : now;
                        return now - created > 10_000;
                    });
                }

                // 3) Real _id dedupe
                if (filtered.some((item) => item._id === newMessage._id)) {
                    return filtered;
                }

                return [...filtered, newMessage];
            });

            if (senderId === userId) {
                setSendingMessage(false);
                setMessage("");
            }
        };

        const handleMessageError = (data: { message?: string }) => {
            setSendingMessage(false);
            setError(data?.message || "Message could not be sent.");
        };

        socket.on("connect", handleConnect);
        socket.on("disconnect", handleDisconnect);
        socket.on("connect_error", handleConnectError);
        socket.on("groupJoined", handleGroupJoined);
        socket.on("groupJoinError", handleGroupJoinError);
        socket.on("receiveGrpMessage", handleReceiveMessage);
        socket.on("messageError", handleMessageError);

        if (socket.connected) {
            joinRoom();
        } else {
            socket.connect();
        }

        return () => {
            socket.off("connect", handleConnect);
            socket.off("disconnect", handleDisconnect);
            socket.off("connect_error", handleConnectError);
            socket.off("groupJoined", handleGroupJoined);
            socket.off("groupJoinError", handleGroupJoinError);
            socket.off("receiveGrpMessage", handleReceiveMessage);
            socket.off("messageError", handleMessageError);
            joinedRef.current = false;
        };
    }, [conversationId, userId, loading]);

    // Auto scroll
    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }, [messages]);

    const handleSendMessage = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();

        const trimmedMessage = message.trim();
        if (!trimmedMessage || sendingMessage) return;

        if (!socket.connected) {
            setError("Chat server is disconnected.");
            return;
        }

        if (!joinedRef.current || !groupJoined) {
            setError("Please wait until you join the group chat.");
            return;
        }

        setError("");
        setSendingMessage(true);

        // Optimistic
        const tempId = `temp-${++tempIdCounter.current}`;
        const optimistic: GroupMessage = {
            _id: tempId,
            conversationId: conversationId || "",
            senderId: userId,
            msg: trimmedMessage,
            messageType: "text",
            createdAt: new Date().toISOString(),
            _optimistic: true,
        };

        setMessages((previous) => [...previous, optimistic]);

        socket.emit("grpMessage", {
            conversationId,
            msg: trimmedMessage,
            messageType: "text",
            clientTempId: tempId, // ✅ ye zaroor bhejo
        });

        setMessage("");
    };

    const handleLogout = async () => {
        if (loggingOut) return;
        try {
            setLoggingOut(true);
            await logout();
            socket.disconnect();
            navigate("/login", { replace: true });
        } catch (err) {
            console.error("Logout Error:", err);
            setError("Unable to logout.");
        } finally {
            setLoggingOut(false);
        }
    };

    if (loading) {
        return (
            <div className="flex h-dvh items-center justify-center bg-[#faf8ef]">
                <div className="text-center">
                    <LoaderCircle className="mx-auto mb-3 h-9 w-9 animate-spin text-[#e87383]" />
                    <p className="text-sm text-[#92978b]">Loading group chat...</p>
                </div>
            </div>
        );
    }

    if (!group) {
        return (
            <div className="flex h-dvh flex-col items-center justify-center bg-[#faf8ef] px-5 text-center">
                <MessageCircle className="mb-4 h-12 w-12 text-[#e87383]" />
                <h2 className="text-xl font-bold text-[#344333]">Unable to open group</h2>
                <p className="mt-2 text-sm text-red-500">{error || "Group not found."}</p>
                <button
                    onClick={() => navigate("/groups")}
                    className="mt-5 rounded-xl bg-[#647b50] px-5 py-3 text-sm font-semibold text-white"
                >
                    Back to Groups
                </button>
            </div>
        );
    }

    return (
        <div className="flex h-dvh flex-col overflow-hidden bg-[#faf8ef] p-0 text-[#344333] sm:p-3 lg:p-5">
            <div className="mx-auto flex h-full w-full max-w-[1600px] flex-col overflow-hidden bg-white sm:rounded-3xl sm:border sm:border-[#eeede3] sm:shadow-xl">

                {/* HEADER */}
                <header className="flex items-center justify-between border-b border-[#eeede3] bg-[#fffdf9] px-3 py-3 sm:px-6 sm:py-4">
                    <div className="flex min-w-0 items-center gap-2 sm:gap-3">
                        <button
                            onClick={() => navigate("/groups")}
                            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-[#92978b] transition hover:bg-[#fce9eb] hover:text-[#e87383]"
                        >
                            <ArrowLeft size={21} />
                        </button>

                        <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-[#fce9eb] text-[#e87383] sm:h-12 sm:w-12">
                            {group.grpImage_url ? (
                                <img
                                    src={group.grpImage_url}
                                    alt={group.grpName}
                                    className="h-full w-full object-cover"
                                />
                            ) : (
                                <Users size={25} />
                            )}
                        </div>

                        <div className="min-w-0">
                            <h1 className="truncate text-sm font-bold sm:text-lg">
                                {group.grpName}
                            </h1>
                            <p className="mt-0.5 flex items-center gap-1.5 text-xs text-[#92978b]">
                                <Users size={13} />
                                {group.participants?.length || 0} members
                            </p>
                        </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-2 sm:gap-3">
                        <div className="hidden text-right sm:block">
                            <p className="text-xs font-semibold">
                                {groupJoined ? "Group connected" : "Connecting..."}
                            </p>
                            <p className="mt-1 flex items-center justify-end gap-1 text-[10px] text-[#92978b]">
                                <Circle
                                    size={7}
                                    fill="currentColor"
                                    className={groupJoined ? "text-[#79a56c]" : "text-[#e87383]"}
                                />
                                {socketConnected ? "Online" : "Offline"}
                            </p>
                        </div>
                        <button
                            onClick={handleLogout}
                            disabled={loggingOut}
                            title="Logout"
                            className="flex h-10 w-10 items-center justify-center rounded-xl text-[#92978b] transition hover:bg-[#fce9eb] hover:text-[#e87383] disabled:opacity-50"
                        >
                            {loggingOut ? (
                                <LoaderCircle size={19} className="animate-spin" />
                            ) : (
                                <LogOut size={19} />
                            )}
                        </button>
                    </div>
                </header>

                {/* MEMBERS */}
                <div className="flex items-center gap-2 overflow-x-auto border-b border-[#eeede3] bg-white px-3 py-2 sm:px-5 sm:py-3">
                    <span className="mr-2 shrink-0 text-[10px] font-bold uppercase tracking-wider text-[#92978b]">
                        Members
                    </span>
                    {group.participants?.map((participant) => (
                        <div
                            key={participant._id}
                            title={participant.name || participant.email}
                            className="flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-full border-2 border-white bg-[#fce9eb] text-[#e87383]"
                        >
                            {participant.ProfileImage ? (
                                <img
                                    src={participant.ProfileImage}
                                    alt={participant.name || "Member"}
                                    className="h-full w-full object-cover"
                                />
                            ) : (
                                <UserCircle size={19} />
                            )}
                        </div>
                    ))}
                </div>

                {/* MESSAGES */}
                <main className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto bg-[#fffefa] px-3 py-4 sm:px-6 sm:py-6">
                    {loadingMessages ? (
                        <div className="flex flex-1 items-center justify-center">
                            <LoaderCircle className="h-8 w-8 animate-spin text-[#e87383]" />
                        </div>
                    ) : messages.length === 0 ? (
                        <div className="flex flex-1 flex-col items-center justify-center text-center">
                            <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-3xl bg-[#fce9eb] text-[#e87383]">
                                <MessageCircle size={30} />
                            </div>
                            <h2 className="text-lg font-bold">Welcome to {group.grpName}</h2>
                            <p className="mt-2 max-w-xs text-sm leading-6 text-[#92978b]">
                                No messages yet. Send the first message and start the conversation!
                            </p>
                        </div>
                    ) : (
                        messages.map((item) => {
                            const isOwnMessage = item.senderId === userId;

                            const sender = group.participants?.find(
                                (participant) => participant._id === item.senderId
                            );

                            return (
                                <div
                                    key={item._id}
                                    className={`flex w-full ${isOwnMessage ? "justify-end" : "justify-start"
                                        }`}
                                >
                                    <div className="max-w-[85%] sm:max-w-[70%]">
                                        {!isOwnMessage && (
                                            <p className="mb-1 ml-2 text-[10px] font-bold text-[#647b50]">
                                                {sender?.name || "Group Member"}
                                            </p>
                                        )}
                                        <div
                                            className={`rounded-2xl px-4 py-3 shadow-sm ${isOwnMessage
                                                ? "rounded-br-sm bg-[#e87383] text-white"
                                                : "rounded-bl-sm border border-[#eeede3] bg-white text-[#344333]"
                                                }`}
                                        >
                                            <p className="wrap-break-word text-sm leading-6">
                                                {item.msg}
                                            </p>
                                            <p
                                                className={`mt-1 text-right text-[10px] ${isOwnMessage
                                                    ? "text-white/75"
                                                    : "text-[#92978b]"
                                                    }`}
                                            >
                                                {item._optimistic ? "Sending..." : formatTime(item.createdAt)}
                                            </p>
                                        </div>
                                    </div>
                                </div>
                            );
                        })
                    )}
                    <div ref={messagesEndRef} />
                </main>

                {error && (
                    <div className="border-t border-red-100 bg-red-50 px-5 py-2 text-xs text-red-500">
                        {error}
                    </div>
                )}

                {/* COMPOSER */}
                <footer className="border-t border-[#eeede3] bg-white p-2 sm:p-5">
                    <form
                        onSubmit={handleSendMessage}
                        className="flex items-center gap-2 rounded-2xl border border-[#eeede3] bg-[#fffefa] p-2 sm:gap-3"
                    >
                        <input
                            type="text"
                            placeholder={
                                groupJoined ? "Type a message..." : "Connecting to group..."
                            }
                            value={message}
                            onChange={(event) => {
                                setMessage(event.target.value);
                                setError("");
                            }}
                            disabled={!groupJoined || sendingMessage}
                            className="min-w-0 flex-1 bg-transparent px-3 py-2 text-sm outline-none placeholder:text-[#b5b5a9] disabled:opacity-50"
                        />
                        <button
                            type="submit"
                            disabled={!message.trim() || !groupJoined || sendingMessage}
                            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#e87383] text-white transition hover:bg-[#dc6476] disabled:cursor-not-allowed disabled:opacity-40 sm:h-11 sm:w-11"
                        >
                            {sendingMessage ? (
                                <LoaderCircle size={19} className="animate-spin" />
                            ) : (
                                <Send size={19} />
                            )}
                        </button>
                    </form>
                    <p className="mt-2 hidden text-center text-[10px] text-[#a5a99c] sm:block">
                        Messages are encrypted before being stored.
                    </p>
                </footer>
            </div>
        </div>
    );
}