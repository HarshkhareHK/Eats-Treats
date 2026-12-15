"use client";

import Link from "next/link";
import { Flame, Moon, ShoppingBag, Sun } from "lucide-react";
import { useCart } from "@/context/CartContext";
import { useStore } from "@/context/StoreContext";
import { useTheme } from "@/context/ThemeContext";

export function Navbar() {
  const { totalItems, openCart } = useCart();
  const { settings, authUser } = useStore();
  const { theme, toggleTheme } = useTheme();

  return (
    <header className="sticky top-0 z-40 border-b border-white/10 bg-[#0F0F11]/85 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4">
        <div className="flex items-center gap-4">
          <Link href="/" className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#FF5500] text-white shadow-[0_0_20px_rgba(255,85,0,0.45)]">
              <Flame className="h-5 w-5" />
            </span>
            <span className="font-display text-lg font-extrabold tracking-tight text-white">
              Eats&amp;Treats
            </span>
          </Link>

          <span
            className={`hidden items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold sm:inline-flex ${
              settings.is_open
                ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-400"
                : "border-red-500/30 bg-red-500/10 text-red-400"
            }`}
          >
            <span
              className={`h-1.5 w-1.5 rounded-full ${
                settings.is_open ? "animate-pulse bg-emerald-400" : "bg-red-400"
              }`}
            />
            {settings.is_open
              ? `Open • ${settings.estimated_delivery_minutes}m Delhi`
              : "Closed Now"}
          </span>
        </div>

        <nav className="flex items-center gap-4 text-sm font-medium text-stone-300 sm:gap-6">
          <Link href="/#menu" className="transition hover:text-white">
            Menu
          </Link>
          <Link href="/orders" className="transition hover:text-white">
            Orders
          </Link>
          {authUser?.role === "admin" && (
            <Link href="/admin" className="transition hover:text-white">
              Admin
            </Link>
          )}
          <Link href="/login" className="transition hover:text-white">
            {authUser ? authUser.name : "Login"}
          </Link>
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={
              theme === "dark" ? "Switch to light mode" : "Switch to dark mode"
            }
            title={
              theme === "dark" ? "Switch to light mode" : "Switch to dark mode"
            }
            className="flex h-9 w-9 items-center justify-center rounded-full border border-white/15 bg-white/5 text-stone-200 transition hover:border-[#FF5500]/60 hover:text-[#FF5500]"
          >
            {theme === "dark" ? (
              <Sun className="h-4 w-4 text-amber-400" />
            ) : (
              <Moon className="h-4 w-4 text-stone-800" />
            )}
          </button>
          <button
            type="button"
            onClick={openCart}
            className="flex items-center gap-2 rounded-full bg-[#FF5500] px-4 py-2 text-xs font-bold text-white shadow-[0_6px_20px_rgba(255,85,0,0.35)] transition hover:bg-[#ff6a1f] sm:text-sm"
          >
            <ShoppingBag className="h-4 w-4" />
            <span>Cart ({totalItems})</span>
          </button>
        </nav>
      </div>
    </header>
  );
}
