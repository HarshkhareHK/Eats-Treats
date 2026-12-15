"use client";

import { useState } from "react";
import Link from "next/link";
import { Flame, Menu, Moon, ShoppingBag, Sun, X } from "lucide-react";
import { useCart } from "@/context/CartContext";
import { useStore } from "@/context/StoreContext";
import { useTheme } from "@/context/ThemeContext";

const NAV_LINKS = [
  { href: "/#menu", label: "Menu" },
  { href: "/orders", label: "Orders" },
  { href: "/admin", label: "Admin" },
];

export function Navbar() {
  const { totalItems, openCart } = useCart();
  const { settings } = useStore();
  const { theme, toggleTheme } = useTheme();
  const [mobileOpen, setMobileOpen] = useState(false);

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

        {/* Desktop nav */}
        <nav className="hidden items-center gap-4 text-sm font-medium text-stone-300 sm:flex sm:gap-6">
          {NAV_LINKS.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="transition hover:text-white"
            >
              {link.label}
            </Link>
          ))}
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

        {/* Mobile controls */}
        <div className="flex items-center gap-2 sm:hidden">
          <button
            type="button"
            onClick={openCart}
            aria-label={`Open cart, ${totalItems} ${totalItems === 1 ? "item" : "items"}`}
            className="relative flex h-10 w-10 items-center justify-center rounded-full bg-[#FF5500] text-white shadow-[0_6px_20px_rgba(255,85,0,0.35)] transition hover:bg-[#ff6a1f]"
          >
            <ShoppingBag className="h-4 w-4" />
            {totalItems > 0 && (
              <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full border border-[#0F0F11] bg-white px-1 text-[10px] font-bold tabular-nums text-[#0F0F11]">
                {totalItems}
              </span>
            )}
          </button>
          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label={mobileOpen ? "Close menu" : "Open menu"}
            aria-expanded={mobileOpen}
            aria-controls="mobile-nav"
            className="flex h-10 w-10 items-center justify-center rounded-full border border-white/15 bg-white/5 text-stone-200 transition hover:border-[#FF5500]/60 hover:text-[#FF5500]"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile dropdown panel */}
      {mobileOpen && (
        <nav
          id="mobile-nav"
          className="border-t border-white/10 bg-[#0F0F11]/95 px-4 py-3 backdrop-blur-xl sm:hidden"
        >
          <div className="flex flex-col gap-1">
            {NAV_LINKS.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setMobileOpen(false)}
                className="rounded-xl px-3 py-2.5 text-sm font-semibold text-stone-200 transition hover:bg-white/5 hover:text-white"
              >
                {link.label}
              </Link>
            ))}
            <button
              type="button"
              onClick={() => {
                toggleTheme();
                setMobileOpen(false);
              }}
              className="flex items-center gap-2 rounded-xl px-3 py-2.5 text-left text-sm font-semibold text-stone-200 transition hover:bg-white/5 hover:text-white"
            >
              {theme === "dark" ? (
                <>
                  <Sun className="h-4 w-4 text-amber-400" />
                  Switch to light mode
                </>
              ) : (
                <>
                  <Moon className="h-4 w-4" />
                  Switch to dark mode
                </>
              )}
            </button>
          </div>
        </nav>
      )}
    </header>
  );
}
