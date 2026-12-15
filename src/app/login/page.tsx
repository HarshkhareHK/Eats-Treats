"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Flame, LogOut, ShieldCheck, User } from "lucide-react";
import { useStore } from "@/context/StoreContext";
import { useTheme } from "@/context/ThemeContext";

export default function LoginPage() {
  const router = useRouter();
  const { authUser, loginUser, loginAdmin, logout } = useStore();
  const { theme } = useTheme();
  const isLight = theme === "light";

  const [mode, setMode] = useState<"user" | "admin">("user");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res =
        mode === "admin"
          ? await loginAdmin(email, password)
          : await loginUser(email, password, name);
      if (!res.ok) {
        setError(res.error ?? "Login failed.");
        return;
      }
      router.push(mode === "admin" ? "/admin" : "/");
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
              Sign in to order or manage the Delhi kitchen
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
                Signed In ({authUser.role})
              </p>
              <p className="mt-1 font-display text-lg font-bold">
                {authUser.name}
              </p>
              <p className="text-xs text-stone-400">{authUser.email}</p>
            </div>

            <div className="flex gap-3">
              <Link
                href={authUser.role === "admin" ? "/admin" : "/"}
                className="flex-1 rounded-xl bg-[#FF5500] py-3 text-center text-sm font-bold text-white hover:bg-[#ff6a1f]"
              >
                {authUser.role === "admin" ? "Open Admin" : "Browse Menu"}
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
                  setMode("user");
                  setError("");
                }}
                className={`flex items-center justify-center gap-1.5 rounded-lg py-2.5 text-xs font-bold transition ${
                  mode === "user"
                    ? "bg-[#FF5500] text-white"
                    : isLight
                    ? "text-stone-600 hover:text-stone-900"
                    : "text-stone-400 hover:text-white"
                }`}
              >
                <User className="h-3.5 w-3.5" />
                User Login
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode("admin");
                  setError("");
                }}
                className={`flex items-center justify-center gap-1.5 rounded-lg py-2.5 text-xs font-bold transition ${
                  mode === "admin"
                    ? "bg-[#FF5500] text-white"
                    : isLight
                    ? "text-stone-600 hover:text-stone-900"
                    : "text-stone-400 hover:text-white"
                }`}
              >
                <ShieldCheck className="h-3.5 w-3.5" />
                Admin Login
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              {mode === "user" && (
                <div>
                  <label className="mb-1.5 block text-xs font-semibold">
                    Full Name (optional)
                  </label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Aarav Sharma"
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
                  Email Address
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder={
                    mode === "admin"
                      ? "admin@eatsandtreats.in"
                      : "you@example.com"
                  }
                  className={`w-full rounded-xl border px-3.5 py-2.5 text-sm focus:border-[#FF5500] focus:outline-none ${
                    isLight
                      ? "border-stone-200 bg-stone-50 text-stone-900"
                      : "border-white/10 bg-black/40 text-white"
                  }`}
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold">
                  Password
                </label>
                <input
                  type="password"
                  required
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

              {mode === "admin" && (
                <p className="text-[11px] text-stone-400">
                  Demo admin: <code>admin@eatsandtreats.in</code> /{" "}
                  <code>admin123</code>
                </p>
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
                  ? "Signing in..."
                  : mode === "admin"
                  ? "Sign In as Admin"
                  : "Sign In"}
              </button>
            </form>
          </>
        )}
      </div>
    </div>
  );
}

