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
import {
  DEFAULT_STORE_SETTINGS,
  INITIAL_DEMO_ORDERS,
  INITIAL_PROMO_CODES,
  MOCK_CATEGORIES,
  MOCK_MENU_ITEMS,
} from "@/lib/mock-data";
import { createClient } from "@/lib/supabase/client";
import type {
  Category,
  MenuItem,
  OrderRecord,
  OrderStatus,
  PromoCode,
  StoreSettings,
} from "@/types/database";

const STORAGE_KEYS = {
  MENU: "eats_treats_menu_v4",
  SETTINGS: "eats_treats_settings_v1",
  PROMOS: "eats_treats_promos_v1",
  ORDERS: "eats_treats_orders_v1",
};

interface StoreContextValue {
  categories: Category[];
  menuItems: MenuItem[];
  settings: StoreSettings;
  promoCodes: PromoCode[];
  orders: OrderRecord[];
  isSupabaseLive: boolean;
  updateSettings: (patch: Partial<StoreSettings>) => void;
  toggleItemAvailability: (itemId: string) => void;
  upsertMenuItem: (item: MenuItem) => void;
  upsertPromoCode: (promo: PromoCode) => void;
  placeOrder: (order: Omit<OrderRecord, "id" | "order_number" | "created_at" | "status">) => OrderRecord;
  updateOrderStatus: (orderId: string, status: OrderStatus) => void;
  getOrderById: (idOrNumber: string) => OrderRecord | undefined;
}

const StoreContext = createContext<StoreContextValue | null>(null);

function playChime() {
  if (typeof window === "undefined") return;
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(660, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(880, ctx.currentTime + 0.14);
    gain.gain.setValueAtTime(0.08, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.4);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.4);
  } catch {
    // Ignore audio context restrictions before user gesture
  }
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const [categories] = useState<Category[]>(MOCK_CATEGORIES);
  const [menuItems, setMenuItems] = useState<MenuItem[]>(MOCK_MENU_ITEMS);
  const [settings, setSettings] = useState<StoreSettings>(DEFAULT_STORE_SETTINGS);
  const [promoCodes, setPromoCodes] = useState<PromoCode[]>(INITIAL_PROMO_CODES);
  const [orders, setOrders] = useState<OrderRecord[]>(INITIAL_DEMO_ORDERS);
  const [hydrated, setHydrated] = useState(false);

  const supabase = useMemo(() => createClient(), []);
  const isSupabaseLive = Boolean(supabase);

  useEffect(() => {
    try {
      const savedMenu = localStorage.getItem(STORAGE_KEYS.MENU);
      const savedSettings = localStorage.getItem(STORAGE_KEYS.SETTINGS);
      const savedPromos = localStorage.getItem(STORAGE_KEYS.PROMOS);
      const savedOrders = localStorage.getItem(STORAGE_KEYS.ORDERS);

      if (savedMenu) setMenuItems(JSON.parse(savedMenu) as MenuItem[]);
      if (savedSettings) setSettings(JSON.parse(savedSettings) as StoreSettings);
      if (savedPromos) setPromoCodes(JSON.parse(savedPromos) as PromoCode[]);
      if (savedOrders) setOrders(JSON.parse(savedOrders) as OrderRecord[]);
    } catch {
      // Fall back to default seed data
    } finally {
      setHydrated(true);
    }
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(STORAGE_KEYS.MENU, JSON.stringify(menuItems));
      localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(settings));
      localStorage.setItem(STORAGE_KEYS.PROMOS, JSON.stringify(promoCodes));
      localStorage.setItem(STORAGE_KEYS.ORDERS, JSON.stringify(orders));
    } catch {
      // Ignore storage quota errors
    }
  }, [hydrated, menuItems, settings, promoCodes, orders]);

  // Optional Supabase Realtime subscription when configured
  useEffect(() => {
    if (!supabase) return;
    const channel = supabase
      .channel("eats-treats-live")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "orders" },
        () => {
          // Placeholder hook for live Supabase order sync
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [supabase]);

  const updateSettings = useCallback((patch: Partial<StoreSettings>) => {
    setSettings((prev) => ({ ...prev, ...patch }));
  }, []);

  const toggleItemAvailability = useCallback((itemId: string) => {
    setMenuItems((prev) =>
      prev.map((item) =>
        item.id === itemId ? { ...item, is_available: !item.is_available } : item
      )
    );
  }, []);

  const upsertMenuItem = useCallback((nextItem: MenuItem) => {
    setMenuItems((prev) => {
      const exists = prev.some((i) => i.id === nextItem.id);
      if (exists) {
        return prev.map((i) => (i.id === nextItem.id ? nextItem : i));
      }
      return [nextItem, ...prev];
    });
  }, []);

  const upsertPromoCode = useCallback((promo: PromoCode) => {
    setPromoCodes((prev) => {
      const normalized = { ...promo, code: promo.code.trim().toUpperCase() };
      const exists = prev.some((p) => p.code === normalized.code);
      if (exists) {
        return prev.map((p) => (p.code === normalized.code ? normalized : p));
      }
      return [normalized, ...prev];
    });
  }, []);

  const placeOrder = useCallback(
    (
      payload: Omit<OrderRecord, "id" | "order_number" | "created_at" | "status">
    ): OrderRecord => {
      const randomNum = Math.floor(1000 + Math.random() * 9000);
      const newOrder: OrderRecord = {
        ...payload,
        id: `ord-${Date.now()}`,
        order_number: `ET-${randomNum}`,
        status: "received",
        created_at: new Date().toISOString(),
      };
      setOrders((prev) => [newOrder, ...prev]);
      playChime();
      return newOrder;
    },
    []
  );

  const updateOrderStatus = useCallback((orderId: string, status: OrderStatus) => {
    setOrders((prev) =>
      prev.map((ord) => (ord.id === orderId ? { ...ord, status } : ord))
    );
  }, []);

  const getOrderById = useCallback(
    (idOrNumber: string) => {
      return orders.find(
        (o) => o.id === idOrNumber || o.order_number === idOrNumber
      );
    },
    [orders]
  );

  const value = useMemo(
    () => ({
      categories,
      menuItems,
      settings,
      promoCodes,
      orders,
      isSupabaseLive,
      updateSettings,
      toggleItemAvailability,
      upsertMenuItem,
      upsertPromoCode,
      placeOrder,
      updateOrderStatus,
      getOrderById,
    }),
    [
      categories,
      menuItems,
      settings,
      promoCodes,
      orders,
      isSupabaseLive,
      updateSettings,
      toggleItemAvailability,
      upsertMenuItem,
      upsertPromoCode,
      placeOrder,
      updateOrderStatus,
      getOrderById,
    ]
  );

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) {
    throw new Error("useStore must be used within a StoreProvider");
  }
  return ctx;
}

