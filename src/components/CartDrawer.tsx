"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Minus, Plus, ShoppingBag, Tag, Trash2, X } from "lucide-react";
import { useCart } from "@/context/CartContext";
import { useStore } from "@/context/StoreContext";
import { formatINR } from "@/lib/mock-data";

export function CartDrawer() {
  const {
    items,
    subtotalPaise,
    discountPaise,
    deliveryFeePaise,
    taxPaise,
    totalPaise,
    appliedPromoCode,
    promoError,
    fulfillmentType,
    isCartOpen,
    closeCart,
    setFulfillmentType,
    applyPromoCode,
    removePromoCode,
    updateQuantity,
    removeItem,
  } = useCart();
  const { settings } = useStore();
  const [promoInput, setPromoInput] = useState("");

  useEffect(() => {
    if (!isCartOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [isCartOpen]);

  if (!isCartOpen) return null;

  const belowMinOrder =
    fulfillmentType === "delivery" &&
    items.length > 0 &&
    subtotalPaise < settings.min_order_paise;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end overscroll-contain bg-black/70 backdrop-blur-sm"
      data-lenis-prevent
    >
      <div className="flex h-full w-full max-w-md flex-col border-l border-white/10 bg-[#141418] text-white shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/10 px-6 py-4">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="h-5 w-5 text-[#FF5500]" />
            <h2 className="font-display text-xl font-bold">Your Order</h2>
          </div>
          <button
            type="button"
            onClick={closeCart}
            className="rounded-full border border-white/10 p-2 text-stone-400 hover:bg-white/10 hover:text-white"
            aria-label="Close cart"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Delivery / Pickup Toggle */}
        <div className="border-b border-white/10 px-6 py-3">
          <div className="grid grid-cols-2 gap-2 rounded-xl bg-black/50 p-1">
            <button
              type="button"
              onClick={() => setFulfillmentType("delivery")}
              className={`rounded-lg py-2 text-xs font-bold transition ${
                fulfillmentType === "delivery"
                  ? "bg-[#FF5500] text-white"
                  : "text-stone-400 hover:text-white"
              }`}
            >
              Delivery ({settings.estimated_delivery_minutes}m)
            </button>
            <button
              type="button"
              onClick={() => setFulfillmentType("pickup")}
              className={`rounded-lg py-2 text-xs font-bold transition ${
                fulfillmentType === "pickup"
                  ? "bg-[#FF5500] text-white"
                  : "text-stone-400 hover:text-white"
              }`}
            >
              Self Pickup (15m)
            </button>
          </div>
        </div>

        {/* Cart Items */}
        <div
          className="flex-1 space-y-3 overflow-y-auto overscroll-contain px-6 py-4"
          data-lenis-prevent
        >
          {items.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-center">
              <ShoppingBag className="h-12 w-12 text-stone-600" />
              <p className="mt-3 font-display text-lg font-bold text-stone-300">
                Your cart is empty
              </p>
              <p className="mt-1 text-xs text-stone-500">
                Add tandoor starters, biryanis, or sweets from the menu.
              </p>
            </div>
          ) : (
            items.map((entry) => (
              <div
                key={entry.cartItemId}
                className="rounded-2xl border border-white/10 bg-[#1B1B20] p-4"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="font-semibold text-white">
                      {entry.item.name}
                    </h3>
                    <p className="mt-0.5 text-xs text-amber-400">
                      {formatINR(entry.unitPricePaise)} each
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => removeItem(entry.cartItemId)}
                    className="text-stone-500 hover:text-red-400"
                    aria-label="Remove item"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>

                {(entry.selectedOptions.length > 0 ||
                  entry.selectedAddons.length > 0 ||
                  entry.specialInstructions) && (
                  <div className="mt-2 space-y-0.5 text-[11px] text-stone-400">
                    {entry.selectedOptions.map((opt) => (
                      <p key={opt.groupId}>
                        {opt.groupTitle}: {opt.choiceLabel}
                      </p>
                    ))}
                    {entry.selectedAddons.length > 0 && (
                      <p>
                        Add-ons:{" "}
                        {entry.selectedAddons.map((a) => a.label).join(", ")}
                      </p>
                    )}
                    {entry.specialInstructions && (
                      <p className="italic text-stone-500">
                        Note: {entry.specialInstructions}
                      </p>
                    )}
                  </div>
                )}

                <div className="mt-3 flex items-center justify-between">
                  <div className="flex items-center gap-2 rounded-lg border border-white/10 bg-black/40 px-2 py-1">
                    <button
                      type="button"
                      onClick={() =>
                        updateQuantity(entry.cartItemId, entry.quantity - 1)
                      }
                      className="text-stone-300 hover:text-white"
                    >
                      <Minus className="h-3.5 w-3.5" />
                    </button>
                    <span className="min-w-5 text-center text-xs font-bold">
                      {entry.quantity}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        updateQuantity(entry.cartItemId, entry.quantity + 1)
                      }
                      className="text-stone-300 hover:text-white"
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <span className="text-sm font-bold text-white">
                    {formatINR(entry.unitPricePaise * entry.quantity)}
                  </span>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Footer Summary & Checkout */}
        {items.length > 0 && (
          <div className="border-t border-white/10 bg-[#101013] px-6 py-5">
            {/* Promo Code */}
            <div className="mb-4">
              {appliedPromoCode ? (
                <div className="flex items-center justify-between rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-300">
                  <span className="flex items-center gap-1.5 font-semibold">
                    <Tag className="h-3.5 w-3.5" />
                    {appliedPromoCode} applied (-{formatINR(discountPaise)})
                  </span>
                  <button
                    type="button"
                    onClick={removePromoCode}
                    className="font-bold text-emerald-200 hover:text-white"
                  >
                    Remove
                  </button>
                </div>
              ) : (
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={promoInput}
                    onChange={(e) => setPromoInput(e.target.value)}
                    placeholder="Promo code (e.g. DELHI20)"
                    className="flex-1 rounded-xl border border-white/15 bg-black/40 px-3 py-2 text-xs text-white placeholder:text-stone-500 focus:border-[#FF5500] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => applyPromoCode(promoInput)}
                    className="rounded-xl border border-white/15 bg-white/10 px-3.5 py-2 text-xs font-bold text-white hover:bg-white/20"
                  >
                    Apply
                  </button>
                </div>
              )}
              {promoError && (
                <p className="mt-1.5 text-[11px] text-red-400">{promoError}</p>
              )}
            </div>

            <div className="space-y-1.5 text-xs text-stone-400">
              <div className="flex justify-between">
                <span>Subtotal</span>
                <span className="text-stone-200">{formatINR(subtotalPaise)}</span>
              </div>
              {discountPaise > 0 && (
                <div className="flex justify-between text-emerald-400">
                  <span>Promo Discount</span>
                  <span>-{formatINR(discountPaise)}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span>
                  {fulfillmentType === "delivery"
                    ? "Delhi Delivery Fee"
                    : "Pickup Fee"}
                </span>
                <span className="text-stone-200">
                  {deliveryFeePaise > 0 ? formatINR(deliveryFeePaise) : "Free"}
                </span>
              </div>
              <div className="flex justify-between">
                <span>GST ({settings.tax_percent}%)</span>
                <span className="text-stone-200">{formatINR(taxPaise)}</span>
              </div>
              <div className="flex justify-between border-t border-white/10 pt-2 text-base font-bold text-white">
                <span>Total</span>
                <span className="text-[#FF5500]">{formatINR(totalPaise)}</span>
              </div>
            </div>

            {belowMinOrder && (
              <p className="mt-3 rounded-lg bg-amber-500/15 px-3 py-2 text-[11px] font-medium text-amber-300">
                Add {formatINR(settings.min_order_paise - subtotalPaise)} more
                for delivery (min {formatINR(settings.min_order_paise)}), or
                switch to Self Pickup.
              </p>
            )}

            <Link
              href={belowMinOrder ? "#" : "/checkout"}
              onClick={(e) => {
                if (belowMinOrder) {
                  e.preventDefault();
                  return;
                }
                closeCart();
              }}
              className={`mt-4 block w-full rounded-xl py-3.5 text-center text-sm font-bold text-white transition ${
                belowMinOrder
                  ? "cursor-not-allowed bg-stone-700 text-stone-400"
                  : "bg-[#FF5500] shadow-[0_8px_24px_rgba(255,85,0,0.4)] hover:bg-[#ff6a1f]"
              }`}
            >
              Proceed to Checkout • {formatINR(totalPaise)}
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}

