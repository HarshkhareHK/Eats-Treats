"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, Clock, PackageCheck } from "lucide-react";
import { useStore } from "@/context/StoreContext";
import { formatINR } from "@/lib/mock-data";

const STATUS_LABELS: Record<string, string> = {
  received: "Order Received",
  preparing: "Preparing in Kitchen",
  out_for_delivery: "Out for Delivery",
  delivered: "Delivered",
  cancelled: "Cancelled",
};

/**
 * Renders a locale time string only after mount. The server and the browser
 * can format the same timestamp differently (e.g. "PM" vs "pm"), which caused
 * a React hydration mismatch — deferring to the client keeps markup consistent.
 */
function OrderTime({ iso }: { iso: string }) {
  const [time, setTime] = useState<string | null>(null);

  useEffect(() => {
    setTime(
      new Date(iso).toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
      })
    );
  }, [iso]);

  return <span suppressHydrationWarning>{time ?? "—"}</span>;
}

export default function OrdersPage() {
  const { orders } = useStore();

  return (
    <div className="mx-auto max-w-4xl px-4 py-12">
      <h1 className="font-display text-3xl font-extrabold text-white">
        Live Orders &amp; History
      </h1>
      <p className="mt-1 text-sm text-stone-400">
        Track active kitchen preparation and delivery status in real time.
      </p>

      <div className="mt-8 space-y-4">
        {orders.map((order) => (
          <Link
            key={order.id}
            href={`/orders/${order.id}`}
            className="flex flex-col justify-between gap-4 rounded-2xl border border-white/10 bg-[#151519] p-5 transition hover:border-[#FF5500]/50 sm:flex-row sm:items-center"
          >
            <div className="space-y-1">
              <div className="flex items-center gap-3">
                <span className="font-mono text-sm font-bold text-[#FF5500]">
                  {order.order_number}
                </span>
                <span className="rounded-full bg-white/10 px-2.5 py-0.5 text-[11px] font-semibold text-amber-300">
                  {STATUS_LABELS[order.status] ?? order.status}
                </span>
              </div>
              <p className="text-sm font-semibold text-white">
                {order.customer_name} • {order.items.length} item(s)
              </p>
              <p className="flex items-center gap-1.5 text-xs text-stone-400">
                <Clock className="h-3.5 w-3.5" />
                <OrderTime iso={order.created_at} />{" "}
                • {order.fulfillment_type.toUpperCase()}
              </p>
            </div>

            <div className="flex items-center gap-4">
              <div className="text-right">
                <p className="font-display text-lg font-bold text-white">
                  {formatINR(order.total_paise)}
                </p>
                <p className="flex items-center justify-end gap-1 text-[11px] text-emerald-400">
                  <PackageCheck className="h-3.5 w-3.5" />
                  Track Live
                </p>
              </div>
              <ArrowRight className="h-4 w-4 text-stone-500" />
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
