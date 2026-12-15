"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { ArrowRight, Search, ShoppingBag } from "lucide-react";
import { useCart } from "@/context/CartContext";
import { useStore } from "@/context/StoreContext";
import { formatINR } from "@/lib/mock-data";
import type { MenuItem } from "@/types/database";
import { CustomizationModal } from "@/components/CustomizationModal";
import { PerspectiveFlipHeadline } from "@/components/three/KineticText";
import { TiltMenuCard } from "@/components/three/TiltMenuCard";

gsap.registerPlugin(ScrollTrigger);

type DietaryFilter = "all" | "veg" | "non-veg" | "vegan" | "spicy";

export function MenuExplorer() {
  const { categories, menuItems } = useStore();
  const { addItem, openCart, totalItems, subtotalPaise } = useCart();

  const [activeCategory, setActiveCategory] = useState<string>("all");
  const [dietaryFilter, setDietaryFilter] = useState<DietaryFilter>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [customizingItem, setCustomizingItem] = useState<MenuItem | null>(null);
  const gridRef = useRef<HTMLDivElement>(null);

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return menuItems.filter((item) => {
      if (activeCategory !== "all" && item.category_id !== activeCategory) {
        return false;
      }
      if (dietaryFilter === "veg" && item.dietary !== "veg") return false;
      if (dietaryFilter === "non-veg" && item.dietary !== "non-veg") return false;
      if (dietaryFilter === "vegan" && item.dietary !== "vegan") return false;
      if (dietaryFilter === "spicy" && !item.is_spicy) return false;

      if (q) {
        const matchName = item.name.toLowerCase().includes(q);
        const matchDesc = item.description.toLowerCase().includes(q);
        const matchTag = item.tags.some((t) => t.toLowerCase().includes(q));
        if (!matchName && !matchDesc && !matchTag) return false;
      }
      return true;
    });
  }, [menuItems, activeCategory, dietaryFilter, searchQuery]);

  const handleQuickAdd = (item: MenuItem) => {
    addItem(item);
  };

  useEffect(() => {
    const el = gridRef.current;
    if (!el) return;
    const cards = el.querySelectorAll(".menu-card-item");
    if (cards.length === 0) return;

    // Respect users who prefer reduced motion — leave cards visible, no reveal.
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const ctx = gsap.context(() => {
      gsap.fromTo(
        cards,
        { y: 24, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.5,
          stagger: 0.05,
          ease: "power3.out",
          scrollTrigger: {
            trigger: el,
            start: "top 88%",
            once: true,
          },
        }
      );
    }, gridRef);

    // Failsafe: never leave cards permanently hidden if ScrollTrigger misfires.
    const failsafe = window.setTimeout(() => {
      gsap.to(cards, { opacity: 1, y: 0, duration: 0.3 });
    }, 2500);

    return () => {
      window.clearTimeout(failsafe);
      ctx.revert();
    };
  }, [activeCategory, dietaryFilter, searchQuery]);

  return (
    <section id="menu" className="py-16 sm:py-24">
      <div className="mx-auto max-w-6xl px-4">
        <div className="mb-8 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.25em] text-[#FF5500]">
              Delhi Kitchen Menu
            </p>
            <PerspectiveFlipHeadline
              text="CURATED INDIAN FEAST"
              className="mt-2 text-3xl text-white sm:text-5xl"
            />
          </div>
          <p className="max-w-md text-sm text-stone-400">
            12 signature dishes across Starters, Mains, Sweets &amp; Drinks —
            hover any card for 3D depth or customize spice and add-ons.
          </p>
        </div>

        {/* Sticky Glassmorphic Category & Filter Bar */}
        <div className="sticky top-16 z-30 mb-8 rounded-2xl border border-white/10 bg-[#141418]/85 p-3 backdrop-blur-xl shadow-xl">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            {/* Categories */}
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setActiveCategory("all")}
                className={`rounded-xl px-3.5 py-2 text-xs font-bold transition ${
                  activeCategory === "all"
                    ? "bg-[#FF5500] text-white"
                    : "bg-white/5 text-stone-300 hover:bg-white/10"
                }`}
              >
                All Dishes ({menuItems.length})
              </button>
              {categories.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setActiveCategory(cat.id)}
                  className={`rounded-xl px-3.5 py-2 text-xs font-bold transition ${
                    activeCategory === cat.id
                      ? "bg-[#FF5500] text-white"
                      : "bg-white/5 text-stone-300 hover:bg-white/10"
                  }`}
                >
                  {cat.name}
                </button>
              ))}
            </div>

            {/* Search */}
            <div className="relative w-full lg:w-64">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-500" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                aria-label="Search the menu"
                placeholder="Search biryani, tikka, lassi..."
                className="w-full rounded-xl border border-white/10 bg-black/50 py-2 pl-9 pr-3 text-xs text-white placeholder:text-stone-500 focus:border-[#FF5500] focus:outline-none"
              />
            </div>
          </div>

          {/* Dietary Filter Pills */}
          <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-white/10 pt-3">
            {(
              [
                { id: "all", label: "All Dietary" },
                { id: "veg", label: "Veg" },
                { id: "non-veg", label: "Non-Veg" },
                { id: "vegan", label: "Vegan" },
                { id: "spicy", label: "Spicy" },
              ] as { id: DietaryFilter; label: string }[]
            ).map((pill) => (
              <button
                key={pill.id}
                type="button"
                onClick={() => setDietaryFilter(pill.id)}
                className={`rounded-full border px-3 py-1 text-[11px] font-semibold transition ${
                  dietaryFilter === pill.id
                    ? "border-amber-400 bg-amber-400/15 text-amber-300"
                    : "border-white/10 bg-transparent text-stone-400 hover:border-white/25 hover:text-white"
                }`}
              >
                {pill.label}
              </button>
            ))}
          </div>
        </div>

        {/* Menu Grid */}
        {filteredItems.length === 0 ? (
          <div className="rounded-3xl border border-white/10 bg-[#141418] p-12 text-center">
            <p className="font-display text-xl font-bold text-white">
              No matching dishes found
            </p>
            <p className="mt-1 text-sm text-stone-400">
              Try clearing your dietary filter or search query.
            </p>
            <button
              type="button"
              onClick={() => {
                setActiveCategory("all");
                setDietaryFilter("all");
                setSearchQuery("");
              }}
              className="mt-4 rounded-xl bg-[#FF5500] px-4 py-2 text-xs font-bold text-white transition hover:bg-[#ff6a1f]"
            >
              Reset All Filters
            </button>
          </div>
        ) : (
          <div ref={gridRef} className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {filteredItems.map((item) => (
              <div key={item.id} className="menu-card-item h-full">
                <TiltMenuCard
                  item={item}
                  onCustomize={(dish) => setCustomizingItem(dish)}
                  onQuickAdd={handleQuickAdd}
                />
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Floating Live Cart Bar */}
      {totalItems > 0 && (
        <div className="fixed bottom-5 right-5 z-40">
          <button
            type="button"
            onClick={openCart}
            className="flex items-center gap-3 rounded-2xl border border-white/15 bg-[#FF5500] px-5 py-3.5 text-sm font-bold text-white shadow-[0_14px_32px_rgba(255,85,0,0.45)] transition hover:bg-[#ff6a1f] active:translate-y-0.5"
          >
            <ShoppingBag className="h-4 w-4" />
            <span className="tabular-nums">
              {totalItems} {totalItems === 1 ? "item" : "items"} • {formatINR(subtotalPaise)}
            </span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      )}

      <CustomizationModal
        item={customizingItem}
        onClose={() => setCustomizingItem(null)}
        onConfirm={(payload) => {
          addItem(payload);
          openCart();
        }}
      />
    </section>
  );
}

