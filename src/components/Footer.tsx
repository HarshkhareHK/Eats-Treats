"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Clock, Flame, MapPin, ShieldCheck, Utensils } from "lucide-react";
import { useStore } from "@/context/StoreContext";

export function Footer() {
  const pathname = usePathname();
  const { settings } = useStore();

  if (pathname?.startsWith("/admin")) {
    return null;
  }

  return (
    <footer className="border-t border-white/10 bg-[#0B0B0D] text-stone-400">
      <div className="mx-auto max-w-6xl px-4 py-14">
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-12">
          {/* Brand Column */}
          <div className="space-y-4 lg:col-span-5">
            <Link href="/" className="inline-flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#FF5500] text-white shadow-[0_0_20px_rgba(255,85,0,0.35)]">
                <Flame className="h-5 w-5" />
              </span>
              <span className="font-display text-lg font-extrabold tracking-tight text-white">
                Eats<span className="text-[#FF5500]">&amp;</span>Treats
              </span>
            </Link>

            <p className="max-w-sm text-sm leading-relaxed text-stone-400">
              Authentic Delhi tandoor-fired veg &amp; non-veg classics,
              slow-sealed copper handi biryanis, pure desi ghee sweets, and
              kulhad drinks — delivered direct from our kitchen.
            </p>

            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              <span
                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${
                  settings.is_open
                    ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-400"
                    : "border-red-500/30 bg-red-500/10 text-red-400"
                }`}
              >
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    settings.is_open ? "bg-emerald-400" : "bg-red-400"
                  }`}
                />
                {settings.is_open ? "Kitchen Open" : "Kitchen Closed"}
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs text-stone-300">
                <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
                Zero Third-Party Markup
              </span>
            </div>
          </div>

          {/* Explore Links */}
          <div className="space-y-3 lg:col-span-2">
            <h3 className="font-display text-xs font-bold uppercase tracking-[0.2em] text-white">
              Menu
            </h3>
            <ul className="space-y-2.5 text-sm">
              <li>
                <Link href="/#menu" className="transition hover:text-[#FF5500]">
                  Full Menu
                </Link>
              </li>
              <li>
                <Link href="/#menu" className="transition hover:text-[#FF5500]">
                  Tandoori Starters
                </Link>
              </li>
              <li>
                <Link href="/#menu" className="transition hover:text-[#FF5500]">
                  Handi Mains
                </Link>
              </li>
              <li>
                <Link href="/#menu" className="transition hover:text-[#FF5500]">
                  Sweets &amp; Drinks
                </Link>
              </li>
            </ul>
          </div>

          {/* Orders & Account */}
          <div className="space-y-3 lg:col-span-2">
            <h3 className="font-display text-xs font-bold uppercase tracking-[0.2em] text-white">
              Ordering
            </h3>
            <ul className="space-y-2.5 text-sm">
              <li>
                <Link href="/cart" className="transition hover:text-[#FF5500]">
                  Your Cart
                </Link>
              </li>
              <li>
                <Link href="/checkout" className="transition hover:text-[#FF5500]">
                  Checkout
                </Link>
              </li>
              <li>
                <Link href="/orders" className="transition hover:text-[#FF5500]">
                  Track Order
                </Link>
              </li>
              <li>
                <Link href="/admin" className="transition hover:text-[#FF5500]">
                  Staff Admin
                </Link>
              </li>
            </ul>
          </div>

          {/* Kitchen Info */}
          <div className="space-y-3 lg:col-span-3">
            <h3 className="font-display text-xs font-bold uppercase tracking-[0.2em] text-white">
              Delhi Kitchen
            </h3>
            <ul className="space-y-3 text-sm">
              <li className="flex items-start gap-2.5">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#FF5500]" />
                <span>Connaught Place, New Delhi</span>
              </li>
              <li className="flex items-start gap-2.5">
                <Clock className="mt-0.5 h-4 w-4 shrink-0 text-[#FF5500]" />
                <span className="tabular-nums">
                  Daily: 11:00 AM – 11:30 PM
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <Utensils className="mt-0.5 h-4 w-4 shrink-0 text-[#FF5500]" />
                <span>
                  Google Pay (UPI), Razorpay &amp; Cash on Delivery
                </span>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="mt-12 flex flex-col items-center justify-between gap-4 border-t border-white/10 pt-6 text-xs text-stone-500 sm:flex-row">
          <p>
            © {new Date().getFullYear()} Eats&amp;Treats Kitchen • New Delhi
          </p>
        </div>
      </div>
    </footer>
  );
}
