"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { useStore } from "@/context/StoreContext";
import type {
  AddonOption,
  CartItem,
  FulfillmentType,
  MenuItem,
  SelectedOption,
} from "@/types/database";

interface AddItemPayload {
  item: MenuItem;
  quantity?: number;
  selectedOptions?: SelectedOption[];
  selectedAddons?: AddonOption[];
  specialInstructions?: string;
}

interface CartContextValue {
  items: CartItem[];
  totalItems: number;
  subtotalPaise: number;
  discountPaise: number;
  deliveryFeePaise: number;
  taxPaise: number;
  totalPaise: number;
  appliedPromoCode: string | null;
  promoError: string | null;
  fulfillmentType: FulfillmentType;
  isCartOpen: boolean;
  openCart: () => void;
  closeCart: () => void;
  setFulfillmentType: (type: FulfillmentType) => void;
  applyPromoCode: (code: string) => boolean;
  removePromoCode: () => void;
  addItem: (payload: AddItemPayload | MenuItem) => void;
  updateQuantity: (cartItemId: string, quantity: number) => void;
  removeItem: (cartItemId: string) => void;
  clearCart: () => void;
}

const CartContext = createContext<CartContextValue | null>(null);

function computeUnitPrice(
  item: MenuItem,
  options: SelectedOption[],
  addons: AddonOption[]
): number {
  const optionsDelta = options.reduce((sum, o) => sum + o.priceDeltaPaise, 0);
  const addonsDelta = addons.reduce((sum, a) => sum + a.pricePaise, 0);
  return item.price_paise + optionsDelta + addonsDelta;
}

const CART_STORAGE_KEY = "eats_treats_cart_v1";
const CART_MAX_AGE_MS = 24 * 60 * 60 * 1000; // 24h — avoid rehydrating stale prices/promos

