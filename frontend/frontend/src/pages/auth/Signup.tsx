import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";

import {
    Eye,
    EyeOff,
    MessageCircle,
    User,
    Mail,
    Lock,
    Globe,
    Image,
    ArrowRight,
} from "lucide-react";

import { signup } from "../../api/auth.api";

export default function Signup() {
    const navigate = useNavigate();

    const [showPassword, setShowPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);

    const [formData, setFormData] = useState({
        name: "",
        email: "",
        password: "",
        confirmPassword: "",
        country: "",
        bio: "",
    });

    const [profileImage, setProfileImage] = useState<File | null>(null);

    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

    const handleChange = (
        e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
    ) => {
        setFormData({
            ...formData,
            [e.target.name]: e.target.value,
        });

        setError("");
    };

    const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();

        setError("");


        if (formData.password !== formData.confirmPassword) {
            setError("Passwords do not match!");
            return;
        }

        if (!profileImage) {
            setError("Please select a profile image.");
            return;
        }

        setLoading(true);

        try {

            const signupData = new FormData();

            signupData.append("name", formData.name);
            signupData.append("email", formData.email);
            signupData.append("password", formData.password);
            signupData.append("country", formData.country);
            signupData.append("bio", formData.bio);
            signupData.append("image", profileImage);


            await signup(signupData);


            navigate("/login", {
                replace: true,
                state: {
                    message: "Account created successfully! Please login.",
                },
            });

        } catch (err: any) {
            const message =
                err.response?.data?.message ||
                err.response?.data?.error ||
                err.message ||
                "Signup failed. Please try again.";

            setError(message);

        } finally {
            setLoading(false);
        }
    };

    const inputStyle =
        "w-full rounded-xl border border-[#e9e8dc] bg-white px-4 py-3 pl-11 text-sm text-[#344333] outline-none transition focus:border-[#e87383] focus:ring-2 focus:ring-[#e87383]/10 placeholder:text-[#b5b5a9]";

    return (
        <div className="flex min-h-screen items-center justify-center bg-[#faf8ef] px-4 py-8">

            <div className="w-full max-w-120">

                {/* Logo */}
                <div className="mb-7 flex justify-center">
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


                    <div className="mb-7">

                        <p className="mb-2 text-xs font-semibold uppercase tracking-[2px] text-[#e87383]">
                            Join our community
                        </p>

                        <h1 className="text-3xl font-bold text-[#344333]">
                            Create your account
                        </h1>

                        <p className="mt-2 text-sm text-[#92978b]">
                            Connect with friends and start meaningful conversations.
                        </p>

                    </div>


                    {error && (
                        <div className="mb-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600">
                            {error}
                        </div>
                    )}

                    <form onSubmit={handleSubmit} className="space-y-4">


                        <div>

                            <label className="mb-2 block text-sm font-semibold text-[#344333]">
                                Full Name
                            </label>

                            <div className="relative">

                                <User className="absolute left-4 top-1/2 -translate-y-1/2 text-[#9ca493]" size={18} />

                                <input
                                    type="text"
                                    name="name"
                                    placeholder="Enter your full name"
                                    value={formData.name}
                                    onChange={handleChange}
                                    className={inputStyle}
                                    required
                                />

                            </div>

                        </div>


                        <div>

                            <label className="mb-2 block text-sm font-semibold text-[#344333]">
                                Email Address
                            </label>

                            <div className="relative">

                                <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-[#9ca493]" size={18} />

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


                        <div>

                            <label className="mb-2 block text-sm font-semibold text-[#344333]">
                                Country
                            </label>

                            <div className="relative">

                                <Globe className="absolute left-4 top-1/2 -translate-y-1/2 text-[#9ca493]" size={18} />

                                <input
                                    type="text"
                                    name="country"
                                    placeholder="Enter your country"
                                    value={formData.country}
                                    onChange={handleChange}
                                    className={inputStyle}
                                    required
                                />

                            </div>

                        </div>


                        <div>

                            <label className="mb-2 block text-sm font-semibold text-[#344333]">
                                About You
                            </label>

                            <textarea
                                name="bio"
                                placeholder="Write something about yourself..."
                                value={formData.bio}
                                onChange={handleChange}
                                rows={3}
                                maxLength={250}
                                className="w-full resize-none rounded-xl border border-[#e9e8dc] bg-white px-4 py-3 text-sm text-[#344333] outline-none transition focus:border-[#e87383] focus:ring-2 focus:ring-[#e87383]/10 placeholder:text-[#b5b5a9]"
                                required
                            />

                        </div>


                        <div>

                            <label className="mb-2 block text-sm font-semibold text-[#344333]">
                                Profile Image
                            </label>

                            <div className="relative">

                                <Image className="absolute left-4 top-1/2 -translate-y-1/2 text-[#9ca493]" size={18} />

                                <input
                                    type="file"
                                    accept="image/*"
                                    onChange={(e) => {
                                        setProfileImage(e.target.files?.[0] || null);
                                        setError("");
                                    }}
                                    className="w-full rounded-xl border border-[#e9e8dc] bg-white py-3 pl-11 pr-3 text-sm text-[#92978b] outline-none file:mr-3 file:rounded-lg file:border-0 file:bg-[#fce7e7] file:px-3 file:py-1 file:text-xs file:font-semibold file:text-[#e87383] focus:border-[#e87383]"
                                    required
                                />

                            </div>

                            {profileImage && (
                                <p className="mt-2 text-xs text-[#647b50]">
                                    Selected: {profileImage.name}
                                </p>
                            )}

                        </div>

                        <div>

                            <label className="mb-2 block text-sm font-semibold text-[#344333]">
                                Password
                            </label>

                            <div className="relative">

                                <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-[#9ca493]" size={18} />

                                <input
                                    type={showPassword ? "text" : "password"}
                                    name="password"
                                    placeholder="Create a password"
                                    value={formData.password}
                                    onChange={handleChange}
                                    className={inputStyle + " pr-12"}
                                    minLength={8}
                                    required
                                />

                                <button
                                    type="button"
                                    onClick={() => setShowPassword(!showPassword)}
                                    className="absolute right-4 top-1/2 -translate-y-1/2 text-[#92978b] hover:text-[#e87383]"
                                >
                                    {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                                </button>

                            </div>

                        </div>


                        <div>

                            <label className="mb-2 block text-sm font-semibold text-[#344333]">
                                Confirm Password
                            </label>

                            <div className="relative">

                                <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-[#9ca493]" size={18} />

                                <input
                                    type={showConfirmPassword ? "text" : "password"}
                                    name="confirmPassword"
                                    placeholder="Confirm your password"
                                    value={formData.confirmPassword}
                                    onChange={handleChange}
                                    className={inputStyle + " pr-12"}
                                    required
                                />

                                <button
                                    type="button"
                                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                                    className="absolute right-4 top-1/2 -translate-y-1/2 text-[#92978b] hover:text-[#e87383]"
                                >
                                    {showConfirmPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                                </button>

                            </div>

                        </div>


                        <button
                            type="submit"
                            disabled={loading}
                            className="group mt-3 flex w-full items-center justify-center gap-2 rounded-xl bg-[#e87383] py-3.5 text-sm font-bold text-white shadow-lg shadow-pink-100 transition hover:-translate-y-0.5 hover:bg-[#dc6476] active:translate-y-0 disabled:cursor-not-allowed disabled:opacity-60"
                        >
                            {loading ? "Creating Account..." : "Create Account"}

                            {!loading && (
                                <ArrowRight
                                    size={18}
                                    className="transition group-hover:translate-x-1"
                                />
                            )}

                        </button>

                    </form>


                    <div className="mt-6 border-t border-[#f0efe8] pt-5 text-center">

                        <p className="text-sm text-[#92978b]">
                            Already have an account?{" "}

                            <Link
                                to="/login"
                                className="font-bold text-[#e87383] hover:underline"
                            >
                                Sign in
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
