"use client";

import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { Check, Flame, Plus, SlidersHorizontal, Star } from "lucide-react";
import { useCart } from "@/context/CartContext";
import { useStore } from "@/context/StoreContext";
import { formatINR } from "@/lib/mock-data";
import type { MenuItem } from "@/types/database";
import { CustomizationModal } from "@/components/CustomizationModal";
import { PerspectiveFlipHeadline } from "@/components/three/KineticText";

gsap.registerPlugin(ScrollTrigger);

export function BestsellersStrip() {
  const { menuItems } = useStore();
  const { items: cartItems, addItem } = useCart();
  const gridRef = useRef<HTMLDivElement>(null);
  const [customizingItem, setCustomizingItem] = useState<MenuItem | null>(null);
  const [addedId, setAddedId] = useState<string | null>(null);

  const featured = menuItems.filter((item) => item.is_featured && item.is_available).slice(0, 4);

  useEffect(() => {
    const el = gridRef.current;
    if (!el) return;

    const cards = el.querySelectorAll(".bestseller-card");
    if (cards.length === 0) return;

    // Respect users who prefer reduced motion — leave cards visible, no reveal.
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const ctx = gsap.context(() => {
      gsap.set(cards, { opacity: 0, y: 28 });
      ScrollTrigger.batch(cards, {
        start: "top 88%",
        once: true,
        onEnter: (batch) => {
          gsap.to(batch, {
            opacity: 1,
            y: 0,
            duration: 0.65,
            stagger: 0.1,
            ease: "power3.out",
          });
        },
      });
    }, gridRef);

    // Failsafe: if ScrollTrigger never fires (misfire / layout race), force the
    // cards visible so content is never permanently stuck at opacity 0.
    const failsafe = window.setTimeout(() => {
      gsap.to(cards, { opacity: 1, y: 0, duration: 0.3 });
    }, 2500);

    return () => {
      window.clearTimeout(failsafe);
      ctx.revert();
    };
  }, [featured.length]);

  const handleQuickAdd = (item: MenuItem) => {
    addItem(item);
    setAddedId(item.id);
    setTimeout(() => setAddedId((prev) => (prev === item.id ? null : prev)), 1200);
  };

  if (featured.length === 0) return null;

  return (
    <section className="border-b border-white/10 bg-[#121216] py-16 sm:py-20">
      <div className="mx-auto max-w-6xl px-4">
        <div className="mb-10 flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
          <div>
            <PerspectiveFlipHeadline
              text="DELHI'S MOST ORDERED"
              className="text-3xl text-white sm:text-4xl"
            />
            <p className="mt-2 max-w-xl text-sm text-stone-400">
              Hand-picked kitchen favourites — fired to order in our clay tandoor
              and copper handis.
            </p>
          </div>
          <a
            href="#menu"
            className="text-sm font-semibold text-[#FF5500] underline-offset-4 hover:underline"
          >
            View full menu ({menuItems.length} dishes) →
          </a>
        </div>

        <div
          ref={gridRef}
          className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4"
        >
          {featured.map((item) => {
            const isAdded = addedId === item.id;
            const cartQty = cartItems
              .filter((entry) => entry.item.id === item.id)
              .reduce((sum, entry) => sum + entry.quantity, 0);
            return (
              <article
                key={item.id}
                className="bestseller-card group flex flex-col justify-between overflow-hidden rounded-2xl border border-white/10 bg-[#16161B] transition duration-200 hover:-translate-y-0.5 hover:border-[#FF5500]/50"
              >
                <div>
                  <div className="relative h-44 overflow-hidden bg-[#1b1b20]">
                    {item.image_url && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={item.image_url}
                        alt={item.name}
                        className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-105"
                      />
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-[#16161B] via-transparent to-transparent opacity-70" />
                    <div className="absolute left-3 top-3 flex items-center gap-1.5">
                      <span className="inline-flex items-center gap-1 rounded-full bg-black/75 px-2.5 py-1 text-[11px] font-semibold text-amber-400 backdrop-blur">
                        <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                        {item.rating.toFixed(1)}
                      </span>
                      {item.is_spicy && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-red-500/25 px-2 py-1 text-[11px] font-medium text-red-200 backdrop-blur">
                          <Flame className="h-3 w-3" />
                          Spicy
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="p-4">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="font-display text-base font-bold text-white">
                        {item.name}
                      </h3>
                      <span className="shrink-0 font-display text-base font-extrabold tabular-nums text-[#FF5500]">
                        {formatINR(item.price_paise)}
                      </span>
                    </div>
                    <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-stone-400">
                      {item.description}
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 border-t border-white/10 px-4 py-3">
                  <button
                    type="button"
                    onClick={() => setCustomizingItem(item)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-semibold text-stone-200 transition hover:bg-white/10"
                  >
                    <SlidersHorizontal className="h-3.5 w-3.5" />
                    Customize
                  </button>
                  <button
                    type="button"
                    onClick={() => handleQuickAdd(item)}
                    className={`inline-flex items-center gap-1 rounded-xl px-3.5 py-1.5 text-xs font-bold text-white transition active:translate-y-0.5 ${
                      isAdded
                        ? "bg-emerald-600"
                        : "bg-[#FF5500] hover:bg-[#ff6a1f]"
                    }`}
                  >
                    {isAdded ? (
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
              </article>
            );
          })}
        </div>
      </div>

      {customizingItem && (
        <CustomizationModal
          item={customizingItem}
          onClose={() => setCustomizingItem(null)}
          onConfirm={(payload) => {
            addItem(payload);
            setCustomizingItem(null);
            setAddedId(payload.item.id);
            setTimeout(() => setAddedId((prev) => (prev === payload.item.id ? null : prev)), 1200);
          }}
        />
      )}
    </section>
  );
}

