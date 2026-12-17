import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
    Eye,
    EyeOff,
    Mail,
    Lock,
    MessageCircle,
    ArrowRight,
    ShieldCheck,
} from "lucide-react";

import { login } from "../../api/auth.api";

export default function Login() {
    const navigate = useNavigate();

    const [showPassword, setShowPassword] = useState(false);

    const [formData, setFormData] = useState({
        email: "",
        password: "",
    });

    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        setFormData({
            ...formData,
            [e.target.name]: e.target.value,
        });

        setError("");
    };

    const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();

        setError("");
        setLoading(true);

        try {
            await login(formData);
            navigate("/chats", { replace: true });

        } catch (err: any) {
            const message =
                err.response?.data?.message ||
                err.response?.data?.error ||
                err.message ||
                "Login failed. Please try again.";

            setError(message);

        } finally {
            setLoading(false);
        }
    };

    const inputStyle =
        "w-full rounded-xl border border-[#e9e8dc] bg-white py-3 pl-11 pr-12 text-sm text-[#344333] outline-none transition focus:border-[#e87383] focus:ring-2 focus:ring-[#e87383]/10 placeholder:text-[#b5b5a9]";

    return (
        <div className="flex min-h-screen items-center justify-center bg-[#faf8ef] px-4 py-8">

            <div className="w-full max-w-110">

                <div className="mb-8 flex justify-center">
                    <div className="flex items-center gap-2">

                        <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#e87383] text-white shadow-md shadow-pink-200">
                            <MessageCircle size={24} />
                        </div>

                        <span className="text-2xl font-bold tracking-tight text-[#344333]">
                            Chat<span className="text-[#e87383]">Sphere</span>
                        </span>

                    </div>
                </div>


                <div className="rounded-3xl border border-[#eeede3] bg-white p-6 shadow-[0_8px_40px_rgba(52,67,51,0.05)] sm:p-9">


                    <div className="mb-8 text-center">

                        <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-[#e9efdf] text-[#647b50]">
                            <ShieldCheck size={30} />
                        </div>

                        <h1 className="text-3xl font-bold text-[#344333]">
                            Welcome back!
                        </h1>

                        <p className="mt-2 text-sm text-[#92978b]">
                            Sign in to continue your conversations.
                        </p>

                    </div>


                    {error && (
                        <div className="mb-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600">
                            {error}
                        </div>
                    )}


                    <form onSubmit={handleSubmit} className="space-y-5">


                        <div>

                            <label className="mb-2 block text-sm font-semibold text-[#344333]">
                                Email Address
                            </label>

                            <div className="relative">

                                <Mail
                                    size={18}
                                    className="absolute left-4 top-1/2 -translate-y-1/2 text-[#9ca493]"
                                />

                                <input
                                    type="email"
                                    name="email"
                                    placeholder="you@example.com"
                                    value={formData.email}
                                    onChange={handleChange}
                                    className={inputStyle}
                                    required
                                />

                            </div>

                        </div>

                        {/* Password */}
                        <div>

                            <label className="mb-2 block text-sm font-semibold text-[#344333]">
                                Password
                            </label>

                            <div className="relative">

                                <Lock
                                    size={18}
                                    className="absolute left-4 top-1/2 -translate-y-1/2 text-[#9ca493]"
                                />

                                <input
                                    type={showPassword ? "text" : "password"}
                                    name="password"
                                    placeholder="Enter your password"
                                    value={formData.password}
                                    onChange={handleChange}
                                    className={inputStyle}
                                    required
                                />

                                <button
                                    type="button"
                                    onClick={() => setShowPassword(!showPassword)}
                                    className="absolute right-4 top-1/2 -translate-y-1/2 text-[#92978b] transition hover:text-[#e87383]"
                                >
                                    {showPassword ? (
                                        <EyeOff size={18} />
                                    ) : (
                                        <Eye size={18} />
                                    )}
                                </button>

                            </div>

                        </div>

                        {/* Forgot Password */}
                        <div className="flex justify-end">

                            <Link
                                to="/forgot-password"
                                className="text-xs font-semibold text-[#e87383] hover:underline"
                            >
                                Forgot password?
                            </Link>

                        </div>

                        <button
                            type="submit"
                            disabled={loading}
                            className="group flex w-full items-center justify-center gap-2 rounded-xl bg-[#e87383] py-3.5 text-sm font-bold text-white shadow-lg shadow-pink-100 transition hover:-translate-y-0.5 hover:bg-[#dc6476] active:translate-y-0 disabled:cursor-not-allowed disabled:opacity-60"
                        >
                            {loading ? "Signing In..." : "Sign In"}

                            {!loading && (
                                <ArrowRight
                                    size={18}
                                    className="transition group-hover:translate-x-1"
                                />
                            )}

                        </button>

                    </form>


                    <div className="mt-7 border-t border-[#f0efe8] pt-6 text-center">

                        <p className="text-sm text-[#92978b]">
                            Don't have an account?{" "}

                            <Link
                                to="/signup"
                                className="font-bold text-[#e87383] hover:underline"
                            >
                                Create account
                            </Link>

                        </p>

                    </div>

                </div>


                <p className="mt-6 text-center text-xs text-[#a5a799]">
                    © 2026 ChatSphere. Stay close, chat in real time.
                </p>

            </div>

        </div>
    );
}
