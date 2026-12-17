import { useState, useEffect, useRef, useMemo, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";

import {
    MessageCircle, Users, Settings, Search, Plus, MoreVertical,
    Phone, Video, Send, Paperclip, Smile, ArrowLeft, UserCircle,
    LogOut, Circle, Trash2, X, UsersRound, Menu,
} from "lucide-react";

import { getUser, logout } from "../../api/auth.api";
import { addFriend, getFriends, removeFriend, searchUsers } from "../../api/friend.api";
import { getConversations, getConversationMessages } from "../../api/conversation.api";
import socket from "../../socket/socket.js";

type Chat = {
    id: string;
    name: string;
    avatar?: string;
    message: string;
    time: string;
    online: boolean;
    unread: number;
    isGroup: boolean;
};

type User = {
    _id?: string;
    name?: string;
    email?: string;
    ProfileImage?: string;
    Bio?: string;
};

type Friend = {
    _id: string;
    name: string;
    email: string;
    ProfileImage?: string;
    Bio?: string;
};

type ChatMessage = {
    _id: string;
    conversationId?: string;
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
    receiverId?: string | { _id?: string };
    msg?: string;
    messageType?: string;
    createdAt?: string;
    clientTempId?: string;
};

type ConversationParticipant = {
    _id: string;
    name?: string;
    email?: string;
    ProfileImage?: string;
    Bio?: string;
};

type Conversation = {
    _id: string;
    participants: ConversationParticipant[];
    isGrp: boolean;
    updatedAt?: string;
};

const getId = (id: string | { _id?: string } | undefined): string => {
    if (!id) return "";
    return typeof id === "string" ? id : id._id || "";
};

const formatMessageTime = (date?: string) => {
    if (!date) return "";
    const parsedDate = new Date(date);
    if (Number.isNaN(parsedDate.getTime())) return "";
    return parsedDate.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
};

export default function ChatDashboard() {
    const navigate = useNavigate();

    const [user, setUser] = useState<User | null>(null);
    const [loadingUser, setLoadingUser] = useState(true);
    const [loggingOut, setLoggingOut] = useState(false);

    const [Model, setModel] = useState(false);
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

    const [chats, setChats] = useState<Chat[]>([]);
    const [selectedChatId, setSelectedChatId] = useState<string | null>(null);

    const [search, setSearch] = useState("");
    const [message, setMessage] = useState("");
    const [mobileChatOpen, setMobileChatOpen] = useState(false);

    const [friendEmail, setFriendEmail] = useState("");
    const [addingFriend, setAddingFriend] = useState(false);
    const [searchingUser, setSearchingUser] = useState(false);
    const [loadingFriends, setLoadingFriends] = useState(false);

    const [, setFriends] = useState<Friend[]>([]);
    const [searchedUser, setSearchedUser] = useState<Friend | null>(null);
    const [isAlreadyFriend, setIsAlreadyFriend] = useState(false);

    const [removingFriendId, setRemovingFriendId] = useState<string | null>(null);

    const [friendError, setFriendError] = useState("");
    const [friendSuccess, setFriendSuccess] = useState("");

    const [messages, setMessages] = useState<Record<string, ChatMessage[]>>({});

    const [messageError, setMessageError] = useState("");
    const [sendingMessage, setSendingMessage] = useState(false);
    const [loadingHistory, setLoadingHistory] = useState(false);

    const [conversationIds, setConversationIds] = useState<Record<string, string>>({});

    const selectedChatRef = useRef<string | null>(null);
    const pendingRecipientsRef = useRef<Map<string, string[]>>(new Map());
    const messagesEndRef = useRef<HTMLDivElement | null>(null);
    const tempIdCounter = useRef(0);

    useEffect(() => {
        selectedChatRef.current = selectedChatId;
    }, [selectedChatId]);

    // ---------- Fetch friends + conversations ----------
    const fetchFriends = async (userId?: string) => {
        try {
            setLoadingFriends(true);

            const [friendsResponse, conversationsResponse] = await Promise.all([
                getFriends(),
                getConversations(),
            ]);

            const fetchedFriends: Friend[] = friendsResponse.friends || [];
            const conversations: Conversation[] = conversationsResponse.conversations || [];

            setFriends(fetchedFriends);

            const conversationMap: Record<string, string> = {};

            conversations.forEach((conversation) => {
                if (conversation.isGrp) return;

                const otherParticipant = conversation.participants.find(
                    (participant) => participant._id !== userId
                );

                if (otherParticipant) {
                    conversationMap[otherParticipant._id] = conversation._id;
                }
            });

            setConversationIds(conversationMap);

            const formattedChats: Chat[] = fetchedFriends.map((friend) => ({
                id: friend._id,
                name: friend.name,
                avatar: friend.ProfileImage,
                message: friend.Bio || "Start a conversation",
                time: "",
                online: false,
                unread: 0,
                isGroup: false,
            }));

            setChats(formattedChats);
        } catch (error) {
            console.error("Get Friends/Conversations Error:", error);
        } finally {
            setLoadingFriends(false);
        }
    };

    // ---------- Add message (dedupe + optimistic replace + fallback) ----------
    const addMessageToChat = (chatId: string, incoming: IncomingMessage) => {
        const senderId = getId(incoming.senderId);
        if (!incoming._id || !senderId || !incoming.msg) return;

        const newMessage: ChatMessage = {
            _id: incoming._id,
            conversationId: incoming.conversationId,
            senderId,
            msg: incoming.msg,
            messageType: incoming.messageType || "text",
            createdAt: incoming.createdAt,
        };

        setMessages((previous) => {
            const currentMessages = previous[chatId] || [];

            // 1) clientTempId match
            let filtered = incoming.clientTempId
                ? currentMessages.filter((m) => m._id !== incoming.clientTempId)
                : currentMessages;

            // 2) Fallback: optimistic temp-* same sender + same msg (10s window)
            if (!incoming.clientTempId && senderId === user?._id) {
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
                return { ...previous, [chatId]: filtered };
            }

            return { ...previous, [chatId]: [...filtered, newMessage] };
        });

        setChats((previous) =>
            previous.map((chat) =>
                chat.id === chatId
                    ? {
                        ...chat,
                        message: newMessage.msg,
                        time: formatMessageTime(newMessage.createdAt),
                    }
                    : chat
            )
        );
    };

    // ---------- Fetch history ----------
    const fetchChatHistory = async (friendId: string, conversationId: string) => {
        try {
            setLoadingHistory(true);
            setMessageError("");

            const response = await getConversationMessages(conversationId);

            const fetchedMessages: ChatMessage[] = (response.messages || []).map(
                (item: IncomingMessage) => ({
                    _id: item._id || "",
                    conversationId: item.conversationId,
                    senderId: getId(item.senderId),
                    msg: item.msg || "",
                    messageType: item.messageType || "text",
                    createdAt: item.createdAt,
                })
            );

            setMessages((previous) => ({
                ...previous,
                [friendId]: fetchedMessages,
            }));

            if (fetchedMessages.length > 0) {
                const lastMessage = fetchedMessages[fetchedMessages.length - 1];
                setChats((previous) =>
                    previous.map((chat) =>
                        chat.id === friendId
                            ? {
                                ...chat,
                                message: lastMessage.msg,
                                time: formatMessageTime(lastMessage.createdAt),
                            }
                            : chat
                    )
                );
            }
        } catch (error: any) {
            console.error("Chat History Error:", error);
            setMessageError(
                error.response?.data?.message || "Unable to load previous messages."
            );
        } finally {
            setLoadingHistory(false);
        }
    };

    // ---------- Load user ----------
    useEffect(() => {
        let mounted = true;

        const fetchUser = async () => {
            try {
                const response = await getUser();

                if (!response?.user) {
                    navigate("/login", { replace: true });
                    return;
                }

                if (mounted) setUser(response.user);
            } catch (error) {
                console.error("Get User Error:", error);
                if (mounted) navigate("/login", { replace: true });
            } finally {
                if (mounted) setLoadingUser(false);
            }
        };

        const handleSessionExpired = () => navigate("/login", { replace: true });

        window.addEventListener("auth:session-expired", handleSessionExpired);
        fetchUser();

        return () => {
            mounted = false;
            window.removeEventListener("auth:session-expired", handleSessionExpired);
        };
    }, [navigate]);

    useEffect(() => {
        if (!user) return;
        fetchFriends(user._id);
    }, [user]);

    // ---------- Load history on chat select ----------
    useEffect(() => {
        if (!selectedChatId) return;

        const conversationId = conversationIds[selectedChatId];

        if (!conversationId) {
            setLoadingHistory(false);
            setMessages((previous) => ({
                ...previous,
                [selectedChatId]: previous[selectedChatId] || [],
            }));
            return;
        }

        fetchChatHistory(selectedChatId, conversationId);
    }, [selectedChatId, conversationIds]);

    // ---------- Socket setup (single, stable) ----------
    useEffect(() => {
        if (loadingUser || !user) return;

        const handleConnect = () => console.log("Socket connected:", socket.id);
        const handleDisconnect = (reason: string) =>
            console.log("Socket disconnected:", reason);

        const handleConnectError = (error: Error) => {
            console.error("Socket connection error:", error.message);
            setMessageError("Unable to connect to chat server.");
        };

        const handleMessageSent = (data: IncomingMessage) => {
            const msgText = data.msg || "";
            const recipients = pendingRecipientsRef.current.get(msgText);
            const recipientId = recipients?.shift();

            if (recipients && recipients.length === 0) {
                pendingRecipientsRef.current.delete(msgText);
            }

            const chatId = recipientId || selectedChatRef.current;

            if (chatId) {
                if (data.conversationId) {
                    setConversationIds((previous) => ({
                        ...previous,
                        [chatId]: data.conversationId!,
                    }));
                }
                addMessageToChat(chatId, data);
            }

            setSendingMessage(false);
            setMessageError("");
        };

        const handleReceiveMessage = (data: IncomingMessage) => {
            const senderId = getId(data.senderId);
            if (!senderId) return;

            if (data.conversationId) {
                setConversationIds((previous) => ({
                    ...previous,
                    [senderId]: data.conversationId!,
                }));
            }

            addMessageToChat(senderId, data);
        };

        const handleMessageError = (error: { message?: string }) => {
            setSendingMessage(false);
            setMessageError(error?.message || "Message could not be sent.");
        };

        socket.on("connect", handleConnect);
        socket.on("disconnect", handleDisconnect);
        socket.on("connect_error", handleConnectError);
        socket.on("messageSent", handleMessageSent);
        socket.on("receiveMessage", handleReceiveMessage);
        socket.on("messageError", handleMessageError);

        if (!socket.connected) {
            socket.connect();
        }

        return () => {
            socket.off("connect", handleConnect);
            socket.off("disconnect", handleDisconnect);
            socket.off("connect_error", handleConnectError);
            socket.off("messageSent", handleMessageSent);
            socket.off("receiveMessage", handleReceiveMessage);
            socket.off("messageError", handleMessageError);
        };
    }, [loadingUser, user]);

    // ---------- Auto-scroll ----------
    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }, [selectedChatId, messages]);

    // ---------- Send message (optimistic) ----------
    const handleSendMessage = (e: FormEvent<HTMLFormElement>) => {
        e.preventDefault();

        const trimmedMessage = message.trim();
        if (!trimmedMessage || !selectedChatId || sendingMessage) return;

        if (!socket.connected) {
            setMessageError("Chat server is not connected. Please try again.");
            return;
        }

        setMessageError("");
        setSendingMessage(true);

        const existingRecipients =
            pendingRecipientsRef.current.get(trimmedMessage) || [];
        pendingRecipientsRef.current.set(trimmedMessage, [
            ...existingRecipients,
            selectedChatId,
        ]);

        const tempId = `temp-${++tempIdCounter.current}`;
        const optimisticMessage: ChatMessage = {
            _id: tempId,
            senderId: user?._id || "",
            msg: trimmedMessage,
            messageType: "text",
            createdAt: new Date().toISOString(),
            _optimistic: true,
        };

        setMessages((previous) => ({
            ...previous,
            [selectedChatId]: [...(previous[selectedChatId] || []), optimisticMessage],
        }));

        setChats((previous) =>
            previous.map((chat) =>
                chat.id === selectedChatId
                    ? {
                        ...chat,
                        message: trimmedMessage,
                        time: formatMessageTime(new Date().toISOString()),
                    }
                    : chat
            )
        );

        socket.emit("sendMessage", {
            receiverId: selectedChatId,
            msg: trimmedMessage,
            messageType: "text",
            clientTempId: tempId,
        });

        setMessage("");
    };

    // ---------- Friend actions ----------
    const handleSearchUser = async (e: FormEvent<HTMLFormElement>) => {
        e.preventDefault();

        if (!friendEmail.trim()) {
            setFriendError("Please enter an email address");
            return;
        }

        try {
            setSearchingUser(true);
            setFriendError("");
            setFriendSuccess("");
            setSearchedUser(null);
            setIsAlreadyFriend(false);

            const response = await searchUsers(friendEmail.trim());

            if (response?.user) {
                setSearchedUser(response.user);
                setIsAlreadyFriend(response.isFriend || false);
            } else {
                setFriendError("User not found");
            }
        } catch (error: any) {
            console.error("Search User Error:", error);
            setFriendError(error.response?.data?.message || "Failed to search user");
        } finally {
            setSearchingUser(false);
        }
    };

    const handleAddFriend = async () => {
        if (!searchedUser?._id) {
            setFriendError("Please search for a user first");
            return;
        }

        try {
            setAddingFriend(true);
            setFriendError("");
            setFriendSuccess("");

            await addFriend(searchedUser._id);

            setFriendSuccess("Friend added successfully!");
            setIsAlreadyFriend(true);

            await fetchFriends(user?._id);
        } catch (error: any) {
            console.error("Add Friend Error:", error);
            setFriendError(error.response?.data?.message || "Failed to add friend");
        } finally {
            setAddingFriend(false);
        }
    };

    const handleRemoveFriend = async (userId: string) => {
        const confirmRemove = window.confirm(
            "Are you sure you want to remove this friend?"
        );
        if (!confirmRemove) return;

        try {
            setRemovingFriendId(userId);
            await removeFriend(userId);

            setFriends((prev) => prev.filter((friend) => friend._id !== userId));
            setChats((prev) => prev.filter((chat) => chat.id !== userId));
            setMessages((prev) => {
                const updated = { ...prev };
                delete updated[userId];
                return updated;
            });
            setConversationIds((prev) => {
                const updated = { ...prev };
                delete updated[userId];
                return updated;
            });

            if (selectedChatId === userId) {
                setSelectedChatId(null);
                setMobileChatOpen(false);
            }

            if (searchedUser?._id === userId) setIsAlreadyFriend(false);
        } catch (error: any) {
            console.error("Remove Friend Error:", error);
            alert(error.response?.data?.message || "Failed to remove friend");
        } finally {
            setRemovingFriendId(null);
        }
    };

    const closeFriendModal = () => {
        setModel(false);
        setFriendEmail("");
        setSearchedUser(null);
        setIsAlreadyFriend(false);
        setFriendError("");
        setFriendSuccess("");
    };

    const handleLogout = async () => {
        if (loggingOut) return;

        try {
            setLoggingOut(true);
            await logout();
            socket.disconnect();
            setUser(null);
            navigate("/login", { replace: true });
        } catch (error) {
            console.error("Logout Error:", error);
            alert("Logout failed. Please try again.");
        } finally {
            setLoggingOut(false);
        }
    };

    const userName = user?.name || "My Account";
    const userEmail = user?.email || "ChatSphere";
    const userImage = user?.ProfileImage;

    const selectedChat = useMemo(
        () => chats.find((chat) => chat.id === selectedChatId),
        [chats, selectedChatId]
    );

    const selectedMessages = selectedChatId ? messages[selectedChatId] || [] : [];

    const filteredChats = useMemo(
        () =>
            chats.filter((chat) =>
                chat.name.toLowerCase().includes(search.toLowerCase())
            ),
        [chats, search]
    );

    const handleSelectChat = (id: string) => {
        setSelectedChatId(id);
        setMobileChatOpen(true);
        setMessageError("");
    };

    if (loadingUser) {
        return (
            <div className="flex h-dvh items-center justify-center bg-[#faf8ef]">
                <div className="text-center">
                    <div className="mx-auto mb-3 h-9 w-9 animate-spin rounded-full border-4 border-[#fce9eb] border-t-[#e87383]" />
                    <p className="text-sm text-[#92978b]">Loading your account...</p>
                </div>
            </div>
        );
    }

    return (
        <div className="h-dvh overflow-hidden bg-[#faf8ef] p-0 text-[#344333] sm:p-3 lg:p-5">
            <div className="mx-auto flex h-full max-w-[1600px] overflow-hidden bg-white sm:rounded-3xl sm:border sm:border-[#eeede3] sm:shadow-xl">

                {/* ---------- Desktop Navigation Rail ---------- */}
                <aside className="hidden w-16 shrink-0 flex-col items-center justify-between border-r border-[#eeede3] bg-[#fffdf7] py-7 lg:flex xl:w-20">
                    <div className="flex flex-col items-center gap-9">
                        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#e87383] text-white shadow-lg shadow-pink-100">
                            <MessageCircle size={25} />
                        </div>
                        <nav className="flex flex-col items-center gap-5">
                            <button
                                title="Chats"
                                className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#fce9eb] text-[#e87383]"
                            >
                                <MessageCircle size={21} />
                            </button>
                            <button
                                onClick={() => setModel(true)}
                                title="Add Friend"
                                className="flex h-12 w-12 items-center justify-center rounded-xl text-[#9ca493] transition hover:bg-[#f1f3e9] hover:text-[#647b50]"
                            >
                                <Users size={21} />
                            </button>
                            <button
                                onClick={() => navigate("/groups")}
                                title="Groups"
                                className="flex h-12 w-12 items-center justify-center rounded-xl text-[#9ca493] transition hover:bg-[#f1f3e9] hover:text-[#647b50]"
                            >
                                <UsersRound size={21} />
                            </button>
                            <button
                                title="Profile"
                                className="flex h-12 w-12 items-center justify-center rounded-xl text-[#9ca493] transition hover:bg-[#f1f3e9] hover:text-[#647b50]"
                            >
                                <UserCircle size={21} />
                            </button>
                        </nav>
                    </div>
                    <div className="flex flex-col items-center gap-5">
                        <button title="Settings" className="text-[#9ca493] hover:text-[#647b50]">
                            <Settings size={21} />
                        </button>
                        <button
                            onClick={handleLogout}
                            disabled={loggingOut}
                            title="Logout"
                            className="text-[#9ca493] transition hover:text-[#e87383] disabled:opacity-50"
                        >
                            <LogOut size={21} />
                        </button>
                        <div className="flex h-10 w-10 items-center justify-center overflow-hidden rounded-full border-2 border-[#e87383] bg-[#fce9eb] text-[#e87383]">
                            {userImage ? (
                                <img src={userImage} alt={userName} className="h-full w-full object-cover" />
                            ) : (
                                <UserCircle size={23} />
                            )}
                        </div>
                    </div>
                </aside>

                {/* ---------- Friends Sidebar ---------- */}
                <section
                    className={`w-full min-h-0 shrink-0 flex-col border-r border-[#eeede3] bg-[#fffdf9] pb-16 sm:w-[320px] xl:w-90 lg:pb-0 ${mobileChatOpen ? "hidden lg:flex" : "flex"
                        }`}
                >
                    <div className="px-4 pb-4 pt-5 sm:px-5 sm:pb-5 sm:pt-6">
                        <div className="mb-6 flex items-center justify-between">
                            <div>
                                <h1 className="text-xl font-extrabold tracking-tight sm:text-2xl">
                                    Messages
                                </h1>
                                <p className="mt-1 text-xs text-[#9ca493]">
                                    Stay connected with your people
                                </p>
                            </div>
                            <button
                                onClick={() => {
                                    setModel(true);
                                    setFriendError("");
                                    setFriendSuccess("");
                                }}
                                title="Add Friend"
                                className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#e87383] text-white shadow-md shadow-pink-100 transition hover:bg-[#dc6476]"
                            >
                                <Plus size={21} />
                            </button>
                        </div>

                        {Model && (
                            <div className="mb-5 rounded-2xl border border-[#eeede3] bg-white p-4">
                                <div className="mb-3 flex items-center justify-between">
                                    <h3 className="text-sm font-bold">Add New Friend</h3>
                                    <button
                                        onClick={closeFriendModal}
                                        className="text-[#92978b] hover:text-[#e87383]"
                                    >
                                        <X size={18} />
                                    </button>
                                </div>

                                <form onSubmit={handleSearchUser}>
                                    <label className="mb-2 block text-xs font-medium text-[#92978b]">
                                        Search by email address
                                    </label>
                                    <input
                                        type="email"
                                        placeholder="Enter friend's email"
                                        value={friendEmail}
                                        onChange={(e) => {
                                            setFriendEmail(e.target.value);
                                            setFriendError("");
                                            setFriendSuccess("");
                                            setSearchedUser(null);
                                            setIsAlreadyFriend(false);
                                        }}
                                        className="w-full rounded-xl border border-[#eeede3] bg-white px-3 py-3 text-xs outline-none transition focus:border-[#e87383]"
                                    />
                                    {friendError && (
                                        <p className="mt-2 text-xs text-red-500">{friendError}</p>
                                    )}
                                    {friendSuccess && (
                                        <p className="mt-2 text-xs text-green-600">{friendSuccess}</p>
                                    )}
                                    <button
                                        type="submit"
                                        disabled={searchingUser || !friendEmail.trim()}
                                        className="mt-3 flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-[#647b50] text-sm font-semibold text-white transition hover:bg-[#526a40] disabled:opacity-50"
                                    >
                                        <Search size={16} />
                                        {searchingUser ? "Searching..." : "Search User"}
                                    </button>
                                </form>

                                {searchedUser && (
                                    <div className="mt-4 rounded-xl border border-[#eeede3] bg-[#fffefa] p-3">
                                        <div className="flex items-center gap-3">
                                            <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#fce9eb] text-[#e87383]">
                                                {searchedUser.ProfileImage ? (
                                                    <img
                                                        src={searchedUser.ProfileImage}
                                                        alt={searchedUser.name}
                                                        className="h-full w-full object-cover"
                                                    />
                                                ) : (
                                                    <UserCircle size={27} />
                                                )}
                                            </div>
                                            <div className="min-w-0 flex-1">
                                                <h4 className="truncate text-sm font-bold text-[#344333]">
                                                    {searchedUser.name}
                                                </h4>
                                                <p className="truncate text-xs text-[#92978b]">
                                                    {searchedUser.email}
                                                </p>
                                            </div>
                                        </div>
                                        {searchedUser.Bio && (
                                            <p className="mt-3 text-xs leading-5 text-[#92978b]">
                                                {searchedUser.Bio}
                                            </p>
                                        )}
                                        {isAlreadyFriend ? (
                                            <div className="mt-3 flex h-10 items-center justify-center rounded-xl bg-[#eef4e9] text-xs font-semibold text-[#647b50]">
                                                Already in your friends list
                                            </div>
                                        ) : (
                                            <button
                                                type="button"
                                                onClick={handleAddFriend}
                                                disabled={addingFriend}
                                                className="mt-3 flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-[#e87383] text-sm font-semibold text-white transition hover:bg-[#dc6476] disabled:opacity-50"
                                            >
                                                <Plus size={16} />
                                                {addingFriend ? "Adding..." : "Add Friend"}
                                            </button>
                                        )}
                                    </div>
                                )}
                            </div>
                        )}

                        <div className="relative mt-4">
                            <Search
                                size={18}
                                className="absolute left-4 top-1/2 -translate-y-1/2 text-[#a3a99a]"
                            />
                            <input
                                type="text"
                                placeholder="Search conversations..."
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                className="w-full rounded-xl border border-[#eeede3] bg-white py-3 pl-11 pr-4 text-xs outline-none transition focus:border-[#e87383]"
                            />
                        </div>
                    </div>

                    <div className="flex items-center justify-between px-5 pb-3">
                        <h2 className="text-xs font-bold uppercase tracking-wider text-[#9ca493]">
                            All conversations
                        </h2>
                        <span className="text-xs text-[#e87383]">
                            {filteredChats.length} friends
                        </span>
                    </div>

                    {/* Friends List */}
                    <div className="min-h-0 flex-1 overflow-y-auto px-3 pb-4">
                        {loadingFriends ? (
                            <div className="py-10 text-center text-xs text-[#92978b]">
                                Loading friends...
                            </div>
                        ) : (
                            filteredChats.map((chat) => (
                                <div
                                    key={chat.id}
                                    className={`mb-2 flex items-center gap-2 rounded-2xl p-2 transition ${selectedChatId === chat.id
                                        ? "bg-[#fcebed]"
                                        : "hover:bg-[#f5f5ee]"
                                        }`}
                                >
                                    <button
                                        onClick={() => handleSelectChat(chat.id)}
                                        className="flex min-w-0 flex-1 items-center gap-3 p-1 text-left"
                                    >
                                        <div className="relative flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#fce9eb] text-[#e87383]">
                                            {chat.avatar ? (
                                                <img
                                                    src={chat.avatar}
                                                    alt={chat.name}
                                                    className="h-12 w-12 rounded-full object-cover"
                                                />
                                            ) : (
                                                <UserCircle size={25} />
                                            )}
                                            {chat.online && (
                                                <span className="absolute bottom-0 right-0 h-3 w-3 rounded-full border-2 border-white bg-[#79a56c]" />
                                            )}
                                        </div>
                                        <div className="min-w-0 flex-1">
                                            <div className="flex items-center justify-between gap-2">
                                                <h3 className="truncate text-sm font-bold">
                                                    {chat.name}
                                                </h3>
                                                <span className="shrink-0 text-[10px] text-[#92978b]">
                                                    {chat.time}
                                                </span>
                                            </div>
                                            <p className="mt-1 truncate text-xs text-[#92978b]">
                                                {chat.message}
                                            </p>
                                        </div>
                                    </button>

                                    <button
                                        onClick={() => handleRemoveFriend(chat.id)}
                                        disabled={removingFriendId === chat.id}
                                        title="Remove Friend"
                                        className="shrink-0 p-2 text-[#b2b5a9] transition hover:text-[#e87383] disabled:opacity-40"
                                    >
                                        <Trash2 size={16} />
                                    </button>
                                </div>
                            ))
                        )}

                        {!loadingFriends && filteredChats.length === 0 && (
                            <div className="flex flex-col items-center px-5 py-12 text-center">
                                <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-[#fce9eb] text-[#e87383]">
                                    <Users size={29} />
                                </div>
                                <h3 className="text-sm font-bold text-[#344333]">
                                    {search ? "No friends found" : "No friends yet"}
                                </h3>
                                <p className="mt-2 max-w-55 text-xs leading-5 text-[#92978b]">
                                    {search
                                        ? "Try searching with a different name."
                                        : "Add a friend to start building your ChatSphere network."}
                                </p>
                            </div>
                        )}
                    </div>

                    {/* Mobile Profile Footer (only when chat is not open) */}
                    {!mobileChatOpen && (
                        <div className="flex items-center gap-3 border-t border-[#eeede3] p-4 lg:hidden">
                            <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#fce9eb] text-[#e87383]">
                                {userImage ? (
                                    <img src={userImage} alt={userName} className="h-full w-full object-cover" />
                                ) : (
                                    <UserCircle size={23} />
                                )}
                            </div>
                            <div className="min-w-0">
                                <p className="truncate text-sm font-bold">{userName}</p>
                                <p className="truncate text-xs text-[#92978b]">{userEmail}</p>
                            </div>
                            <button
                                onClick={handleLogout}
                                disabled={loggingOut}
                                title="Logout"
                                className="ml-auto text-[#9ca493] transition hover:text-[#e87383] disabled:opacity-50"
                            >
                                <LogOut size={20} />
                            </button>
                        </div>
                    )}
                </section>

                {/* ---------- Chat Area ---------- */}
                <section
                    className={`min-w-0 min-h-0 flex-1 flex-col bg-white ${mobileChatOpen ? "flex" : "hidden lg:flex"
                        }`}
                >
                    {selectedChat ? (
                        <>
                            {/* Chat Header */}
                            <header className="flex items-center justify-between border-b border-[#eeede3] px-3 py-3 sm:px-6 sm:py-4">
                                <div className="flex min-w-0 items-center gap-2 sm:gap-3">
                                    <button
                                        onClick={() => setMobileChatOpen(false)}
                                        className="p-1 text-[#92978b] hover:text-[#e87383] lg:hidden"
                                        title="Back"
                                    >
                                        <ArrowLeft size={21} />
                                    </button>
                                    <div className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#fce9eb] text-[#e87383] sm:h-11 sm:w-11">
                                        {selectedChat.avatar ? (
                                            <img
                                                src={selectedChat.avatar}
                                                alt={selectedChat.name}
                                                className="h-full w-full rounded-full object-cover"
                                            />
                                        ) : (
                                            <UserCircle size={24} />
                                        )}
                                    </div>
                                    <div className="min-w-0">
                                        <h2 className="truncate text-sm font-bold sm:text-base">
                                            {selectedChat.name}
                                        </h2>
                                        <p className="mt-0.5 flex items-center gap-1 text-[11px] text-[#92978b]">
                                            <Circle size={7} fill="currentColor" />
                                            Friend
                                        </p>
                                    </div>
                                </div>

                                <div className="flex shrink-0 items-center gap-2 sm:gap-5">
                                    <button title="Call" className="p-1 text-[#92978b] transition hover:text-[#e87383]">
                                        <Phone size={19} />
                                    </button>
                                    <button title="Video" className="hidden p-1 text-[#92978b] transition hover:text-[#e87383] sm:block">
                                        <Video size={20} />
                                    </button>
                                    <button title="More" className="p-1 text-[#92978b] transition hover:text-[#e87383]">
                                        <MoreVertical size={21} />
                                    </button>
                                </div>
                            </header>

                            {/* Messages */}
                            <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto bg-[#fffefa] px-3 py-4 sm:px-6 sm:py-6">
                                {loadingHistory ? (
                                    <div className="flex flex-1 items-center justify-center">
                                        <div className="text-center">
                                            <div className="mx-auto mb-3 h-8 w-8 animate-spin rounded-full border-4 border-[#fce9eb] border-t-[#e87383]" />
                                            <p className="text-xs text-[#92978b]">
                                                Loading previous messages...
                                            </p>
                                        </div>
                                    </div>
                                ) : selectedMessages.length === 0 ? (
                                    <div className="flex flex-1 flex-col items-center justify-center text-center">
                                        <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-[#fce9eb] text-[#e87383]">
                                            <MessageCircle size={30} />
                                        </div>
                                        <h2 className="text-lg font-bold">{selectedChat.name}</h2>
                                        <p className="mt-2 max-w-xs text-sm leading-6 text-[#92978b]">
                                            Your friendship is connected! Send your first message.
                                        </p>
                                    </div>
                                ) : (
                                    selectedMessages.map((item) => {
                                        const isOwnMessage = item.senderId === user?._id;

                                        return (
                                            <div
                                                key={item._id}
                                                className={`flex w-full ${isOwnMessage ? "justify-end" : "justify-start"
                                                    }`}
                                            >
                                                <div
                                                    className={`max-w-[85%] rounded-2xl px-4 py-3 shadow-sm sm:max-w-[65%] ${isOwnMessage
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
                                                        {item._optimistic ? "Sending..." : formatMessageTime(item.createdAt)}
                                                    </p>
                                                </div>
                                            </div>
                                        );
                                    })
                                )}
                                <div ref={messagesEndRef} />
                            </div>

                            {/* Error */}
                            {messageError && (
                                <p className="border-t border-red-100 bg-red-50 px-5 py-2 text-xs text-red-500">
                                    {messageError}
                                </p>
                            )}

                            {/* Composer */}
                            <div className="border-t border-[#eeede3] bg-white p-2 pb-2 sm:p-5">
                                <form
                                    onSubmit={handleSendMessage}
                                    className="flex items-center gap-2 rounded-2xl border border-[#eeede3] bg-[#fffefa] p-2 sm:gap-3"
                                >
                                    <button
                                        type="button"
                                        className="hidden text-[#9ca493] transition hover:text-[#e87383] sm:block"
                                    >
                                        <Paperclip size={20} />
                                    </button>

                                    <input
                                        type="text"
                                        placeholder="Type your message..."
                                        value={message}
                                        onChange={(e) => {
                                            setMessage(e.target.value);
                                            setMessageError("");
                                        }}
                                        className="min-w-0 flex-1 bg-transparent px-2 py-2 text-sm outline-none placeholder:text-[#b5b5a9]"
                                    />

                                    <button
                                        type="button"
                                        className="hidden text-[#9ca493] transition hover:text-[#e87383] sm:block"
                                    >
                                        <Smile size={20} />
                                    </button>

                                    <button
                                        type="submit"
                                        disabled={!message.trim() || sendingMessage}
                                        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#e87383] text-white transition hover:bg-[#dc6476] disabled:cursor-not-allowed disabled:opacity-40"
                                    >
                                        {sendingMessage ? (
                                            <div className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
                                        ) : (
                                            <Send size={18} />
                                        )}
                                    </button>
                                </form>
                            </div>
                        </>
                    ) : (
                        <div className="flex flex-1 flex-col items-center justify-center p-6 text-center">
                            <div className="mb-5 flex h-20 w-20 items-center justify-center rounded-3xl bg-[#fce9eb] text-[#e87383]">
                                <MessageCircle size={36} />
                            </div>
                            <h2 className="text-xl font-bold">Your conversations start here</h2>
                            <p className="mt-2 max-w-xs text-sm leading-6 text-[#92978b]">
                                Select a friend from the sidebar to start chatting. Your messages will appear here.
                            </p>
                        </div>
                    )}
                </section>

                {/* ---------- MOBILE BOTTOM NAVIGATION ---------- */}
                <nav className="fixed bottom-0 left-0 right-0 z-30 flex items-center justify-around border-t border-[#eeede3] bg-[#fffdf7] px-4 py-2 lg:hidden">
                    <button
                        onClick={() => {
                            setMobileChatOpen(false);
                            setMobileMenuOpen(false);
                        }}
                        className={`flex flex-col items-center gap-1 px-4 py-1.5 rounded-xl transition ${!mobileChatOpen ? "text-[#e87383]" : "text-[#92978b]"
                            }`}
                    >
                        <MessageCircle size={20} />
                        <span className="text-[10px] font-semibold">Chats</span>
                    </button>

                    <button
                        onClick={() => {
                            setMobileMenuOpen(false);
                            navigate("/groups");
                        }}
                        className="flex flex-col items-center gap-1 px-4 py-1.5 rounded-xl text-[#92978b] transition hover:text-[#647b50]"
                    >
                        <UsersRound size={20} />
                        <span className="text-[10px] font-semibold">Groups</span>
                    </button>

                    <button
                        onClick={() => {
                            setMobileChatOpen(false);
                            setMobileMenuOpen(false);
                            setModel(true);
                            setFriendError("");
                            setFriendSuccess("");
                        }}
                        className="flex flex-col items-center gap-1 px-4 py-1.5 rounded-xl text-[#92978b] transition hover:text-[#e87383]"
                    >
                        <Plus size={20} />
                        <span className="text-[10px] font-semibold">Add</span>
                    </button>

                    <button
                        onClick={() => setMobileMenuOpen((prev) => !prev)}
                        className={`flex flex-col items-center gap-1 px-4 py-1.5 rounded-xl transition ${mobileMenuOpen ? "text-[#e87383]" : "text-[#92978b]"
                            }`}
                    >
                        <Menu size={20} />
                        <span className="text-[10px] font-semibold">Menu</span>
                    </button>
                </nav>

                {/* ---------- MOBILE MENU SHEET ---------- */}
                {mobileMenuOpen && (
                    <>
                        <div
                            className="fixed inset-0 z-30 bg-black/30 lg:hidden"
                            onClick={() => setMobileMenuOpen(false)}
                        />
                        <div className="fixed bottom-16 left-3 right-3 z-40 rounded-2xl border border-[#eeede3] bg-white p-2 shadow-2xl lg:hidden">
                            {/* Profile row */}
                            <div className="flex items-center gap-3 rounded-xl p-3">
                                <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#fce9eb] text-[#e87383]">
                                    {userImage ? (
                                        <img src={userImage} alt={userName} className="h-full w-full object-cover" />
                                    ) : (
                                        <UserCircle size={26} />
                                    )}
                                </div>
                                <div className="min-w-0 flex-1">
                                    <p className="truncate text-sm font-bold">{userName}</p>
                                    <p className="truncate text-xs text-[#92978b]">{userEmail}</p>
                                </div>
                            </div>

                            <div className="my-1 h-px bg-[#eeede3]" />

                            <button
                                onClick={() => {
                                    setMobileMenuOpen(false);
                                }}
                                className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium text-[#344333] transition hover:bg-[#f5f5ee]"
                            >
                                <UserCircle size={20} className="text-[#9ca493]" />
                                Profile
                            </button>

                            <button
                                onClick={() => {
                                    setMobileMenuOpen(false);
                                }}
                                className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium text-[#344333] transition hover:bg-[#f5f5ee]"
                            >
                                <Settings size={20} className="text-[#9ca493]" />
                                Settings
                            </button>

                            <div className="my-1 h-px bg-[#eeede3]" />

                            <button
                                onClick={() => {
                                    setMobileMenuOpen(false);
                                    handleLogout();
                                }}
                                disabled={loggingOut}
                                className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-sm font-semibold text-[#e87383] transition hover:bg-[#fce9eb] disabled:opacity-50"
                            >
                                {loggingOut ? (
                                    <div className="h-5 w-5 animate-spin rounded-full border-2 border-[#e87383]/40 border-t-[#e87383]" />
                                ) : (
                                    <LogOut size={20} />
                                )}
                                {loggingOut ? "Logging out..." : "Logout"}
                            </button>
                        </div>
                    </>
                )}
            </div>
        </div>
    );
}