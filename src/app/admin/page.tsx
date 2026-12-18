"use client";

import { useState, type FormEvent } from "react";
import {
  Bell,
  Check,
  Lock,
  Plus,
  Settings,
  ShieldCheck,
  Sliders,
  Utensils,
} from "lucide-react";
import { useStore } from "@/context/StoreContext";
import { formatINR } from "@/lib/mock-data";
import type { DietaryType, MenuItem, OrderStatus } from "@/types/database";

type AdminTab = "queue" | "menu" | "settings";

const NEXT_STATUS: Record<OrderStatus, OrderStatus | null> = {
  received: "preparing",
  preparing: "out_for_delivery",
  out_for_delivery: "delivered",
  delivered: null,
  cancelled: null,
};

const STATUS_BADGE: Record<OrderStatus, string> = {
  received: "bg-amber-500/15 text-amber-300 border-amber-500/30",
  preparing: "bg-[#FF5500]/15 text-[#FF5500] border-[#FF5500]/30",
  out_for_delivery: "bg-sky-500/15 text-sky-300 border-sky-500/30",
  delivered: "bg-emerald-500/15 text-emerald-300 border-emerald-500/30",
  cancelled: "bg-red-500/15 text-red-300 border-red-500/30",
};

export default function AdminPage() {
  const {
    categories,
    menuItems,
    settings,
    promoCodes,
    orders,
    authUser,
    loginAdmin,
    updateSettings,
    toggleItemAvailability,
    upsertMenuItem,
    upsertPromoCode,
    updateOrderStatus,
  } = useStore();

  const [activeTab, setActiveTab] = useState<AdminTab>("queue");
  const [adminEmail, setAdminEmail] = useState("");
  const [adminPassword, setAdminPassword] = useState("");
  const [adminError, setAdminError] = useState("");
  const [adminLoading, setAdminLoading] = useState(false);

  const handleAdminSignIn = async (e: FormEvent) => {
    e.preventDefault();
    setAdminError("");
    setAdminLoading(true);
    try {
      const res = await loginAdmin(adminEmail, adminPassword);
      if (!res.ok) {
        setAdminError(res.error ?? "Invalid admin credentials.");
      }
    } finally {
      setAdminLoading(false);
    }
  };

  // New/Edit Dish Form
  const [dishName, setDishName] = useState("");
  const [dishCategory, setDishCategory] = useState(categories[0]?.id ?? "cat-starters");
  const [dishPriceRs, setDishPriceRs] = useState("299");
  const [dishDietary, setDishDietary] = useState<DietaryType>("veg");
  const [dishDesc, setDishDesc] = useState("");
  const [dishImageUrl, setDishImageUrl] = useState("");
  const [dishModelUrl, setDishModelUrl] = useState("");

  // New Promo Form
  const [promoCodeInput, setPromoCodeInput] = useState("");
  const [promoType, setPromoType] = useState<"percent" | "flat">("percent");
  const [promoVal, setPromoVal] = useState("15");

  const handleAddDish = (e: FormEvent) => {
    e.preventDefault();
    if (!dishName.trim()) return;
    const pricePaise = Math.max(0, Math.round(Number(dishPriceRs) * 100));
    const newItem: MenuItem = {
      id: `item-${Date.now()}`,
      category_id: dishCategory,
      name: dishName.trim(),
      description: dishDesc.trim() || "Freshly prepared in our Delhi kitchen.",
      price_paise: pricePaise,
      image_url: dishImageUrl.trim() || null,
      model_url: dishModelUrl.trim() || null,
      dietary: dishDietary,
      is_spicy: false,
      is_available: true,
      is_featured: false,
      prep_time_minutes: 18,
      rating: 4.8,
      tags: ["New"],
      accentColor: "#FF5500",
      customization_groups: [],
      addons: [],
    };
    upsertMenuItem(newItem);
    setDishName("");
    setDishDesc("");
    setDishImageUrl("");
    setDishModelUrl("");
  };

  const [promoError, setPromoError] = useState("");

  const handleAddPromo = (e: FormEvent) => {
    e.preventDefault();
    setPromoError("");
    if (!promoCodeInput.trim()) return;
    const rawVal = Number(promoVal);
    if (!Number.isFinite(rawVal) || rawVal <= 0) {
      setPromoError("Enter a discount value greater than zero.");
      return;
    }
    if (promoType === "percent" && rawVal > 100) {
      setPromoError("Percentage discount cannot exceed 100%.");
      return;
    }
    upsertPromoCode({
      code: promoCodeInput.trim().toUpperCase(),
      discount_type: promoType,
      discount_value: promoType === "flat" ? rawVal * 100 : rawVal,
      min_order_paise: 29900,
      is_active: true,
    });
    setPromoCodeInput("");
  };

  if (authUser?.role !== "admin") {
    return (
      <div className="mx-auto flex min-h-[75vh] max-w-md items-center px-4 py-12">
        <div className="w-full rounded-3xl border border-white/10 bg-[#151519] p-6 shadow-2xl sm:p-8">
          <div className="mb-6 flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#FF5500] text-white">
              <ShieldCheck className="h-5 w-5" />
            </span>
            <div>
              <h1 className="font-display text-xl font-extrabold text-white">
                Staff Admin Sign In
              </h1>
              <p className="text-xs text-stone-400">
                Eats&amp;Treats Kitchen &amp; Store Operations
              </p>
            </div>
          </div>

          <form onSubmit={handleAdminSignIn} className="space-y-4">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-stone-300">
                Admin Email
              </label>
              <input
                type="email"
                required
                value={adminEmail}
                onChange={(e) => setAdminEmail(e.target.value)}
                placeholder="admin@eatsandtreats.in"
                className="w-full rounded-xl border border-white/15 bg-black/50 px-3.5 py-2.5 text-sm text-white placeholder:text-stone-500 focus:border-[#FF5500] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-stone-300">
                Password
              </label>
              <input
                type="password"
                required
                value={adminPassword}
                onChange={(e) => setAdminPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full rounded-xl border border-white/15 bg-black/50 px-3.5 py-2.5 text-sm text-white placeholder:text-stone-500 focus:border-[#FF5500] focus:outline-none"
              />
            </div>

            {adminError && (
              <p className="rounded-xl border border-red-500/30 bg-red-500/15 px-3 py-2 text-xs text-red-400">
                {adminError}
              </p>
            )}

            <button
              type="submit"
              disabled={adminLoading}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#FF5500] py-3 text-sm font-bold text-white shadow-[0_8px_24px_rgba(255,85,0,0.35)] transition hover:bg-[#ff6a1f] disabled:opacity-60"
            >
              <Lock className="h-4 w-4" />
              {adminLoading ? "Signing in..." : "Sign In to Admin"}
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-6">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-[#FF5500]">
            Eats&amp;Treats Operations
          </p>
          <h1 className="mt-1 font-display text-3xl font-extrabold text-white">
            Kitchen &amp; Store Admin
          </h1>
        </div>

        <div className="flex flex-wrap gap-2">
          {(
            [
              { id: "queue", label: "Live Order Queue", icon: Bell },
              { id: "menu", label: "Menu Manager", icon: Utensils },
              { id: "settings", label: "Store Settings", icon: Settings },
            ] as const
          ).map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold transition ${
                  active
                    ? "bg-[#FF5500] text-white"
                    : "border border-white/10 bg-[#151519] text-stone-300 hover:bg-white/10"
                }`}
              >
                <Icon className="h-4 w-4" />
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* TAB 1: LIVE ORDER QUEUE */}
      {activeTab === "queue" && (
        <div className="mt-8 space-y-4">
          {orders.map((order) => {
            const next = NEXT_STATUS[order.status];
            return (
              <div
                key={order.id}
                className="flex flex-col justify-between gap-4 rounded-2xl border border-white/10 bg-[#151519] p-5 md:flex-row md:items-center"
              >
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="font-mono text-sm font-bold text-[#FF5500]">
                      {order.order_number}
                    </span>
                    <span
                      className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold uppercase ${
                        STATUS_BADGE[order.status]
                      }`}
                    >
                      {order.status.replaceAll("_", " ")}
                    </span>
                    <span className="text-xs text-stone-400">
                      {order.fulfillment_type.toUpperCase()} •{" "}
                      {order.payment_method.toUpperCase()}
                    </span>
                  </div>
                  <p className="text-sm font-semibold text-white">
                    {order.customer_name} ({order.customer_phone}) —{" "}
                    {formatINR(order.total_paise)}
                  </p>
                  <p className="text-xs text-stone-400">
                    {order.items
                      .map((i) => `${i.quantity}× ${i.item.name}`)
                      .join(", ")}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  {next ? (
                    <button
                      type="button"
                      onClick={() => updateOrderStatus(order.id, next)}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-[#FF5500] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#ff6a1f]"
                    >
                      <Check className="h-4 w-4" />
                      Advance to {next.replaceAll("_", " ")}
                    </button>
                  ) : (
                    <span className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs font-semibold text-emerald-400">
                      Completed
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* TAB 2: MENU MANAGER */}
      {activeTab === "menu" && (
        <div className="mt-8 grid gap-8 lg:grid-cols-12">
          <form
            onSubmit={handleAddDish}
            className="space-y-4 rounded-3xl border border-white/10 bg-[#151519] p-6 lg:col-span-5"
          >
            <h2 className="flex items-center gap-2 font-display text-lg font-bold text-white">
              <Plus className="h-5 w-5 text-[#FF5500]" />
              Add New Dish
            </h2>

            <input
              type="text"
              required
              value={dishName}
              onChange={(e) => setDishName(e.target.value)}
              placeholder="Dish Name (e.g., Kashmiri Rogan Josh)"
              className="w-full rounded-xl border border-white/15 bg-black/50 px-3.5 py-2.5 text-sm text-white focus:border-[#FF5500] focus:outline-none"
            />

            <div className="grid grid-cols-2 gap-3">
              <select
                value={dishCategory}
                onChange={(e) => setDishCategory(e.target.value)}
                className="rounded-xl border border-white/15 bg-black/50 px-3 py-2.5 text-sm text-white focus:border-[#FF5500] focus:outline-none"
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>

              <input
                type="number"
                required
                min={1}
                value={dishPriceRs}
                onChange={(e) => setDishPriceRs(e.target.value)}
                placeholder="Price (INR)"
                className="rounded-xl border border-white/15 bg-black/50 px-3 py-2.5 text-sm text-white focus:border-[#FF5500] focus:outline-none"
              />
            </div>

            <select
              value={dishDietary}
              onChange={(e) => setDishDietary(e.target.value as DietaryType)}
              className="w-full rounded-xl border border-white/15 bg-black/50 px-3 py-2.5 text-sm text-white focus:border-[#FF5500] focus:outline-none"
            >
              <option value="veg">Veg</option>
              <option value="non-veg">Non-Veg</option>
              <option value="vegan">Vegan</option>
            </select>

            <textarea
              rows={2}
              value={dishDesc}
              onChange={(e) => setDishDesc(e.target.value)}
              placeholder="Short description..."
              className="w-full rounded-xl border border-white/15 bg-black/50 px-3.5 py-2 text-sm text-white focus:border-[#FF5500] focus:outline-none"
            />

            <input
              type="url"
              value={dishImageUrl}
              onChange={(e) => setDishImageUrl(e.target.value)}
              placeholder="Image URL (optional)"
              className="w-full rounded-xl border border-white/15 bg-black/50 px-3.5 py-2 text-xs text-white focus:border-[#FF5500] focus:outline-none"
            />

            <input
              type="url"
              value={dishModelUrl}
              onChange={(e) => setDishModelUrl(e.target.value)}
              placeholder="3D .glb Model URL (optional)"
              className="w-full rounded-xl border border-white/15 bg-black/50 px-3.5 py-2 text-xs text-white focus:border-[#FF5500] focus:outline-none"
            />

            <button
              type="submit"
              className="w-full rounded-xl bg-[#FF5500] py-3 text-sm font-bold text-white hover:bg-[#ff6a1f]"
            >
              Add to Live Menu
            </button>
          </form>

          <div className="space-y-3 lg:col-span-7">
            {menuItems.map((item) => (
              <div
                key={item.id}
                className="flex items-center justify-between gap-4 rounded-2xl border border-white/10 bg-[#151519] p-4"
              >
                <div>
                  <p className="font-semibold text-white">{item.name}</p>
                  <p className="text-xs text-stone-400">
                    {formatINR(item.price_paise)} • {item.dietary.toUpperCase()}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => toggleItemAvailability(item.id)}
                  className={`rounded-xl px-3.5 py-2 text-xs font-bold transition ${
                    item.is_available
                      ? "bg-emerald-500/15 text-emerald-300 border border-emerald-500/30"
                      : "bg-red-500/15 text-red-300 border border-red-500/30"
                  }`}
                >
                  {item.is_available ? "In Stock" : "Sold Out"}
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 3: STORE SETTINGS */}
      {activeTab === "settings" && (
        <div className="mt-8 grid gap-8 lg:grid-cols-2">
          <div className="space-y-5 rounded-3xl border border-white/10 bg-[#151519] p-6">
            <h2 className="flex items-center gap-2 font-display text-lg font-bold text-white">
              <Sliders className="h-5 w-5 text-[#FF5500]" />
              Kitchen &amp; Delivery Settings
            </h2>

            <div className="flex items-center justify-between rounded-2xl border border-white/10 bg-black/40 p-4">
              <div>
                <p className="text-sm font-bold text-white">Store Status</p>
                <p className="text-xs text-stone-400">
                  Controls whether customers can place new orders.
                </p>
              </div>
              <button
                type="button"
                onClick={() => updateSettings({ is_open: !settings.is_open })}
                className={`rounded-xl px-4 py-2 text-xs font-bold ${
                  settings.is_open
                    ? "bg-emerald-500 text-black"
                    : "bg-red-500 text-white"
                }`}
              >
                {settings.is_open ? "OPEN" : "CLOSED"}
              </button>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="mb-1 block text-xs font-semibold text-stone-400">
                  Est. Delivery (min)
                </label>
                <input
                  type="number"
                  value={settings.estimated_delivery_minutes}
                  onChange={(e) =>
                    updateSettings({
                      estimated_delivery_minutes: Number(e.target.value) || 30,
                    })
                  }
                  className="w-full rounded-xl border border-white/15 bg-black/50 px-3 py-2 text-sm text-white"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-stone-400">
                  Delivery Fee (₹)
                </label>
                <input
                  type="number"
                  value={Math.round(settings.delivery_fee_paise / 100)}
                  onChange={(e) =>
                    updateSettings({
                      delivery_fee_paise: Math.max(0, Number(e.target.value) * 100),
                    })
                  }
                  className="w-full rounded-xl border border-white/15 bg-black/50 px-3 py-2 text-sm text-white"
                />
              </div>
            </div>
          </div>

          <div className="space-y-4 rounded-3xl border border-white/10 bg-[#151519] p-6">
            <h2 className="font-display text-lg font-bold text-white">
              Promo Codes
            </h2>
            <form onSubmit={handleAddPromo} className="flex gap-2">
              <input
                type="text"
                value={promoCodeInput}
                onChange={(e) => setPromoCodeInput(e.target.value)}
                placeholder="CODE (e.g. FEST25)"
                className="flex-1 rounded-xl border border-white/15 bg-black/50 px-3 py-2 text-xs text-white"
              />
              <select
                value={promoType}
                onChange={(e) =>
                  setPromoType(e.target.value as "percent" | "flat")
                }
                className="rounded-xl border border-white/15 bg-black/50 px-2 py-2 text-xs text-white"
              >
                <option value="percent">% Off</option>
                <option value="flat">₹ Flat</option>
              </select>
              <input
                type="number"
                value={promoVal}
                onChange={(e) => setPromoVal(e.target.value)}
                className="w-16 rounded-xl border border-white/15 bg-black/50 px-2 py-2 text-xs text-white"
              />
              <button
                type="submit"
                className="rounded-xl bg-[#FF5500] px-4 py-2 text-xs font-bold text-white"
              >
                Add
              </button>
            </form>

            {promoError && (
              <p className="rounded-xl border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-300">
                {promoError}
              </p>
            )}

            <div className="space-y-2">
              {promoCodes.map((p) => (
                <div
                  key={p.code}
                  className="flex items-center justify-between rounded-xl border border-white/10 bg-black/40 px-4 py-2.5 text-xs"
                >
                  <span className="font-mono font-bold text-amber-300">
                    {p.code}
                  </span>
                  <span className="text-stone-300">
                    {p.discount_type === "percent"
                      ? `${p.discount_value}% off`
                      : `${formatINR(p.discount_value)} off`}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
