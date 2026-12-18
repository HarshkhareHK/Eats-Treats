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
  id?: string;
  email: string;
  name: string;
  phone?: string;
  address?: string;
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
  registerUser: (payload: {
    name: string;
    email: string;
    phone: string;
    password: string;
    address?: string;
  }) => Promise<{ ok: boolean; error?: string }>;
  loginAdmin: (email: string, password: string) => Promise<{ ok: boolean; error?: string }>;
  logout: () => Promise<void>;
  updateSettings: (patch: Partial<StoreSettings>) => void;
  toggleItemAvailability: (itemId: string) => void;
  upsertMenuItem: (item: MenuItem) => void;
  upsertPromoCode: (promo: PromoCode) => void;
  placeOrder: (
    order: Omit<OrderRecord, "id" | "order_number" | "created_at" | "status"> & {
      id?: string;
      order_number?: string;
    }
  ) => OrderRecord;
  upsertOrderInState: (order: OrderRecord) => void;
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
  const [categories, setCategories] = useState<Category[]>(MOCK_CATEGORIES);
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

  const refreshOrdersFromSupabase = useCallback(async () => {
    if (!supabase) return;
    const { data, error } = await supabase
      .from("orders")
      .select("*, order_items(*)")
      .order("created_at", { ascending: false })
      .limit(50);

    if (error || !data) return;

    const mapped: OrderRecord[] = data.map((row: Record<string, unknown>) => {
      const rawItems = Array.isArray(row.order_items)
        ? (row.order_items as Record<string, unknown>[])
        : [];
      return {
        id: String(row.id),
        order_number: String(row.order_number),
        user_id: (row.user_id as string | null) ?? null,
        status: (row.status as OrderStatus) ?? "received",
        fulfillment_type: (row.fulfillment_type as OrderRecord["fulfillment_type"]) ?? "delivery",
        scheduled_slot: (row.scheduled_slot as string) ?? "ASAP (30 min)",
        payment_method: (row.payment_method as OrderRecord["payment_method"]) ?? "gpay",
        payment_status: (row.payment_status as OrderRecord["payment_status"]) ?? "pending",
        razorpay_order_id: (row.razorpay_order_id as string | null) ?? null,
        razorpay_payment_id: (row.razorpay_payment_id as string | null) ?? null,
        subtotal_paise: Number(row.subtotal_paise ?? 0),
        discount_paise: Number(row.discount_paise ?? 0),
        delivery_fee_paise: Number(row.delivery_fee_paise ?? 0),
        tax_paise: Number(row.tax_paise ?? 0),
        total_paise: Number(row.total_paise ?? 0),
        promo_code: (row.promo_code as string | null) ?? null,
        customer_name: String(row.customer_name ?? ""),
        customer_phone: String(row.customer_phone ?? ""),
        customer_email: (row.customer_email as string | undefined) ?? undefined,
        delivery_address: (row.delivery_address as string | undefined) ?? undefined,
        notes: (row.notes as string | undefined) ?? undefined,
        created_at: String(row.created_at ?? new Date().toISOString()),
        items: rawItems.map((oi) => ({
          cartItemId: String(oi.id),
          quantity: Number(oi.quantity ?? 1),
          unitPricePaise: Number(oi.unit_price_paise ?? 0),
          selectedOptions: Array.isArray(oi.selected_options) ? oi.selected_options : [],
          selectedAddons: Array.isArray(oi.selected_addons) ? oi.selected_addons : [],
          specialInstructions: (oi.special_instructions as string | undefined) ?? undefined,
          item: {
            id: String(oi.menu_item_id ?? oi.id),
            category_id: "mains",
            name: String(oi.name_snapshot ?? "Dish"),
            description: "",
            price_paise: Number(oi.unit_price_paise ?? 0),
            image_url: null,
            dietary: "veg",
            is_spicy: false,
            is_available: true,
            is_featured: false,
            prep_time_minutes: 20,
            rating: 4.8,
            tags: [],
            customization_groups: [],
            addons: [],
          },
        })),
      };
    });

    if (mapped.length > 0) {
      setOrders((prev) => {
        const mappedIds = new Set(mapped.map((o) => o.id));
        const cutoff = Date.now() - 30_000;
        const recentLocal = prev.filter(
          (o) => !mappedIds.has(o.id) && new Date(o.created_at).getTime() >= cutoff
        );
        return [...recentLocal, ...mapped];
      });
    }
  }, [supabase]);

  // Initial Supabase hydration + Realtime sync when configured
  useEffect(() => {
    if (!supabase) return;

    let cancelled = false;
    async function hydrateFromSupabase() {
      if (!supabase) return;
      const [catRes, menuRes, settingsRes, promoRes, authRes] = await Promise.all([
        supabase.from("categories").select("*").eq("is_active", true).order("sort_order"),
        supabase.from("menu_items").select("*"),
        supabase.from("store_settings").select("*").eq("id", "default").maybeSingle(),
        supabase.from("promo_codes").select("*"),
        supabase.auth.getUser(),
      ]);

      if (cancelled) return;

      if (catRes.data && catRes.data.length > 0) {
        setCategories(catRes.data as Category[]);
      }
      if (menuRes.data && menuRes.data.length > 0) {
        setMenuItems(
          menuRes.data.map((m: Record<string, unknown>) => ({
            id: String(m.id),
            category_id: String(m.category_id ?? "mains"),
            name: String(m.name),
            description: String(m.description ?? ""),
            price_paise: Number(m.price_paise ?? 0),
            image_url: (m.image_url as string | null) ?? null,
            model_url: (m.model_url as string | null) ?? null,
            dietary: (m.dietary as MenuItem["dietary"]) ?? "veg",
            is_spicy: Boolean(m.is_spicy),
            is_available: Boolean(m.is_available),
            is_featured: Boolean(m.is_featured),
            prep_time_minutes: Number(m.prep_time_minutes ?? 20),
            rating: 4.8,
            tags: Array.isArray(m.tags) ? (m.tags as string[]) : [],
            customization_groups: Array.isArray(m.customization_groups)
              ? (m.customization_groups as MenuItem["customization_groups"])
              : [],
            addons: Array.isArray(m.addons) ? (m.addons as MenuItem["addons"]) : [],
          }))
        );
      }
      if (settingsRes.data) {
        const s = settingsRes.data as Record<string, unknown>;
        setSettings({
          store_name: String(s.store_name ?? DEFAULT_STORE_SETTINGS.store_name),
          city: String(s.city ?? DEFAULT_STORE_SETTINGS.city),
          is_open: Boolean(s.is_open),
          estimated_delivery_minutes: Number(s.estimated_delivery_minutes ?? 30),
          delivery_fee_paise: Number(s.delivery_fee_paise ?? 4000),
          min_order_paise: Number(s.min_order_paise ?? 19900),
          tax_percent: Number(s.tax_percent ?? 5),
        });
      }
      if (promoRes.data && promoRes.data.length > 0) {
        setPromoCodes(promoRes.data as PromoCode[]);
      }
      if (authRes.data?.user) {
        const u = authRes.data.user;
        const { data: prof } = await supabase
          .from("profiles")
          .select("full_name, phone, default_address, role")
          .eq("id", u.id)
          .maybeSingle();
        if (!cancelled) {
          setAuthUser({
            id: u.id,
            email: u.email ?? "",
            name:
              prof?.full_name ||
              (u.user_metadata?.full_name as string | undefined) ||
              u.email?.split("@")[0] ||
              "Customer",
            phone:
              prof?.phone ||
              (u.user_metadata?.phone as string | undefined) ||
              undefined,
            address: prof?.default_address || undefined,
            role: prof?.role === "admin" ? "admin" : "customer",
          });
        }
      } else if (!cancelled) {
        setAuthUser(null);
      }
      await refreshOrdersFromSupabase();
    }

    hydrateFromSupabase().catch(() => {});

    const channel = supabase
      .channel("eats-treats-live")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "orders" },
        () => {
          refreshOrdersFromSupabase().catch(() => {});
        }
      )
      .on(
        "postgres_changes",
        { event: "UPDATE", schema: "public", table: "menu_items" },
        (payload) => {
          const updated = payload.new as Record<string, unknown>;
          setMenuItems((prev) =>
            prev.map((item) =>
              item.id === String(updated.id)
                ? { ...item, is_available: Boolean(updated.is_available) }
                : item
            )
          );
        }
      )
      .on(
        "postgres_changes",
        { event: "UPDATE", schema: "public", table: "store_settings" },
        (payload) => {
          const s = payload.new as Record<string, unknown>;
          setSettings((prev) => ({
            ...prev,
            is_open: Boolean(s.is_open),
            estimated_delivery_minutes: Number(
              s.estimated_delivery_minutes ?? prev.estimated_delivery_minutes
            ),
            delivery_fee_paise: Number(
              s.delivery_fee_paise ?? prev.delivery_fee_paise
            ),
            min_order_paise: Number(s.min_order_paise ?? prev.min_order_paise),
          }));
        }
      )
      .subscribe();

    const pollTimer = setInterval(() => {
      refreshOrdersFromSupabase().catch(() => {});
    }, 5000);

    return () => {
      cancelled = true;
      clearInterval(pollTimer);
      supabase.removeChannel(channel);
    };
  }, [supabase, refreshOrdersFromSupabase]);

  const updateSettings = useCallback(
    (patch: Partial<StoreSettings>) => {
      setSettings((prev) => ({ ...prev, ...patch }));
      if (supabase) {
        supabase
          .from("store_settings")
          .update({ ...patch, updated_at: new Date().toISOString() })
          .eq("id", "default")
          .then(() => {});
      }
    },
    [supabase]
  );

  const toggleItemAvailability = useCallback(
    (itemId: string) => {
      setMenuItems((prev) =>
        prev.map((item) => {
          if (item.id !== itemId) return item;
          const nextAvail = !item.is_available;
          if (supabase) {
            supabase
              .from("menu_items")
              .update({ is_available: nextAvail })
              .eq("id", itemId)
              .then(() => {});
          }
          return { ...item, is_available: nextAvail };
        })
      );
    },
    [supabase]
  );

  const upsertMenuItem = useCallback(
    (nextItem: MenuItem) => {
      setMenuItems((prev) => {
        const exists = prev.some((i) => i.id === nextItem.id);
        if (exists) {
          return prev.map((i) => (i.id === nextItem.id ? nextItem : i));
        }
        return [nextItem, ...prev];
      });
      if (supabase) {
        supabase
          .from("menu_items")
          .upsert({
            id: nextItem.id,
            category_id: nextItem.category_id,
            name: nextItem.name,
            description: nextItem.description,
            price_paise: nextItem.price_paise,
            image_url: nextItem.image_url,
            model_url: nextItem.model_url ?? null,
            dietary: nextItem.dietary,
            is_spicy: nextItem.is_spicy,
            is_available: nextItem.is_available,
            is_featured: nextItem.is_featured,
            prep_time_minutes: nextItem.prep_time_minutes,
            tags: nextItem.tags,
            customization_groups: nextItem.customization_groups,
            addons: nextItem.addons,
          })
          .then(() => {});
      }
    },
    [supabase]
  );

  const upsertPromoCode = useCallback(
    (promo: PromoCode) => {
      const normalized = { ...promo, code: promo.code.trim().toUpperCase() };
      setPromoCodes((prev) => {
        const exists = prev.some((p) => p.code === normalized.code);
        if (exists) {
          return prev.map((p) => (p.code === normalized.code ? normalized : p));
        }
        return [normalized, ...prev];
      });
      if (supabase) {
        supabase.from("promo_codes").upsert(normalized).then(() => {});
      }
    },
    [supabase]
  );

  const placeOrder = useCallback(
    (
      payload: Omit<OrderRecord, "id" | "order_number" | "created_at" | "status"> & {
        id?: string;
        order_number?: string;
      }
    ): OrderRecord => {
      const randomNum = Math.floor(1000 + Math.random() * 9000);
      const orderId =
        payload.id ??
        (typeof crypto !== "undefined" && "randomUUID" in crypto
          ? crypto.randomUUID()
          : `ord-${Date.now()}`);
      const newOrder: OrderRecord = {
        ...payload,
        id: orderId,
        order_number: payload.order_number ?? `ET-${randomNum}`,
        status: "received",
        created_at: new Date().toISOString(),
      };
      setOrders((prev) => [newOrder, ...prev]);
      playChime();

      if (supabase) {
        supabase.auth.getUser().then(({ data }) => {
          const userId = data.user?.id ?? null;
          supabase
            .from("orders")
            .insert({
              id: newOrder.id,
              order_number: newOrder.order_number,
              user_id: userId,
              fulfillment_type: newOrder.fulfillment_type,
              scheduled_slot: newOrder.scheduled_slot,
              payment_method: newOrder.payment_method,
              payment_status: newOrder.payment_status,
              razorpay_order_id: newOrder.razorpay_order_id ?? null,
              razorpay_payment_id: newOrder.razorpay_payment_id ?? null,
              status: newOrder.status,
              subtotal_paise: newOrder.subtotal_paise,
              discount_paise: newOrder.discount_paise,
              delivery_fee_paise: newOrder.delivery_fee_paise,
              tax_paise: newOrder.tax_paise,
              total_paise: newOrder.total_paise,
              promo_code: newOrder.promo_code,
              customer_name: newOrder.customer_name,
              customer_phone: newOrder.customer_phone,
              customer_email: newOrder.customer_email ?? null,
              delivery_address: newOrder.delivery_address ?? null,
              notes: newOrder.notes ?? null,
            })
            .then(({ error }) => {
              if (!error && newOrder.items.length > 0) {
                supabase
                  .from("order_items")
                  .insert(
                    newOrder.items.map((ci) => ({
                      order_id: newOrder.id,
                      menu_item_id: null,
                      name_snapshot: ci.item.name,
                      unit_price_paise: ci.unitPricePaise,
                      quantity: ci.quantity,
                      selected_options: ci.selectedOptions,
                      selected_addons: ci.selectedAddons,
                      special_instructions: ci.specialInstructions ?? null,
                    }))
                  )
                  .then(() => {});
              }
            });
        });
      }

      return newOrder;
    },
    [supabase]
  );

  const upsertOrderInState = useCallback((order: OrderRecord) => {
    setOrders((prev) => {
      const exists = prev.some((o) => o.id === order.id);
      if (exists) {
        return prev.map((o) => (o.id === order.id ? order : o));
      }
      playChime();
      return [order, ...prev];
    });
  }, []);

  const updateOrderStatus = useCallback(
    (orderId: string, status: OrderStatus) => {
      setOrders((prev) =>
        prev.map((ord) => (ord.id === orderId ? { ...ord, status } : ord))
      );
      if (supabase) {
        supabase
          .from("orders")
          .update({ status })
          .eq("id", orderId)
          .then(() => {});
      }
    },
    [supabase]
  );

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
        const userId = data.user?.id;
        let prof: { full_name?: string | null; phone?: string | null; default_address?: string | null } | null = null;
        if (userId) {
          const { data: p } = await supabase
            .from("profiles")
            .select("full_name, phone, default_address")
            .eq("id", userId)
            .maybeSingle();
          prof = p;
        }
        setAuthUser({
          id: userId,
          email: data.user?.email ?? cleanEmail,
          name:
            prof?.full_name ||
            (data.user?.user_metadata?.full_name as string | undefined) ||
            name?.trim() ||
            cleanEmail.split("@")[0],
          phone:
            prof?.phone ||
            (data.user?.user_metadata?.phone as string | undefined) ||
            undefined,
          address: prof?.default_address || undefined,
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

  const registerUser = useCallback(
    async (payload: {
      name: string;
      email: string;
      phone: string;
      password: string;
      address?: string;
    }): Promise<{ ok: boolean; error?: string }> => {
      const cleanName = payload.name.trim();
      const cleanEmail = payload.email.trim().toLowerCase();
      const cleanPhone = payload.phone.trim();
      const cleanPassword = payload.password.trim();
      const cleanAddress = payload.address?.trim() || null;

      if (!cleanName || !cleanEmail || !cleanPhone || !cleanPassword) {
        return {
          ok: false,
          error: "Name, email, phone number, and password are required.",
        };
      }

      let registeredUserId: string | undefined;
      if (supabase) {
        const { data, error } = await supabase.auth.signUp({
          email: cleanEmail,
          password: cleanPassword,
          options: {
            data: {
              full_name: cleanName,
              phone: cleanPhone,
              default_address: cleanAddress,
            },
          },
        });
        if (error) {
          return { ok: false, error: error.message };
        }
        if (data.user) {
          registeredUserId = data.user.id;
          await supabase.from("profiles").upsert({
            id: data.user.id,
            full_name: cleanName,
            phone: cleanPhone,
            default_address: cleanAddress,
            role: "customer",
          });
        }
      }

      setAuthUser({
        id: registeredUserId,
        email: cleanEmail,
        name: cleanName,
        phone: cleanPhone,
        address: cleanAddress ?? undefined,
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
      if (supabase) {
        const { data, error } = await supabase.auth.signInWithPassword({
          email: cleanEmail,
          password,
        });
        if (error) return { ok: false, error: error.message };
        const userId = data.user?.id;
        const { data: prof } = userId
          ? await supabase
              .from("profiles")
              .select("full_name, role")
              .eq("id", userId)
              .maybeSingle()
          : { data: null };
        if (prof?.role !== "admin") {
          await supabase.auth.signOut().catch(() => {});
          return {
            ok: false,
            error: "Access denied. This account does not have admin privileges.",
          };
        }
        setAuthUser({
          id: userId,
          email: data.user?.email ?? cleanEmail,
          name: prof.full_name || "Kitchen Admin",
          role: "admin",
        });
        return { ok: true };
      }
      // Demo-only fallback when Supabase is not configured. Disabled in
      // production builds so hardcoded credentials never ship live.
      if (
        process.env.NODE_ENV !== "production" &&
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
      return {
        ok: false,
        error: "Invalid admin credentials.",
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
      registerUser,
      loginAdmin,
      logout,
      updateSettings,
      toggleItemAvailability,
      upsertMenuItem,
      upsertPromoCode,
      placeOrder,
      upsertOrderInState,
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
      registerUser,
      loginAdmin,
      logout,
      updateSettings,
      toggleItemAvailability,
      upsertMenuItem,
      upsertPromoCode,
      placeOrder,
      upsertOrderInState,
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

