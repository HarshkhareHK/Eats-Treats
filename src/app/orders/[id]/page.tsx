"use client";

import { use, useEffect } from "react";
import Link from "next/link";
import { Check, ChefHat, MapPin, Package, Truck } from "lucide-react";
import { useCart } from "@/context/CartContext";
import { useStore } from "@/context/StoreContext";
import { formatINR } from "@/lib/mock-data";
import type { OrderStatus } from "@/types/database";

const PIPELINE: { key: OrderStatus; label: string; icon: typeof Package }[] = [
  { key: "received", label: "Order Received", icon: Package },
  { key: "preparing", label: "Preparing in Kitchen", icon: ChefHat },
  { key: "out_for_delivery", label: "Out for Delivery / Ready", icon: Truck },
  { key: "delivered", label: "Delivered", icon: Check },
];

export default function OrderTrackingPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const { getOrderById, authUser } = useStore();
  const { clearCart } = useCart();
  const order = getOrderById(id);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    if (params.get("clearCart") === "1") {
      clearCart();
    }
  }, [clearCart]);

  if (!order) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center">
        <h1 className="font-display text-2xl font-bold text-white">
          Order not found
        </h1>
        <Link
          href="/orders"
          className="mt-5 inline-block rounded-xl bg-[#FF5500] px-5 py-2.5 text-sm font-bold text-white"
        >
          View All Orders
        </Link>
      </div>
    );
  }

  const activeIdx = Math.max(
    0,
    PIPELINE.findIndex((p) => p.key === order.status)
  );

  return (
    <div className="mx-auto max-w-3xl px-4 py-12">
      <div className="rounded-3xl border border-white/10 bg-[#151519] p-6 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-6">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-[#FF5500]">
              Live Order Tracking
            </p>
            <h1 className="mt-1 font-display text-3xl font-extrabold text-white">
              Order {order.order_number}
            </h1>
            <p className="mt-1 text-xs text-stone-400">
              {order.scheduled_slot} • Payment:{" "}
              <span className="uppercase text-amber-300">
                {order.payment_method} ({order.payment_status})
              </span>
            </p>
          </div>
          {authUser?.role === "admin" && (
            <Link
              href="/admin"
              className="rounded-xl border border-white/15 bg-white/5 px-3.5 py-2 text-xs font-semibold text-stone-300 hover:bg-white/10"
            >
              Advance in Admin →
            </Link>
          )}
        </div>

        {/* Animated Status Pipeline */}
        <div className="my-8 grid gap-4 sm:grid-cols-4">
          {PIPELINE.map((step, idx) => {
            const Icon = step.icon;
            const done = idx <= activeIdx;
            const current = idx === activeIdx;
            return (
              <div
                key={step.key}
                className={`rounded-2xl border p-4 transition-all ${
                  current
                    ? "border-[#FF5500] bg-[#FF5500]/15 shadow-[0_0_25px_rgba(255,85,0,0.2)]"
                    : done
                    ? "border-emerald-500/40 bg-emerald-500/10"
                    : "border-white/10 bg-black/30 opacity-50"
                }`}
              >
                <div className="flex items-center justify-between">
                  <Icon
                    className={`h-5 w-5 ${
                      current
                        ? "animate-pulse text-[#FF5500]"
                        : done
                        ? "text-emerald-400"
                        : "text-stone-500"
                    }`}
                  />
                  <span className="font-mono text-[11px] text-stone-400">
                    0{idx + 1}
                  </span>
                </div>
                <p className="mt-3 text-xs font-bold text-white">
                  {step.label}
                </p>
              </div>
            );
          })}
        </div>

        {/* Delivery Info */}
        <div className="rounded-2xl border border-white/10 bg-black/40 p-4 text-xs text-stone-300">
          <div className="flex items-center gap-2 font-semibold text-white">
            <MapPin className="h-4 w-4 text-[#FF5500]" />
            <span>
              {order.customer_name} ({order.customer_phone})
            </span>
          </div>
          <p className="mt-1 pl-6 text-stone-400">{order.delivery_address}</p>
        </div>

        {/* Itemized Receipt */}
        <div className="mt-6 space-y-3 border-t border-white/10 pt-6">
          <h2 className="font-display text-lg font-bold text-white">
            Itemized Receipt
          </h2>
          {order.items.map((entry) => (
            <div
              key={entry.cartItemId}
              className="flex items-start justify-between text-sm"
            >
              <div>
                <p className="font-medium text-white">
                  {entry.quantity}× {entry.item.name}
                </p>
                {entry.selectedOptions.length > 0 && (
                  <p className="text-[11px] text-stone-500">
                    {entry.selectedOptions.map((o) => o.choiceLabel).join(" • ")}
                  </p>
                )}
              </div>
              <span className="font-semibold text-stone-200">
                {formatINR(entry.unitPricePaise * entry.quantity)}
              </span>
            </div>
          ))}

          <div className="space-y-1.5 border-t border-white/10 pt-4 text-xs text-stone-400">
            <div className="flex justify-between">
              <span>Subtotal</span>
              <span>{formatINR(order.subtotal_paise)}</span>
            </div>
            {order.discount_paise > 0 && (
              <div className="flex justify-between text-emerald-400">
                <span>Discount</span>
                <span>-{formatINR(order.discount_paise)}</span>
              </div>
            )}
            <div className="flex justify-between">
              <span>Delivery Fee</span>
              <span>{formatINR(order.delivery_fee_paise)}</span>
            </div>
            <div className="flex justify-between">
              <span>GST</span>
              <span>{formatINR(order.tax_paise)}</span>
            </div>
            <div className="flex justify-between pt-2 text-base font-bold text-white">
              <span>Total</span>
              <span className="text-[#FF5500]">
                {formatINR(order.total_paise)}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

