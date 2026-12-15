"use client";

import { useEffect, useMemo, useState } from "react";
import { Check, Minus, Plus, X } from "lucide-react";
import { useTheme } from "@/context/ThemeContext";
import type {
  AddonOption,
  MenuItem,
  SelectedOption,
} from "@/types/database";
import { formatINR } from "@/lib/mock-data";

interface CustomizationModalProps {
  item: MenuItem | null;
  onClose: () => void;
  onConfirm: (payload: {
    item: MenuItem;
    quantity: number;
    selectedOptions: SelectedOption[];
    selectedAddons: AddonOption[];
    specialInstructions?: string;
  }) => void;
}

export function CustomizationModal({
  item,
  onClose,
  onConfirm,
}: CustomizationModalProps) {
  const { theme } = useTheme();
  const isLight = theme === "light";
  const [selectedByGroup, setSelectedByGroup] = useState<
    Record<string, string>
  >({});
  const [selectedAddonIds, setSelectedAddonIds] = useState<string[]>([]);
  const [notes, setNotes] = useState("");
  const [quantity, setQuantity] = useState(1);

  useEffect(() => {
    if (!item) return;
    const defaults: Record<string, string> = {};
    item.customization_groups.forEach((group) => {
      if (group.choices.length > 0) {
        defaults[group.id] = group.choices[0].id;
      }
    });
    setSelectedByGroup(defaults);
    setSelectedAddonIds([]);
    setNotes("");
    setQuantity(1);
  }, [item]);

  useEffect(() => {
    if (!item) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [item]);

  const selectedOptions = useMemo<SelectedOption[]>(() => {
    if (!item) return [];
    const list: SelectedOption[] = [];
    for (const group of item.customization_groups) {
      const choiceId = selectedByGroup[group.id];
      const choice = group.choices.find((c) => c.id === choiceId);
      if (choice) {
        list.push({
          groupId: group.id,
          groupTitle: group.title,
          choiceId: choice.id,
          choiceLabel: choice.label,
          priceDeltaPaise: choice.priceDeltaPaise,
        });
      }
    }
    return list;
  }, [item, selectedByGroup]);

  const selectedAddons = useMemo<AddonOption[]>(() => {
    if (!item) return [];
    return item.addons.filter((a) => selectedAddonIds.includes(a.id));
  }, [item, selectedAddonIds]);

  const unitPricePaise = useMemo(() => {
    if (!item) return 0;
    const optDelta = selectedOptions.reduce((s, o) => s + o.priceDeltaPaise, 0);
    const addonDelta = selectedAddons.reduce((s, a) => s + a.pricePaise, 0);
    return item.price_paise + optDelta + addonDelta;
  }, [item, selectedOptions, selectedAddons]);

  if (!item) return null;

  const toggleAddon = (id: string) => {
    setSelectedAddonIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center overscroll-contain bg-black/75 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      data-lenis-prevent
    >
      <div
        className={`flex max-h-[88vh] w-full max-w-lg flex-col overflow-hidden rounded-t-3xl border shadow-2xl sm:rounded-3xl ${
          isLight
            ? "border-stone-200 bg-white text-stone-900"
            : "border-white/15 bg-[#16161A] text-white"
        }`}
        data-lenis-prevent
      >
        {/* Sticky Header */}
        <div
          className={`flex items-center justify-between gap-3 border-b px-6 py-4 ${
            isLight ? "border-stone-200" : "border-white/10"
          }`}
        >
          <div className="flex items-center gap-3.5 min-w-0">
            {item.image_url && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={item.image_url}
                alt={item.name}
                className="h-14 w-14 shrink-0 rounded-2xl object-cover border border-white/10"
              />
            )}
            <div className="min-w-0">
              <h3
                className={`truncate font-display text-lg font-bold sm:text-xl ${
                  isLight ? "text-stone-900" : "text-white"
                }`}
              >
                {item.name}
              </h3>
              <p className="mt-0.5 text-xs font-semibold text-[#FF5500] tabular-nums">
                Base {formatINR(item.price_paise)} • ~{item.prep_time_minutes}m
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="shrink-0 rounded-full border border-white/10 p-2 text-stone-400 transition hover:bg-white/10 hover:text-white"
            aria-label="Close modal"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div
          className="flex-1 space-y-6 overflow-y-auto overscroll-contain px-6 py-5"
          data-lenis-prevent
        >
          <p className="text-xs leading-relaxed text-stone-400">
            {item.description}
          </p>

          {item.customization_groups.map((group) => (
            <div key={group.id}>
              <div className="mb-2.5 flex items-center justify-between">
                <span
                  className={`text-sm font-bold ${
                    isLight ? "text-stone-900" : "text-white"
                  }`}
                >
                  {group.title}
                </span>
                {group.required && (
                  <span className="rounded-full bg-[#FF5500]/15 px-2.5 py-0.5 text-[11px] font-semibold text-[#FF5500]">
                    Required
                  </span>
                )}
              </div>
              <div className="space-y-2">
                {group.choices.map((choice) => {
                  const active = selectedByGroup[group.id] === choice.id;
                  return (
                    <button
                      key={choice.id}
                      type="button"
                      onClick={() =>
                        setSelectedByGroup((prev) => ({
                          ...prev,
                          [group.id]: choice.id,
                        }))
                      }
                      className={`flex w-full items-center justify-between rounded-xl border px-4 py-3 text-left text-sm transition ${
                        active
                          ? isLight
                            ? "border-[#FF5500] bg-orange-50 text-stone-900"
                            : "border-[#FF5500] bg-[#FF5500]/15 text-white"
                          : isLight
                          ? "border-stone-200 bg-stone-50 text-stone-800 hover:border-stone-300"
                          : "border-white/10 bg-white/5 text-stone-300 hover:border-white/25"
                      }`}
                    >
                      <span className="flex items-center gap-3">
                        <span
                          className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full border ${
                            active
                              ? "border-[#FF5500]"
                              : "border-stone-500"
                          }`}
                        >
                          {active && (
                            <span className="h-2 w-2 rounded-full bg-[#FF5500]" />
                          )}
                        </span>
                        <span className="font-medium">{choice.label}</span>
                      </span>
                      <span className="text-xs font-semibold tabular-nums text-amber-500">
                        {choice.priceDeltaPaise > 0
                          ? `+${formatINR(choice.priceDeltaPaise)}`
                          : "Included"}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}

          {item.addons.length > 0 && (
            <div>
              <div className="mb-2.5 flex items-center justify-between">
                <span
                  className={`text-sm font-bold ${
                    isLight ? "text-stone-900" : "text-white"
                  }`}
                >
                  Optional Add-ons
                </span>
                <span className="text-xs text-stone-400">Select any</span>
              </div>
              <div className="space-y-2">
                {item.addons.map((addon) => {
                  const checked = selectedAddonIds.includes(addon.id);
                  return (
                    <button
                      key={addon.id}
                      type="button"
                      onClick={() => toggleAddon(addon.id)}
                      className={`flex w-full items-center justify-between rounded-xl border px-4 py-3 text-left text-sm transition ${
                        checked
                          ? isLight
                            ? "border-[#FF5500] bg-orange-50 text-stone-900"
                            : "border-[#FF5500] bg-[#FF5500]/15 text-white"
                          : isLight
                          ? "border-stone-200 bg-stone-50 text-stone-800 hover:border-stone-300"
                          : "border-white/10 bg-white/5 text-stone-300 hover:border-white/25"
                      }`}
                    >
                      <span className="flex items-center gap-3">
                        <span
                          className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
                            checked
                              ? "border-[#FF5500] bg-[#FF5500] text-white"
                              : "border-stone-500"
                          }`}
                        >
                          {checked && <Check className="h-3 w-3" />}
                        </span>
                        <span className="font-medium">{addon.label}</span>
                      </span>
                      <span className="text-xs font-semibold tabular-nums text-amber-500">
                        +{formatINR(addon.pricePaise)}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <div>
            <label
              htmlFor="special-instructions"
              className={`mb-2 block text-sm font-bold ${
                isLight ? "text-stone-900" : "text-white"
              }`}
            >
              Special Kitchen Instructions
            </label>
            <textarea
              id="special-instructions"
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g., Less oil, extra roasted cumin, no onions..."
              className={`w-full rounded-xl border px-3.5 py-2.5 text-sm focus:border-[#FF5500] focus:outline-none ${
                isLight
                  ? "border-stone-200 bg-stone-50 text-stone-900 placeholder:text-stone-400"
                  : "border-white/10 bg-black/40 text-white placeholder:text-stone-500"
              }`}
            />
          </div>
        </div>

        {/* Sticky Footer */}
        <div
          className={`flex items-center justify-between gap-4 border-t px-6 py-4 ${
            isLight
              ? "border-stone-200 bg-stone-50"
              : "border-white/10 bg-[#101013]"
          }`}
        >
          <div
            className={`flex items-center gap-3 rounded-xl border px-3 py-2 ${
              isLight
                ? "border-stone-300 bg-white"
                : "border-white/15 bg-black/40"
            }`}
          >
            <button
              type="button"
              onClick={() => setQuantity((q) => Math.max(1, q - 1))}
              className={isLight ? "text-stone-700 hover:text-stone-900" : "text-stone-300 hover:text-white"}
              aria-label="Decrease quantity"
            >
              <Minus className="h-4 w-4" />
            </button>
            <span
              className={`min-w-5 text-center text-sm font-bold tabular-nums ${
                isLight ? "text-stone-900" : "text-white"
              }`}
            >
              {quantity}
            </span>
            <button
              type="button"
              onClick={() => setQuantity((q) => q + 1)}
              className={isLight ? "text-stone-700 hover:text-stone-900" : "text-stone-300 hover:text-white"}
              aria-label="Increase quantity"
            >
              <Plus className="h-4 w-4" />
            </button>
          </div>

          <button
            type="button"
            onClick={() => {
              onConfirm({
                item,
                quantity,
                selectedOptions,
                selectedAddons,
                specialInstructions: notes,
              });
              onClose();
            }}
            className="flex-1 rounded-xl bg-[#FF5500] px-5 py-3 text-sm font-bold text-white shadow-[0_8px_24px_rgba(255,85,0,0.4)] transition hover:bg-[#ff6a1f] active:translate-y-0.5 tabular-nums"
          >
            Add to Cart • {formatINR(unitPricePaise * quantity)}
          </button>
        </div>
      </div>
    </div>
  );
}
