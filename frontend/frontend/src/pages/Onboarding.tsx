
import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
    MessageCircle,
    ArrowRight,
    ShieldCheck,
    Users,
    LockKeyhole,
    Zap,
    MessagesSquare,
    LogIn,
    Loader2,
} from "lucide-react";

import { getUser } from "../api/auth.api";

interface CurrentUser {
    name: string;
    email: string;
    ProfileImage?: string;
    Bio?: string;
}

export default function Onboarding() {
    const [currentUser, setCurrentUser] = useState<CurrentUser | null>(null);
    const [loading, setLoading] = useState(true);
    const navigate = useNavigate();

    useEffect(() => {
        const fetchCurrentUser = async () => {
            try {
                const response = await getUser();
                setCurrentUser(response.user);
            } catch (error) {
                setCurrentUser(null);
            } finally {
                setLoading(false);
            }
        };

        fetchCurrentUser();
    }, []);

    const getInitials = (name: string) => {
        return name
            .split(" ")
            .map((part) => part[0])
            .join("")
            .slice(0, 2)
            .toUpperCase();
    };

    return (
        <main className="min-h-screen overflow-hidden bg-[#faf8ef]">

            {/* Navbar */}
            <header className="mx-auto flex w-full max-w-7xl items-center justify-between px-6 py-6 sm:px-10 lg:px-12">

                <Link to="/" className="flex items-center gap-3">
                    <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#e87383] text-white">
                        <MessageCircle size={23} />
                    </div>

                    <span className="text-2xl font-extrabold tracking-tight text-[#344333]">
                        Chat<span className="text-[#e87383]">Sphere</span>
                    </span>
                </Link>

                <div className="flex items-center gap-3">

                    {loading ? (
                        <Loader2 className="animate-spin text-[#e87383]" size={22} />
                    ) : currentUser ? (
                        <>
                            <div className="hidden items-center gap-3 sm:flex">
                                {currentUser.ProfileImage ? (
                                    <img
                                        src={currentUser.ProfileImage}
                                        alt={currentUser.name}
                                        className="h-10 w-10 rounded-full object-cover"
                                    />
                                ) : (
                                    <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#e9efdf] font-bold text-[#647b50]">
                                        {getInitials(currentUser.name)}
                                    </div>
                                )}

                                <div className="hidden sm:block">
                                    <p className="text-sm font-bold text-[#344333]">
                                        {currentUser.name}
                                    </p>
                                    <p className="text-xs text-[#92978b]">
                                        {currentUser.email}
                                    </p>
                                </div>
                            </div>

                            <button
                                onClick={() => navigate("/chats")}
                                className="flex items-center gap-2 rounded-xl bg-[#344333] px-5 py-3 text-sm font-bold text-white transition hover:bg-[#50644d]"
                            >
                                Open Chats
                                <ArrowRight size={16} />
                            </button>
                        </>
                    ) : (
                        <>
                            <Link
                                to="/login"
                                className="text-sm font-bold text-[#344333] transition hover:text-[#e87383]"
                            >
                                Sign In
                            </Link>

                            <Link
                                to="/signup"
                                className="rounded-xl bg-[#344333] px-5 py-3 text-sm font-bold text-white transition hover:bg-[#50644d]"
                            >
                                Sign Up
                            </Link>
                        </>
                    )}

                </div>
            </header>

            {/* Hero */}
            <section className="mx-auto grid min-h-[75vh] w-full max-w-7xl items-center gap-14 px-6 py-14 sm:px-10 lg:grid-cols-2 lg:px-12">

                <div className="max-w-xl">

                    {currentUser && (
                        <p className="mb-5 text-sm font-semibold text-[#647b50]">
                            Welcome back, {currentUser.name}
                        </p>
                    )}

                    <div className="mb-7 inline-flex items-center gap-2 rounded-full bg-[#e87383]/10 px-4 py-2.5 text-xs font-bold tracking-wide text-[#dc6476]">
                        <MessagesSquare size={15} />
                        A BETTER WAY TO CONNECT
                    </div>

                    <h1 className="text-5xl font-extrabold leading-[1.15] tracking-tight text-[#344333] sm:text-6xl lg:text-7xl">
                        Your conversations.

                        <span className="mt-2 block text-[#e87383]">
                            Your connections.
                        </span>

                        Your space.
                    </h1>

                    <p className="mt-7 max-w-lg text-base leading-8 text-[#858c7d] sm:text-lg">
                        Connect with people, enjoy private conversations
                        and stay connected through real-time messaging.
                        Everything you need for meaningful communication
                        in one place.
                    </p>

                    <div className="mt-10 flex flex-col gap-4 sm:flex-row">

                        {currentUser ? (
                            <button
                                onClick={() => navigate("/chats")}
                                className="group flex items-center justify-center gap-3 rounded-xl bg-[#e87383] px-8 py-4 text-sm font-bold text-white transition hover:bg-[#dc6476]"
                            >
                                Go to ChatSphere
                                <ArrowRight
                                    size={18}
                                    className="transition-transform group-hover:translate-x-1"
                                />
                            </button>
                        ) : (
                            <>
                                <Link
                                    to="/signup"
                                    className="group flex items-center justify-center gap-3 rounded-xl bg-[#e87383] px-8 py-4 text-sm font-bold text-white transition hover:bg-[#dc6476]"
                                >
                                    Create Your Account
                                    <ArrowRight
                                        size={18}
                                        className="transition-transform group-hover:translate-x-1"
                                    />
                                </Link>

                                <Link
                                    to="/login"
                                    className="flex items-center justify-center gap-2 rounded-xl bg-white px-8 py-4 text-sm font-bold text-[#344333] shadow-sm transition hover:bg-[#f2eee5]"
                                >
                                    <LogIn size={17} />
                                    Sign In
                                </Link>
                            </>
                        )}

                    </div>

                    <div className="mt-9 flex items-center gap-2 text-sm text-[#92978b]">
                        <ShieldCheck size={17} className="text-[#91a66f]" />
                        Private and secure conversations.
                    </div>

                </div>

                {/* ChatSphere Illustration */}
                <div className="relative mx-auto flex w-full max-w-130 items-center justify-center">

                    <div className="absolute h-80 w-[320px] rounded-full bg-[#fce7e7] sm:h-105 sm:w-105" />

                    <div className="relative z-10 flex h-70 w-70 items-center justify-center sm:h-92.5 sm:w-92.5">

                        <div className="flex h-48 w-60 items-center justify-center rounded-[55px] rounded-br-[15px] bg-[#e87383] shadow-[0_25px_60px_rgba(232,115,131,0.28)] sm:h-60 sm:w-72">
                            <MessageCircle
                                size={90}
                                strokeWidth={1.5}
                                className="text-white"
                            />
                        </div>

                        <div className="absolute -left-5 top-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-white text-[#647b50] shadow-xl sm:-left-8 sm:h-20 sm:w-20">
                            <LockKeyhole size={30} />
                        </div>

                        <div className="absolute -right-4 top-10 flex h-16 w-16 items-center justify-center rounded-2xl bg-white text-[#e87383] shadow-xl sm:-right-8 sm:h-20 sm:w-20">
                            <MessagesSquare size={30} />
                        </div>

                        <div className="absolute -bottom-3 left-3 flex h-16 w-16 items-center justify-center rounded-2xl bg-white text-[#e87383] shadow-xl sm:-bottom-5 sm:-left-5 sm:h-20 sm:w-20">
                            <Users size={30} />
                        </div>

                        <div className="absolute -bottom-3 right-3 flex h-16 w-16 items-center justify-center rounded-2xl bg-white text-[#647b50] shadow-xl sm:-bottom-5 sm:-right-5 sm:h-20 sm:w-20">
                            <Zap size={30} />
                        </div>

                    </div>
                </div>

            </section>

            {/* Features */}
            <section className="mx-auto grid w-full max-w-7xl gap-10 px-6 pb-16 sm:px-10 md:grid-cols-3 lg:px-12">

                <div className="flex items-start gap-4">
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#e9efdf] text-[#647b50]">
                        <LockKeyhole size={23} />
                    </div>

                    <div>
                        <h3 className="font-bold text-[#344333]">
                            Private Messaging
                        </h3>
                        <p className="mt-2 text-sm leading-6 text-[#92978b]">
                            Private conversations with secure messaging.
                        </p>
                    </div>
                </div>

                <div className="flex items-start gap-4">
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#fce7e7] text-[#e87383]">
                        <Users size={23} />
                    </div>

                    <div>
                        <h3 className="font-bold text-[#344333]">
                            Group Conversations
                        </h3>
                        <p className="mt-2 text-sm leading-6 text-[#92978b]">
                            Bring people together in group conversations.
                        </p>
                    </div>
                </div>

                <div className="flex items-start gap-4">
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#e9efdf] text-[#647b50]">
                        <Zap size={23} />
                    </div>

                    <div>
                        <h3 className="font-bold text-[#344333]">
                            Real-time Communication
                        </h3>
                        <p className="mt-2 text-sm leading-6 text-[#92978b]">
                            Stay connected through instant messaging.
                        </p>
                    </div>
                </div>

            </section>

        </main>
    );
}
