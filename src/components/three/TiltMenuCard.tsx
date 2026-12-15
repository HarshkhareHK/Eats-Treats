"use client";

import { useState, type MouseEvent } from "react";
import { Check, Flame, Plus, SlidersHorizontal, Star } from "lucide-react";
import { useCart } from "@/context/CartContext";
import type { MenuItem } from "@/types/database";
import { formatINR } from "@/lib/mock-data";

interface TiltMenuCardProps {
  item: MenuItem;
  onCustomize: (item: MenuItem) => void;
  onQuickAdd: (item: MenuItem) => void;
}

export function TiltMenuCard({
  item,
  onCustomize,
  onQuickAdd,
}: TiltMenuCardProps) {
  const { items } = useCart();
  const [tilt, setTilt] = useState({ rx: 0, ry: 0, gx: 50, gy: 50, hovered: false });
  const [justAdded, setJustAdded] = useState(false);

  const cartQty = items
    .filter((entry) => entry.item.id === item.id)
    .reduce((sum, entry) => sum + entry.quantity, 0);

  const handleQuickAddClick = () => {
    onQuickAdd(item);
    setJustAdded(true);
    setTimeout(() => setJustAdded(false), 1200);
  };

  const handleMouseMove = (e: MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    setTilt({
      rx: (0.5 - py) * 12,
      ry: (px - 0.5) * 14,
      gx: px * 100,
      gy: py * 100,
      hovered: true,
    });
  };

  const handleMouseLeave = () => {
    setTilt({ rx: 0, ry: 0, gx: 50, gy: 50, hovered: false });
  };

  const dietaryBadge =
    item.dietary === "non-veg"
      ? { label: "Non-Veg", dot: "bg-red-500 border-red-400" }
      : item.dietary === "vegan"
      ? { label: "Vegan", dot: "bg-emerald-400 border-emerald-300" }
      : { label: "Veg", dot: "bg-green-500 border-green-400" };

  return (
    <div
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      className="h-full"
      style={{ perspective: "1000px" }}
    >
      <div
        className={`group relative flex h-full flex-col justify-between overflow-hidden rounded-3xl border bg-[#16161A] p-5 transition-all duration-200 ease-out ${
          item.is_available
            ? "border-white/10 hover:border-[#FF5500]/50"
            : "border-white/5 opacity-60"
        }`}
        style={{
          transformStyle: "preserve-3d",
          transform: `rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`,
          boxShadow: tilt.hovered
            ? "0 24px 48px -12px rgba(255, 85, 0, 0.25)"
            : "0 10px 30px -15px rgba(0, 0, 0, 0.7)",
        }}
      >
        {/* Dynamic Cursor Specular Glare */}
        <div
          className="pointer-events-none absolute inset-0 transition-opacity duration-200"
          style={{
            opacity: tilt.hovered ? 1 : 0,
            background: `radial-gradient(circle at ${tilt.gx}% ${tilt.gy}%, rgba(255, 130, 50, 0.16), transparent 58%)`,
          }}
        />

        <div>
          {/* Dish 3D Pop-Out Visual Container */}
          <div
            className="relative mb-4 flex h-40 items-center justify-center overflow-hidden rounded-2xl border border-white/10 bg-gradient-to-br from-[#231915] via-[#17171B] to-[#0F0F11]"
            style={{
              transform: tilt.hovered ? "translateZ(30px)" : "translateZ(0px)",
              transition: "transform 220ms ease-out",
            }}
          >
            {item.image_url ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={item.image_url}
                alt={item.name}
                className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-105"
              />
            ) : (
              <div className="relative flex flex-col items-center justify-center">
                <div
                  className="h-20 w-20 rounded-full blur-2xl opacity-40"
                  style={{ backgroundColor: item.accentColor ?? "#FF5500" }}
                />
                <div className="absolute flex h-20 w-20 items-center justify-center rounded-full border border-white/15 bg-black/40 backdrop-blur-sm">
                  <span className="font-display text-2xl font-extrabold text-amber-400">
                    {item.name
                      .split(" ")
                      .slice(0, 2)
                      .map((w) => w[0])
                      .join("")}
                  </span>
                </div>
              </div>
            )}

            {/* Top Badges */}
            <div className="absolute left-3 top-3 flex items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-black/75 px-2.5 py-1 text-[11px] font-medium text-stone-200 backdrop-blur">
                <span className={`h-2 w-2 rounded-full border ${dietaryBadge.dot}`} />
                {dietaryBadge.label}
              </span>
              {item.is_spicy && (
                <span className="inline-flex items-center gap-1 rounded-full bg-red-500/20 px-2 py-1 text-[11px] font-medium text-red-300 backdrop-blur">
                  <Flame className="h-3 w-3" />
                  Spicy
                </span>
              )}
            </div>

            <div className="absolute right-3 top-3 flex items-center gap-1 rounded-full bg-black/75 px-2.5 py-1 text-xs font-semibold text-amber-400 backdrop-blur">
              <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
              {item.rating.toFixed(1)}
            </div>
          </div>

          <div className="flex items-start justify-between gap-3">
            <h3 className="font-display text-lg font-bold text-white">
              {item.name}
            </h3>
            <span className="shrink-0 font-display text-lg font-extrabold tabular-nums text-[#FF5500]">
              {formatINR(item.price_paise)}
            </span>
          </div>

          <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-stone-400">
            {item.description}
          </p>
        </div>

        <div className="relative z-10 mt-5 flex items-center justify-between gap-2 border-t border-white/10 pt-4">
          <span className="text-xs tabular-nums text-stone-500">
            ~{item.prep_time_minutes} min prep
          </span>

          {item.is_available ? (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => onCustomize(item)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-xs font-semibold text-stone-200 transition hover:border-white/30 hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF5500]"
              >
                <SlidersHorizontal className="h-3.5 w-3.5" />
                Customize
              </button>
              <button
                type="button"
                onClick={handleQuickAddClick}
                className={`inline-flex items-center gap-1 rounded-xl px-3.5 py-2 text-xs font-bold text-white transition active:translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white ${
                  justAdded
                    ? "bg-emerald-600 shadow-[0_6px_18px_rgba(16,185,129,0.35)]"
                    : "bg-[#FF5500] shadow-[0_6px_18px_rgba(255,85,0,0.35)] hover:bg-[#ff6a1f]"
                }`}
              >
                {justAdded ? (
                  <>
                    <Check className="h-3.5 w-3.5" />
                    Added {cartQty > 0 ? `(${cartQty})` : ""}
                  </>
                ) : cartQty > 0 ? (
                  <>
                    <Plus className="h-3.5 w-3.5" />
                    In Cart ({cartQty})
                  </>
                ) : (
                  <>
                    <Plus className="h-3.5 w-3.5" />
                    Add
                  </>
                )}
              </button>
            </div>
          ) : (
            <span className="rounded-xl bg-stone-800 px-3 py-1.5 text-xs font-semibold text-stone-400">
              Sold Out
            </span>
          )}
        </div>
      </div>
    </div>
  );
}

