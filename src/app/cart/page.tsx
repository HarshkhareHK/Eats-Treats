"use client";

import { useEffect } from "react";
import Link from "next/link";
import { useCart } from "@/context/CartContext";

export default function CartPage() {
  const { openCart } = useCart();

  useEffect(() => {
    openCart();
  }, [openCart]);

  return (
    <div className="mx-auto max-w-xl px-4 py-20 text-center">
      <h1 className="font-display text-3xl font-bold text-white">Your Cart</h1>
      <p className="mt-2 text-sm text-stone-400">
        Use the slide-over cart drawer to review items, apply promo codes, and
        proceed to checkout.
      </p>
      <div className="mt-6 flex justify-center gap-3">
        <button
          type="button"
          onClick={openCart}
          className="rounded-xl bg-[#FF5500] px-5 py-2.5 text-sm font-bold text-white"
        >
          Open Cart Drawer
        </button>
        <Link
          href="/#menu"
          className="rounded-xl border border-white/15 bg-white/5 px-5 py-2.5 text-sm font-semibold text-white"
        >
          Back to Menu
        </Link>
      </div>
    </div>
  );
}
