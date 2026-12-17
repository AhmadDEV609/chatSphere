import { useEffect, useMemo, useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";

import {
    MessageCircle, Users, Settings, Search, Plus, LogOut, Compass,
    UsersRound, Image as ImageIcon, X, LoaderCircle, ArrowRight,
    Sparkles, CheckCircle2, AlertCircle,
} from "lucide-react";

import {
    getMyGroups, searchGroups, joinGroup, createGroup, type Group,
} from "../../api/group.api";
import { logout } from "../../api/auth.api";

type Tab = "discover" | "my-groups";

function GroupsPage() {
    const navigate = useNavigate();

    const [activeTab, setActiveTab] = useState<Tab>("discover");
    const [myGroups, setMyGroups] = useState<Group[]>([]);
    const [discoverGroups, setDiscoverGroups] = useState<Group[]>([]);
    const [search, setSearch] = useState("");
    const [loadingMyGroups, setLoadingMyGroups] = useState(true);
    const [loadingDiscover, setLoadingDiscover] = useState(true);
    const [joiningId, setJoiningId] = useState<string | null>(null);
    const [showCreateModal, setShowCreateModal] = useState(false);
    const [creating, setCreating] = useState(false);
    const [groupName, setGroupName] = useState("");
    const [groupImage, setGroupImage] = useState<File | null>(null);
    const [imagePreview, setImagePreview] = useState("");
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    const fetchMyGroups = async () => {
        try {
            setLoadingMyGroups(true);
            const response = await getMyGroups();
            setMyGroups(response.data || []);
        } catch (error: any) {
            console.error("My Groups Error:", error);
            setError(error.response?.data?.message || "Unable to load your groups.");
        } finally {
            setLoadingMyGroups(false);
        }
    };

    const fetchDiscoverGroups = async (searchValue = "") => {
        try {
            setLoadingDiscover(true);
            const response = await searchGroups(searchValue, 1, 30);
            setDiscoverGroups(response.data || []);
        } catch (error: any) {
            console.error("Discover Groups Error:", error);
            setError(error.response?.data?.message || "Unable to load discover groups.");
        } finally {
            setLoadingDiscover(false);
        }
    };

    useEffect(() => {
        fetchMyGroups();
        fetchDiscoverGroups();
    }, []);

    useEffect(() => {
        const timer = setTimeout(() => {
            fetchDiscoverGroups(search.trim());
        }, 400);
        return () => clearTimeout(timer);
    }, [search]);

    const filteredDiscoverGroups = useMemo(() => {
        const joinedIds = new Set(myGroups.map((group) => group._id));
        return discoverGroups.filter((group) => !joinedIds.has(group._id));
    }, [discoverGroups, myGroups]);

    const handleJoinGroup = async (groupId: string) => {
        try {
            setJoiningId(groupId);
            setError("");
            setSuccess("");
            await joinGroup(groupId);
            await Promise.all([fetchMyGroups(), fetchDiscoverGroups(search.trim())]);
            setSuccess("You have successfully joined the group.");
        } catch (error: any) {
            console.error("Join Group Error:", error);
            setError(error.response?.data?.message || "Unable to join this group.");
        } finally {
            setJoiningId(null);
        }
    };

    const handleImageChange = (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (!file) return;
        if (!file.type.startsWith("image/")) {
            setError("Please select a valid image.");
            return;
        }
        setGroupImage(file);
        setImagePreview(URL.createObjectURL(file));
    };

    const handleCreateGroup = async (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        if (!groupName.trim()) {
            setError("Please enter a group name.");
            return;
        }
        if (!groupImage) {
            setError("Please select a group image.");
            return;
        }
        try {
            setCreating(true);
            setError("");
            setSuccess("");
            await createGroup(groupName.trim(), groupImage);
            setGroupName("");
            setGroupImage(null);
            setImagePreview("");
            setShowCreateModal(false);
            await Promise.all([fetchMyGroups(), fetchDiscoverGroups(search.trim())]);
            setActiveTab("my-groups");
            setSuccess("Your group has been created successfully.");
        } catch (error: any) {
            console.error("Create Group Error:", error);
            setError(error.response?.data?.message || "Unable to create group.");
        } finally {
            setCreating(false);
        }
    };

    const handleLogout = async () => {
        try {
            await logout();
            navigate("/login");
        } catch (error) {
            console.error("Logout Error:", error);
        }
    };

    const closeCreateModal = () => {
        setShowCreateModal(false);
        setGroupName("");
        setGroupImage(null);
        setImagePreview("");
    };

    const renderLoading = () => (
        <div className="flex flex-col items-center justify-center py-20 text-[#92978b]">
            <LoaderCircle className="mb-3 h-8 w-8 animate-spin text-[#e87383]" />
            <p className="text-sm font-medium">Loading groups...</p>
        </div>
    );

    const renderEmptyState = (isMyGroups: boolean) => (
        <div className="flex flex-col items-center justify-center px-5 py-20 text-center">
            <div className="mb-5 flex h-20 w-20 items-center justify-center rounded-3xl bg-[#fce9eb]">
                {isMyGroups ? (
                    <UsersRound className="h-9 w-9 text-[#e87383]" />
                ) : (
                    <Compass className="h-9 w-9 text-[#e87383]" />
                )}
            </div>
            <h3 className="text-lg font-bold text-[#344333]">
                {isMyGroups ? "You haven't joined any groups" : "No groups found"}
            </h3>
            <p className="mt-2 max-w-sm text-sm text-[#92978b]">
                {isMyGroups
                    ? "Discover communities and join groups to start connecting with people."
                    : "Try searching with another group name."}
            </p>
            {isMyGroups && (
                <button
                    onClick={() => setActiveTab("discover")}
                    className="mt-5 rounded-xl bg-[#e87383] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#dc6476]"
                >
                    Explore Groups
                </button>
            )}
        </div>
    );

    const renderGroupCard = (group: Group, isMyGroup: boolean) => {
        const memberCount = group.memberCount ?? group.participants?.length ?? 0;
        return (
            <div
                key={group._id}
                className="rounded-2xl border border-[#eeede3] bg-white p-4 transition-all duration-200 hover:-translate-y-1 hover:shadow-md"
            >
                <div className="flex items-start gap-4">
                    <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-[#fce9eb]">
                        {group.grpImage_url ? (
                            <img
                                src={group.grpImage_url}
                                alt={group.grpName}
                                className="h-full w-full object-cover"
                            />
                        ) : (
                            <UsersRound className="h-7 w-7 text-[#e87383]" />
                        )}
                    </div>
                    <div className="min-w-0 flex-1">
                        <h3 className="truncate font-bold text-[#344333]">{group.grpName}</h3>
                        <p className="mt-1 text-xs text-[#92978b]">
                            Created by {group.grpAdminName || "Group Admin"}
                        </p>
                        <div className="mt-3 flex items-center gap-1.5 text-xs text-[#92978b]">
                            <Users className="h-3.5 w-3.5" />
                            <span>
                                {memberCount} {memberCount === 1 ? "member" : "members"}
                            </span>
                        </div>
                    </div>
                </div>
                <div className="mt-4 border-t border-[#eeede3] pt-4">
                    {isMyGroup ? (
                        <button
                            onClick={() => navigate(`/groups/${group._id}`)}
                            className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#647b50] py-2.5 text-sm font-semibold text-white transition hover:bg-[#526a40]"
                        >
                            Open Group
                            <ArrowRight className="h-4 w-4" />
                        </button>
                    ) : (
                        <button
                            onClick={() => handleJoinGroup(group._id)}
                            disabled={joiningId === group._id}
                            className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#fce9eb] py-2.5 text-sm font-semibold text-[#dc6476] transition hover:bg-[#e87383] hover:text-white disabled:opacity-60"
                        >
                            {joiningId === group._id ? (
                                <>
                                    <LoaderCircle className="h-4 w-4 animate-spin" />
                                    Joining...
                                </>
                            ) : (
                                <>
                                    <Plus className="h-4 w-4" />
                                    Join Group
                                </>
                            )}
                        </button>
                    )}
                </div>
            </div>
        );
    };

    return (
        <div className="flex min-h-dvh bg-[#faf8ef] text-[#344333]">
            {/* LEFT NAV RAIL */}
            <aside className="hidden w-16 shrink-0 flex-col items-center border-r border-[#eeede3] bg-[#fffdf7] py-6 md:flex xl:w-20">
                <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#e87383] text-xl font-bold text-white shadow-md">
                    C
                </div>
                <div className="mt-12 flex flex-col items-center gap-4">
                    <button
                        onClick={() => navigate("/chats")}
                        title="Chats"
                        className="flex h-11 w-11 items-center justify-center rounded-xl text-[#92978b] transition hover:bg-[#fce9eb] hover:text-[#e87383]"
                    >
                        <MessageCircle className="h-5 w-5" />
                    </button>
                    <button
                        title="Groups"
                        className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#fce9eb] text-[#e87383]"
                    >
                        <UsersRound className="h-5 w-5" />
                    </button>
                </div>
                <div className="mt-auto flex flex-col items-center gap-4">
                    <button
                        title="Settings"
                        className="flex h-11 w-11 items-center justify-center rounded-xl text-[#92978b] transition hover:bg-[#fce9eb] hover:text-[#e87383]"
                    >
                        <Settings className="h-5 w-5" />
                    </button>
                    <button
                        onClick={handleLogout}
                        title="Logout"
                        className="flex h-11 w-11 items-center justify-center rounded-xl text-[#92978b] transition hover:bg-[#fce9eb] hover:text-[#e87383]"
                    >
                        <LogOut className="h-5 w-5" />
                    </button>
                </div>
            </aside>

            {/* MAIN */}
            <main className="min-w-0 flex-1 p-4 pb-24 sm:p-6 lg:p-9 md:pb-6">
                <div className="mx-auto max-w-7xl">
                    {/* HEADER */}
                    <div className="mb-8 flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
                        <div>
                            <div className="mb-2 flex items-center gap-2 text-sm font-semibold text-[#e87383]">
                                <Sparkles className="h-4 w-4" />
                                ChatSphere Communities
                            </div>
                            <h1 className="text-2xl font-bold text-[#344333] sm:text-3xl">
                                Groups & Communities
                            </h1>
                            <p className="mt-2 text-sm text-[#92978b]">
                                Discover communities and connect with people.
                            </p>
                        </div>
                        <button
                            onClick={() => {
                                setError("");
                                setShowCreateModal(true);
                            }}
                            className="flex items-center justify-center gap-2 rounded-xl bg-[#e87383] px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[#dc6476]"
                        >
                            <Plus className="h-5 w-5" />
                            Create Group
                        </button>
                    </div>

                    {/* STATS */}
                    <div className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <div className="flex items-center gap-4 rounded-2xl border border-[#eeede3] bg-[#fffdf7] p-5">
                            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#fce9eb]">
                                <UsersRound className="h-6 w-6 text-[#e87383]" />
                            </div>
                            <div>
                                <p className="text-2xl font-bold text-[#344333]">{myGroups.length}</p>
                                <p className="text-xs text-[#92978b]">My Groups</p>
                            </div>
                        </div>
                        <div className="flex items-center gap-4 rounded-2xl border border-[#eeede3] bg-[#fffdf7] p-5">
                            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#edf1e8]">
                                <Compass className="h-6 w-6 text-[#647b50]" />
                            </div>
                            <div>
                                <p className="text-2xl font-bold text-[#344333]">{discoverGroups.length}</p>
                                <p className="text-xs text-[#92978b]">Discover Groups</p>
                            </div>
                        </div>
                    </div>

                    {/* TABS + SEARCH */}
                    <div className="mb-6 rounded-2xl border border-[#eeede3] bg-[#fffdf7] p-4 sm:p-5">
                        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                            <div className="flex w-full items-center gap-2 rounded-xl bg-[#f5f3ea] p-1 sm:w-fit">
                                <button
                                    onClick={() => setActiveTab("discover")}
                                    className={`flex flex-1 items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold transition sm:flex-none ${activeTab === "discover"
                                        ? "bg-white text-[#e87383] shadow-sm"
                                        : "text-[#92978b] hover:text-[#344333]"
                                        }`}
                                >
                                    <Compass className="h-4 w-4" />
                                    Discover
                                </button>
                                <button
                                    onClick={() => setActiveTab("my-groups")}
                                    className={`flex flex-1 items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold transition sm:flex-none ${activeTab === "my-groups"
                                        ? "bg-white text-[#e87383] shadow-sm"
                                        : "text-[#92978b] hover:text-[#344333]"
                                        }`}
                                >
                                    <UsersRound className="h-4 w-4" />
                                    My Groups
                                    <span className="rounded-full bg-[#fce9eb] px-2 py-0.5 text-xs text-[#dc6476]">
                                        {myGroups.length}
                                    </span>
                                </button>
                            </div>

                            {activeTab === "discover" && (
                                <div className="relative w-full lg:max-w-sm">
                                    <Search className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#92978b]" />
                                    <input
                                        type="text"
                                        value={search}
                                        onChange={(e) => setSearch(e.target.value)}
                                        placeholder="Search groups by name..."
                                        className="w-full rounded-xl border border-[#eeede3] bg-[#faf8ef] py-3 pl-11 pr-4 text-sm outline-none transition focus:border-[#e87383]"
                                    />
                                </div>
                            )}
                        </div>
                    </div>

                    {/* ALERTS */}
                    {error && (
                        <div className="mb-5 flex items-start gap-3 rounded-xl border border-red-100 bg-red-50 p-4 text-red-600">
                            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" />
                            <p className="flex-1 text-sm">{error}</p>
                            <button onClick={() => setError("")}>
                                <X className="h-4 w-4" />
                            </button>
                        </div>
                    )}
                    {success && (
                        <div className="mb-5 flex items-start gap-3 rounded-xl border border-green-100 bg-green-50 p-4 text-green-700">
                            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0" />
                            <p className="flex-1 text-sm">{success}</p>
                            <button onClick={() => setSuccess("")}>
                                <X className="h-4 w-4" />
                            </button>
                        </div>
                    )}

                    {/* GROUPS */}
                    <div>
                        <div className="mb-5 flex items-center justify-between">
                            <div>
                                <h2 className="text-lg font-bold text-[#344333]">
                                    {activeTab === "discover"
                                        ? "Explore Communities"
                                        : "Your Communities"}
                                </h2>
                                <p className="mt-1 text-xs text-[#92978b]">
                                    {activeTab === "discover"
                                        ? "Find a group that matches your interests."
                                        : "Groups you have already joined."}
                                </p>
                            </div>
                        </div>

                        {activeTab === "discover" ? (
                            loadingDiscover ? (
                                renderLoading()
                            ) : filteredDiscoverGroups.length === 0 ? (
                                renderEmptyState(false)
                            ) : (
                                <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
                                    {filteredDiscoverGroups.map((group) =>
                                        renderGroupCard(group, false)
                                    )}
                                </div>
                            )
                        ) : loadingMyGroups ? (
                            renderLoading()
                        ) : myGroups.length === 0 ? (
                            renderEmptyState(true)
                        ) : (
                            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
                                {myGroups.map((group) => renderGroupCard(group, true))}
                            </div>
                        )}
                    </div>
                </div>
            </main>

            {/* MOBILE BOTTOM NAV */}
            <div className="fixed bottom-0 left-0 right-0 z-30 flex items-center justify-around border-t border-[#eeede3] bg-[#fffdf7] px-6 py-3 md:hidden">
                <button
                    onClick={() => navigate("/chats")}
                    className="flex flex-col items-center gap-1 text-[#92978b]"
                >
                    <MessageCircle className="h-5 w-5" />
                    <span className="text-[10px]">Chats</span>
                </button>
                <button className="flex flex-col items-center gap-1 text-[#e87383]">
                    <UsersRound className="h-5 w-5" />
                    <span className="text-[10px]">Groups</span>
                </button>
                <button
                    onClick={handleLogout}
                    className="flex flex-col items-center gap-1 text-[#92978b]"
                >
                    <LogOut className="h-5 w-5" />
                    <span className="text-[10px]">Logout</span>
                </button>
            </div>

            {/* CREATE MODAL */}
            {showCreateModal && (
                <div
                    className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-sm"
                    onClick={closeCreateModal}
                >
                    <div
                        className="max-h-[90dvh] w-full max-w-md overflow-y-auto rounded-3xl bg-[#fffdf7] p-6 shadow-2xl sm:p-7"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="mb-6 flex items-center justify-between">
                            <div>
                                <h2 className="text-xl font-bold text-[#344333]">Create a Group</h2>
                                <p className="mt-1 text-xs text-[#92978b]">
                                    Start your own community.
                                </p>
                            </div>
                            <button
                                onClick={closeCreateModal}
                                className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#f5f3ea] text-[#92978b] transition hover:text-[#e87383]"
                            >
                                <X className="h-5 w-5" />
                            </button>
                        </div>

                        <form onSubmit={handleCreateGroup}>
                            <label className="mb-2 block text-sm font-semibold text-[#344333]">
                                Group Name
                            </label>
                            <input
                                type="text"
                                value={groupName}
                                onChange={(e) => setGroupName(e.target.value)}
                                placeholder="Enter group name"
                                maxLength={60}
                                className="mb-5 w-full rounded-xl border border-[#eeede3] bg-white px-4 py-3 text-sm outline-none transition focus:border-[#e87383]"
                            />

                            <label className="mb-2 block text-sm font-semibold text-[#344333]">
                                Group Image
                            </label>
                            <label className="block cursor-pointer">
                                <input
                                    type="file"
                                    accept="image/*"
                                    onChange={handleImageChange}
                                    className="hidden"
                                />
                                <div className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-[#eeede3] p-5 transition hover:border-[#e87383]">
                                    {imagePreview ? (
                                        <img
                                            src={imagePreview}
                                            alt="Group preview"
                                            className="mb-3 h-24 w-24 rounded-2xl object-cover"
                                        />
                                    ) : (
                                        <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#fce9eb]">
                                            <ImageIcon className="h-7 w-7 text-[#e87383]" />
                                        </div>
                                    )}
                                    <p className="text-sm font-semibold text-[#344333]">
                                        {groupImage ? groupImage.name : "Choose group image"}
                                    </p>
                                    <p className="mt-1 text-xs text-[#92978b]">
                                        Click to upload an image
                                    </p>
                                </div>
                            </label>

                            <button
                                type="submit"
                                disabled={creating}
                                className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-[#e87383] py-3 text-sm font-semibold text-white transition hover:bg-[#dc6476] disabled:opacity-60"
                            >
                                {creating ? (
                                    <>
                                        <LoaderCircle className="h-4 w-4 animate-spin" />
                                        Creating...
                                    </>
                                ) : (
                                    <>
                                        <Plus className="h-4 w-4" />
                                        Create Group
                                    </>
                                )}
                            </button>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}

export default GroupsPage;