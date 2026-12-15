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
  AUTH: "eats_treats_auth_v1",
};

export interface AuthUser {
  email: string;
  name: string;
  role: "customer" | "admin";
}

interface StoreContextValue {
  categories: Category[];
  menuItems: MenuItem[];
  settings: StoreSettings;
  promoCodes: PromoCode[];
  orders: OrderRecord[];
  authUser: AuthUser | null;
  isSupabaseLive: boolean;
  loginUser: (email: string, password: string, name?: string) => Promise<{ ok: boolean; error?: string }>;
  loginAdmin: (email: string, password: string) => Promise<{ ok: boolean; error?: string }>;
  logout: () => Promise<void>;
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
  const [authUser, setAuthUser] = useState<AuthUser | null>(null);
  const [hydrated, setHydrated] = useState(false);

  const supabase = useMemo(() => createClient(), []);
  const isSupabaseLive = Boolean(supabase);

  useEffect(() => {
    try {
      const savedMenu = localStorage.getItem(STORAGE_KEYS.MENU);
      const savedSettings = localStorage.getItem(STORAGE_KEYS.SETTINGS);
      const savedPromos = localStorage.getItem(STORAGE_KEYS.PROMOS);
      const savedOrders = localStorage.getItem(STORAGE_KEYS.ORDERS);
      const savedAuth = localStorage.getItem(STORAGE_KEYS.AUTH);

      if (savedMenu) setMenuItems(JSON.parse(savedMenu) as MenuItem[]);
      if (savedSettings) setSettings(JSON.parse(savedSettings) as StoreSettings);
      if (savedPromos) setPromoCodes(JSON.parse(savedPromos) as PromoCode[]);
      if (savedOrders) setOrders(JSON.parse(savedOrders) as OrderRecord[]);
      if (savedAuth) setAuthUser(JSON.parse(savedAuth) as AuthUser);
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
      if (authUser) {
        localStorage.setItem(STORAGE_KEYS.AUTH, JSON.stringify(authUser));
      } else {
        localStorage.removeItem(STORAGE_KEYS.AUTH);
      }
    } catch {
      // Ignore storage quota errors
    }
  }, [hydrated, menuItems, settings, promoCodes, orders, authUser]);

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

  const loginUser = useCallback(
    async (
      email: string,
      password: string,
      name?: string
    ): Promise<{ ok: boolean; error?: string }> => {
      const cleanEmail = email.trim().toLowerCase();
      if (!cleanEmail || !password.trim()) {
        return { ok: false, error: "Email and password are required." };
      }
      if (supabase) {
        const { data, error } = await supabase.auth.signInWithPassword({
          email: cleanEmail,
          password,
        });
        if (error) {
          return { ok: false, error: error.message };
        }
        setAuthUser({
          email: data.user?.email ?? cleanEmail,
          name: name?.trim() || cleanEmail.split("@")[0],
          role: "customer",
        });
        return { ok: true };
      }
      setAuthUser({
        email: cleanEmail,
        name: name?.trim() || cleanEmail.split("@")[0],
        role: "customer",
      });
      return { ok: true };
    },
    [supabase]
  );

  const loginAdmin = useCallback(
    async (
      email: string,
      password: string
    ): Promise<{ ok: boolean; error?: string }> => {
      const cleanEmail = email.trim().toLowerCase();
      if (
        cleanEmail === "admin@eatsandtreats.in" &&
        password === "admin123"
      ) {
        setAuthUser({
          email: cleanEmail,
          name: "Kitchen Admin",
          role: "admin",
        });
        return { ok: true };
      }
      if (supabase) {
        const { data, error } = await supabase.auth.signInWithPassword({
          email: cleanEmail,
          password,
        });
        if (error) return { ok: false, error: error.message };
        setAuthUser({
          email: data.user?.email ?? cleanEmail,
          name: "Kitchen Admin",
          role: "admin",
        });
        return { ok: true };
      }
      return {
        ok: false,
        error: "Invalid admin credentials. Demo: admin@eatsandtreats.in / admin123",
      };
    },
    [supabase]
  );

  const logout = useCallback(async () => {
    if (supabase) {
      await supabase.auth.signOut().catch(() => {});
    }
    setAuthUser(null);
  }, [supabase]);

  const value = useMemo(
    () => ({
      categories,
      menuItems,
      settings,
      promoCodes,
      orders,
      authUser,
      isSupabaseLive,
      loginUser,
      loginAdmin,
      logout,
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
      authUser,
      isSupabaseLive,
      loginUser,
      loginAdmin,
      logout,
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