export function CartProvider({ children }: { children: ReactNode }) {
  const { settings, promoCodes } = useStore();
  const [items, setItems] = useState<CartItem[]>([]);
  const [hydrated, setHydrated] = useState(false);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [fulfillmentType, setFulfillmentType] = useState<FulfillmentType>("delivery");
  const [appliedPromoCode, setAppliedPromoCode] = useState<string | null>(null);
  const [promoError, setPromoError] = useState<string | null>(null);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(CART_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as {
          items?: CartItem[];
          fulfillmentType?: FulfillmentType;
          appliedPromoCode?: string | null;
          savedAt?: number;
        };
        const isStale =
          typeof parsed.savedAt === "number" &&
          Date.now() - parsed.savedAt > CART_MAX_AGE_MS;
        if (isStale) {
          localStorage.removeItem(CART_STORAGE_KEY);
        } else {
          if (Array.isArray(parsed.items)) setItems(parsed.items);
          if (parsed.fulfillmentType) setFulfillmentType(parsed.fulfillmentType);
          if (parsed.appliedPromoCode) setAppliedPromoCode(parsed.appliedPromoCode);
        }
      }
    } catch {
      // Ignore malformed storage
    } finally {
      setHydrated(true);
    }
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(
        CART_STORAGE_KEY,
        JSON.stringify({
          items,
          fulfillmentType,
          appliedPromoCode,
          savedAt: Date.now(),
        })
      );
    } catch {
      // Ignore storage quota errors
    }
  }, [hydrated, items, fulfillmentType, appliedPromoCode]);

  const openCart = useCallback(() => setIsCartOpen(true), []);
  const closeCart = useCallback(() => setIsCartOpen(false), []);

  const addItem = useCallback((rawPayload: AddItemPayload | MenuItem) => {
    const payload: AddItemPayload =
      "item" in rawPayload ? rawPayload : { item: rawPayload };

    const selectedOptions =
      payload.selectedOptions ??
      payload.item.customization_groups
        .filter((g) => g.required && g.choices.length > 0)
        .map((g) => ({
          groupId: g.id,
          groupTitle: g.title,
          choiceId: g.choices[0].id,
          choiceLabel: g.choices[0].label,
          priceDeltaPaise: g.choices[0].priceDeltaPaise,
        }));

    const selectedAddons = payload.selectedAddons ?? [];
    const qty = payload.quantity ?? 1;
    const unitPricePaise = computeUnitPrice(
      payload.item,
      selectedOptions,
      selectedAddons
    );

    const signature = JSON.stringify({
      id: payload.item.id,
      opts: selectedOptions.map((o) => o.choiceId).sort(),
      adds: selectedAddons.map((a) => a.id).sort(),
      notes: payload.specialInstructions?.trim() || "",
    });

    setItems((prev) => {
      const existing = prev.find((entry) => entry.cartItemId === signature);
      if (existing) {
        return prev.map((entry) =>
          entry.cartItemId === signature
            ? { ...entry, quantity: entry.quantity + qty }
            : entry
        );
      }
      return [
        ...prev,
        {
          cartItemId: signature,
          item: payload.item,
          quantity: qty,
          selectedOptions,
          selectedAddons,
          specialInstructions: payload.specialInstructions?.trim() || undefined,
          unitPricePaise,
        },
      ];
    });
  }, []);

  const updateQuantity = useCallback((cartItemId: string, quantity: number) => {
    if (quantity <= 0) {
      setItems((prev) => prev.filter((entry) => entry.cartItemId !== cartItemId));
      return;
    }
    setItems((prev) =>
      prev.map((entry) =>
        entry.cartItemId === cartItemId ? { ...entry, quantity } : entry
      )
    );
  }, []);

  const removeItem = useCallback((cartItemId: string) => {
    setItems((prev) => prev.filter((entry) => entry.cartItemId !== cartItemId));
  }, []);

  const clearCart = useCallback(() => {
    setItems([]);
    setAppliedPromoCode(null);
    setPromoError(null);
  }, []);

  const subtotalPaise = useMemo(
    () =>
      items.reduce(
        (sum, entry) => sum + entry.unitPricePaise * entry.quantity,
        0
      ),
    [items]
  );

  const applyPromoCode = useCallback(
    (rawCode: string): boolean => {
      const code = rawCode.trim().toUpperCase();
      if (!code) {
        setPromoError("Enter a promo code.");
        return false;
      }
      const match = promoCodes.find((p) => p.code === code && p.is_active);
      if (!match) {
        setPromoError("Invalid or expired promo code.");
        return false;
      }
      if (subtotalPaise < match.min_order_paise) {
        setPromoError(
          `Minimum order of ₹${Math.round(match.min_order_paise / 100)} required.`
        );
        return false;
      }
      setAppliedPromoCode(match.code);
      setPromoError(null);
      return true;
    },
    [promoCodes, subtotalPaise]
  );

  const removePromoCode = useCallback(() => {
    setAppliedPromoCode(null);
    setPromoError(null);
  }, []);

  const discountPaise = useMemo(() => {
    if (!appliedPromoCode) return 0;
    const promo = promoCodes.find(
      (p) => p.code === appliedPromoCode && p.is_active
    );
    if (!promo || subtotalPaise < promo.min_order_paise) return 0;
    if (promo.discount_type === "percent") {
      return Math.round((subtotalPaise * promo.discount_value) / 100);
    }
    return Math.min(promo.discount_value, subtotalPaise);
  }, [appliedPromoCode, promoCodes, subtotalPaise]);

  const deliveryFeePaise = useMemo(() => {
    if (items.length === 0 || fulfillmentType === "pickup") return 0;
    return settings.delivery_fee_paise;
  }, [items.length, fulfillmentType, settings.delivery_fee_paise]);

  const taxPaise = useMemo(() => {
    const taxable = Math.max(0, subtotalPaise - discountPaise);
    return Math.round((taxable * settings.tax_percent) / 100);
  }, [subtotalPaise, discountPaise, settings.tax_percent]);

  const totalPaise = useMemo(
    () =>
      Math.max(0, subtotalPaise - discountPaise) + deliveryFeePaise + taxPaise,
    [subtotalPaise, discountPaise, deliveryFeePaise, taxPaise]
  );

  const totalItems = useMemo(
    () => items.reduce((sum, entry) => sum + entry.quantity, 0),
    [items]
  );

  const value = useMemo(
    () => ({
      items,
      totalItems,
      subtotalPaise,
      discountPaise,
      deliveryFeePaise,
      taxPaise,
      totalPaise,
      appliedPromoCode,
      promoError,
      fulfillmentType,
      isCartOpen,
      openCart,
      closeCart,
      setFulfillmentType,
      applyPromoCode,
      removePromoCode,
      addItem,
      updateQuantity,
      removeItem,
      clearCart,
    }),
    [
      items,
      totalItems,
      subtotalPaise,
      discountPaise,
      deliveryFeePaise,
      taxPaise,
      totalPaise,
      appliedPromoCode,
      promoError,
      fulfillmentType,
      isCartOpen,
      openCart,
      closeCart,
      applyPromoCode,
      removePromoCode,
      addItem,
      updateQuantity,
      removeItem,
      clearCart,
    ]
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) {
    throw new Error("useCart must be used within a CartProvider");
  }
  return ctx;
}
