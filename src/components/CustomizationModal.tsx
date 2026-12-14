"use client";

import { useEffect, useMemo, useState } from "react";
import { Minus, Plus, X } from "lucide-react";
import type { AddonOption, MenuItem, SelectedOption } from "@/types/database";
import { formatINR } from "@/lib/mock-data";

interface CustomizationModalProps {
  item: MenuItem | null;
  onClose: () => void;
  onConfirm: (payload: {
    item: MenuItem;
    quantity: number;
    selectedOptions: SelectedOption[];
    selectedAddons: AddonOption[];
    specialInstructions: string;
  }) => void;
}

export function CustomizationModal({
  item,
  onClose,
  onConfirm,
}: CustomizationModalProps) {
  const [selectedByGroup, setSelectedByGroup] = useState<Record<string, string>>({});
  const [selectedAddonIds, setSelectedAddonIds] = useState<string[]>([]);
  const [quantity, setQuantity] = useState(1);
  const [notes, setNotes] = useState("");

  useEffect(() => {
    if (!item) return;
    const defaults: Record<string, string> = {};
    item.customization_groups.forEach((group) => {
      if (group.required && group.choices.length > 0) {
        defaults[group.id] = group.choices[0].id;
      }
    });
    setSelectedByGroup(defaults);
    setSelectedAddonIds([]);
    setQuantity(1);
    setNotes("");
  }, [item]);

  const selectedOptions = useMemo<SelectedOption[]>(() => {
    if (!item) return [];
    const list: SelectedOption[] = [];
    item.customization_groups.forEach((group) => {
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
    });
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
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 p-0 backdrop-blur-sm sm:items-center sm:p-4">
      <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-t-3xl border border-white/15 bg-[#16161A] p-6 text-white shadow-2xl sm:rounded-3xl">
        <div className="flex items-start justify-between gap-4 border-b border-white/10 pb-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-[#FF5500]">
              Customize Your Dish
            </p>
            <h3 className="mt-1 font-display text-2xl font-bold text-white">
              {item.name}
            </h3>
            <p className="mt-1 text-xs text-stone-400">{item.description}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full border border-white/10 p-2 text-stone-400 transition hover:bg-white/10 hover:text-white"
            aria-label="Close modal"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-5 space-y-6">
          {item.customization_groups.map((group) => (
            <div key={group.id}>
              <div className="mb-2.5 flex items-center justify-between">
                <span className="text-sm font-bold text-white">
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
                          ? "border-[#FF5500] bg-[#FF5500]/15 text-white"
                          : "border-white/10 bg-white/[0.03] text-stone-300 hover:border-white/25"
                      }`}
                    >
                      <span className="font-medium">{choice.label}</span>
                      <span className="text-xs font-semibold text-amber-400">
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
                <span className="text-sm font-bold text-white">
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
                          ? "border-amber-500 bg-amber-500/15 text-white"
                          : "border-white/10 bg-white/[0.03] text-stone-300 hover:border-white/25"
                      }`}
                    >
                      <span className="font-medium">{addon.label}</span>
                      <span className="text-xs font-semibold text-amber-400">
                        +{formatINR(addon.pricePaise)}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <div>
            <label className="mb-2 block text-sm font-bold text-white">
              Special Kitchen Instructions
            </label>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={2}
              placeholder="e.g., Less oil, extra roasted cumin, no onions..."
              className="w-full rounded-xl border border-white/15 bg-black/40 px-3.5 py-2.5 text-sm text-white placeholder:text-stone-500 focus:border-[#FF5500] focus:outline-none"
            />
          </div>
        </div>

        <div className="mt-6 flex items-center justify-between gap-4 border-t border-white/10 pt-5">
          <div className="flex items-center gap-3 rounded-xl border border-white/15 bg-black/40 px-3 py-2">
            <button
              type="button"
              onClick={() => setQuantity((q) => Math.max(1, q - 1))}
              className="text-stone-300 hover:text-white"
              aria-label="Decrease quantity"
            >
              <Minus className="h-4 w-4" />
            </button>
            <span className="min-w-5 text-center text-sm font-bold">
              {quantity}
            </span>
            <button
              type="button"
              onClick={() => setQuantity((q) => q + 1)}
              className="text-stone-300 hover:text-white"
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
            className="flex-1 rounded-xl bg-[#FF5500] px-5 py-3 text-sm font-bold text-white shadow-[0_8px_24px_rgba(255,85,0,0.4)] transition hover:bg-[#ff6a1f]"
          >
            Add to Cart • {formatINR(unitPricePaise * quantity)}
          </button>
        </div>
      </div>
    </div>
  );
}

