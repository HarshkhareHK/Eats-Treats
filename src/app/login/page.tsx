"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Flame, LogOut, User, UserPlus } from "lucide-react";
import { useStore } from "@/context/StoreContext";
import { useTheme } from "@/context/ThemeContext";

export default function LoginPage() {
  const router = useRouter();
  const { authUser, loginUser, registerUser, logout } = useStore();
  const { theme } = useTheme();
  const isLight = theme === "light";

  const [mode, setMode] = useState<"signin" | "register">("signin");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError("");

    if (mode === "register" && password.trim().length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }

    setLoading(true);
    try {
      const res =
        mode === "register"
          ? await registerUser({ name, email, phone, password, address })
          : await loginUser(email, password);
      if (!res.ok) {
        setError(res.error ?? "Authentication failed.");
        return;
      }
      const nextParam =
        typeof window !== "undefined"
          ? new URLSearchParams(window.location.search).get("next")
          : null;
      const safeNext =
        nextParam && nextParam.startsWith("/") && !nextParam.startsWith("//")
          ? nextParam
          : "/";
      router.push(safeNext);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto flex min-h-[75vh] max-w-md items-center px-4 py-12">
      <div
        className={`w-full rounded-3xl border p-6 shadow-2xl sm:p-8 ${
          isLight
            ? "border-stone-200 bg-white text-stone-900"
            : "border-white/10 bg-[#16161A] text-white"
        }`}
      >
        <div className="mb-6 flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#FF5500] text-white">
            <Flame className="h-5 w-5" />
          </span>
          <div>
            <h1 className="font-display text-xl font-extrabold">
              Eats<span className="text-[#FF5500]">&amp;</span>Treats
            </h1>
            <p className="text-xs text-stone-400">
              Sign in or create your Delhi dining account
            </p>
          </div>
        </div>

        {authUser ? (
          <div className="space-y-4">
            <div
              className={`rounded-2xl border p-4 ${
                isLight
                  ? "border-stone-200 bg-stone-50"
                  : "border-white/10 bg-black/40"
              }`}
            >
              <p className="text-xs font-semibold uppercase tracking-wider text-[#FF5500]">
                Signed In
              </p>
              <p className="mt-1 font-display text-lg font-bold">
                {authUser.name}
              </p>
              <p className="text-xs text-stone-400">{authUser.email}</p>
            </div>

            <div className="flex gap-3">
              <Link
                href="/"
                className="flex-1 rounded-xl bg-[#FF5500] py-3 text-center text-sm font-bold text-white hover:bg-[#ff6a1f]"
              >
                Browse Menu
              </Link>
              <button
                type="button"
                onClick={logout}
                className={`inline-flex items-center justify-center gap-1.5 rounded-xl border px-4 py-3 text-sm font-semibold ${
                  isLight
                    ? "border-stone-300 text-stone-700 hover:bg-stone-100"
                    : "border-white/15 text-stone-200 hover:bg-white/10"
                }`}
              >
                <LogOut className="h-4 w-4" />
                Sign Out
              </button>
            </div>
          </div>
        ) : (
          <>
            {/* Mode Switcher */}
            <div
              className={`mb-6 grid grid-cols-2 gap-2 rounded-xl p-1 ${
                isLight ? "bg-stone-100" : "bg-black/40"
              }`}
            >
              <button
                type="button"
                onClick={() => {
                  setMode("signin");
                  setError("");
                }}
                className={`flex items-center justify-center gap-1.5 rounded-lg py-2.5 text-xs font-bold transition ${
                  mode === "signin"
                    ? "bg-[#FF5500] text-white"
                    : isLight
                    ? "text-stone-600 hover:text-stone-900"
                    : "text-stone-400 hover:text-white"
                }`}
              >
                <User className="h-3.5 w-3.5" />
                Sign In
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode("register");
                  setError("");
                }}
                className={`flex items-center justify-center gap-1.5 rounded-lg py-2.5 text-xs font-bold transition ${
                  mode === "register"
                    ? "bg-[#FF5500] text-white"
                    : isLight
                    ? "text-stone-600 hover:text-stone-900"
                    : "text-stone-400 hover:text-white"
                }`}
              >
                <UserPlus className="h-3.5 w-3.5" />
                Register
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              {mode === "register" && (
                <div>
                  <label className="mb-1.5 block text-xs font-semibold">
                    Full Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="John Doe"
                    className={`w-full rounded-xl border px-3.5 py-2.5 text-sm focus:border-[#FF5500] focus:outline-none ${
                      isLight
                        ? "border-stone-200 bg-stone-50 text-stone-900"
                        : "border-white/10 bg-black/40 text-white"
                    }`}
                  />
                </div>
              )}

              <div>
                <label className="mb-1.5 block text-xs font-semibold">
                  Email Address *
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className={`w-full rounded-xl border px-3.5 py-2.5 text-sm focus:border-[#FF5500] focus:outline-none ${
                    isLight
                      ? "border-stone-200 bg-stone-50 text-stone-900"
                      : "border-white/10 bg-black/40 text-white"
                  }`}
                />
              </div>

              {mode === "register" && (
                <div>
                  <label className="mb-1.5 block text-xs font-semibold">
                    Phone Number *
                  </label>
                  <input
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+91 98110 00000"
                    className={`w-full rounded-xl border px-3.5 py-2.5 text-sm focus:border-[#FF5500] focus:outline-none ${
                      isLight
                        ? "border-stone-200 bg-stone-50 text-stone-900"
                        : "border-white/10 bg-black/40 text-white"
                    }`}
                  />
                </div>
              )}

              <div>
                <label className="mb-1.5 block text-xs font-semibold">
                  Password *
                </label>
                <input
                  type="password"
                  required
                  minLength={mode === "register" ? 8 : undefined}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className={`w-full rounded-xl border px-3.5 py-2.5 text-sm focus:border-[#FF5500] focus:outline-none ${
                    isLight
                      ? "border-stone-200 bg-stone-50 text-stone-900"
                      : "border-white/10 bg-black/40 text-white"
                  }`}
                />
              </div>

              {mode === "register" && (
                <div>
                  <label className="mb-1.5 block text-xs font-semibold">
                    Delivery Address (optional)
                  </label>
                  <textarea
                    rows={2}
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder="House/Flat No, Block, Sector / Colony, New Delhi"
                    className={`w-full rounded-xl border px-3.5 py-2.5 text-sm focus:border-[#FF5500] focus:outline-none ${
                      isLight
                        ? "border-stone-200 bg-stone-50 text-stone-900"
                        : "border-white/10 bg-black/40 text-white"
                    }`}
                  />
                </div>
              )}

              {error && (
                <p className="rounded-xl bg-red-500/15 px-3 py-2 text-xs text-red-400">
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full rounded-xl bg-[#FF5500] py-3 text-sm font-bold text-white shadow-[0_8px_24px_rgba(255,85,0,0.35)] transition hover:bg-[#ff6a1f] disabled:opacity-60"
              >
                {loading
                  ? mode === "register"
                    ? "Creating Account..."
                    : "Signing in..."
                  : mode === "register"
                  ? "Create Account"
                  : "Sign In"}
              </button>
            </form>
          </>
        )}
      </div>
    </div>
  );
}

