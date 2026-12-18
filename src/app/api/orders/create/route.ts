import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { createClient as createServerSupabase } from "@/lib/supabase/server";
import { computePayURequestHash, getPayUConfig } from "@/lib/payu";
import {
  DEFAULT_STORE_SETTINGS,
  INITIAL_PROMO_CODES,
  MOCK_MENU_ITEMS,
} from "@/lib/mock-data";
import type {
  AddonOption,
  CartItem,
  CustomizationGroup,
  FulfillmentType,
  PaymentMethod,
  PromoCode,
  SelectedOption,
} from "@/types/database";

export const runtime = "nodejs";

interface CreateOrderBody {
  fulfillment_type?: FulfillmentType;
  scheduled_slot?: string;
  payment_method?: PaymentMethod;
  promo_code?: string | null;
  customer_name?: string;
  customer_phone?: string;
  customer_email?: string;
  delivery_address?: string;
  notes?: string;
  items?: Array<{
    cartItemId?: string;
    menuItemId?: string;
    quantity?: number;
    selectedOptions?: SelectedOption[];
    selectedAddons?: AddonOption[];
    specialInstructions?: string;
    item?: { id?: string; name?: string };
  }>;
}

export async function POST(request: Request) {
  const supabase = await createServerSupabase();
  if (!supabase) {
    return NextResponse.json(
      { error: "Supabase is not configured on the server." },
      { status: 503 }
    );
  }

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return NextResponse.json(
      { error: "Please sign in before placing an order." },
      { status: 401 }
    );
  }

  let body: CreateOrderBody;
  try {
    body = (await request.json()) as CreateOrderBody;
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  const fulfillmentType: FulfillmentType =
    body.fulfillment_type === "pickup" ? "pickup" : "delivery";
  const paymentMethod: PaymentMethod =
    body.payment_method === "razorpay" ||
    body.payment_method === "payu" ||
    body.payment_method === "gpay"
      ? body.payment_method
      : "cod";
  const customerName = body.customer_name?.trim() ?? "";
  const customerPhone = body.customer_phone?.trim() ?? "";
  const customerEmail = body.customer_email?.trim() || user.email || null;
  const deliveryAddress =
    fulfillmentType === "delivery"
      ? body.delivery_address?.trim() ?? ""
      : "Self Pickup — Eats&Treats, Connaught Place, Delhi";

  if (!customerName || !customerPhone) {
    return NextResponse.json(
      { error: "Customer name and phone number are required." },
      { status: 400 }
    );
  }
  if (fulfillmentType === "delivery" && !deliveryAddress) {
    return NextResponse.json(
      { error: "Delivery address is required." },
      { status: 400 }
    );
  }
  if (!Array.isArray(body.items) || body.items.length === 0) {
    return NextResponse.json(
      { error: "Your cart is empty." },
      { status: 400 }
    );
  }

  // Load authoritative store settings, menu items, and promo codes from Supabase
  const [settingsRes, menuRes, promoRes] = await Promise.all([
    supabase.from("store_settings").select("*").eq("id", "default").maybeSingle(),
    supabase.from("menu_items").select("*"),
    supabase.from("promo_codes").select("*").eq("is_active", true),
  ]);

  const settings = {
    is_open: settingsRes.data
      ? Boolean(settingsRes.data.is_open)
      : DEFAULT_STORE_SETTINGS.is_open,
    estimated_delivery_minutes: settingsRes.data
      ? Number(settingsRes.data.estimated_delivery_minutes)
      : DEFAULT_STORE_SETTINGS.estimated_delivery_minutes,
    delivery_fee_paise: settingsRes.data
      ? Number(settingsRes.data.delivery_fee_paise)
      : DEFAULT_STORE_SETTINGS.delivery_fee_paise,
    min_order_paise: settingsRes.data
      ? Number(settingsRes.data.min_order_paise)
      : DEFAULT_STORE_SETTINGS.min_order_paise,
    tax_percent: settingsRes.data
      ? Number(settingsRes.data.tax_percent)
      : DEFAULT_STORE_SETTINGS.tax_percent,
  };

  if (!settings.is_open) {
    return NextResponse.json(
      { error: "The kitchen is currently closed for new orders." },
      { status: 400 }
    );
  }

  const dbMenu = (menuRes.data ?? []) as Array<{
    id: string;
    name: string;
    price_paise: number;
    is_available: boolean;
    customization_groups: CustomizationGroup[];
    addons: AddonOption[];
  }>;

  const validatedItems: CartItem[] = [];
  let subtotalPaise = 0;

  for (const rawEntry of body.items) {
    const qty = Math.max(1, Math.min(50, Math.round(Number(rawEntry.quantity ?? 1))));
    const reqId = rawEntry.menuItemId ?? rawEntry.item?.id ?? "";
    const reqName = rawEntry.item?.name ?? "";

    const dbItem =
      dbMenu.find((m) => m.id === reqId) ||
      dbMenu.find((m) => m.name.toLowerCase() === reqName.toLowerCase());
    const fallbackItem = MOCK_MENU_ITEMS.find(
      (m) => m.id === reqId || m.name.toLowerCase() === reqName.toLowerCase()
    );

    const source = dbItem ?? fallbackItem;
    if (!source) {
      return NextResponse.json(
        { error: `Menu item not found: ${reqName || reqId}` },
        { status: 400 }
      );
    }
    if (!source.is_available) {
      return NextResponse.json(
        { error: `${source.name} is currently sold out.` },
        { status: 400 }
      );
    }

    const groups = Array.isArray(source.customization_groups)
      ? source.customization_groups
      : [];
    const allowedAddons = Array.isArray(source.addons) ? source.addons : [];

    // Recompute option deltas strictly from authoritative menu config
    const trustedOptions: SelectedOption[] = [];
    for (const opt of rawEntry.selectedOptions ?? []) {
      const grp = groups.find((g) => g.id === opt.groupId);
      const choice = grp?.choices.find((c) => c.id === opt.choiceId);
      if (grp && choice) {
        trustedOptions.push({
          groupId: grp.id,
          groupTitle: grp.title,
          choiceId: choice.id,
          choiceLabel: choice.label,
          priceDeltaPaise: choice.priceDeltaPaise,
        });
      }
    }

    const trustedAddons: AddonOption[] = [];
    for (const add of rawEntry.selectedAddons ?? []) {
      const match = allowedAddons.find((a) => a.id === add.id);
      if (match) {
        trustedAddons.push({
          id: match.id,
          label: match.label,
          pricePaise: match.pricePaise,
        });
      }
    }

    const unitPricePaise =
      Number(source.price_paise) +
      trustedOptions.reduce((s, o) => s + o.priceDeltaPaise, 0) +
      trustedAddons.reduce((s, a) => s + a.pricePaise, 0);

    subtotalPaise += unitPricePaise * qty;

    validatedItems.push({
      cartItemId: rawEntry.cartItemId || `${source.id}-${validatedItems.length}`,
      quantity: qty,
      unitPricePaise,
      selectedOptions: trustedOptions,
      selectedAddons: trustedAddons,
      specialInstructions: rawEntry.specialInstructions?.trim() || undefined,
      item: {
        id: source.id,
        category_id: "mains",
        name: source.name,
        description: "",
        price_paise: Number(source.price_paise),
        image_url: null,
        dietary: "veg",
        is_spicy: false,
        is_available: true,
        is_featured: false,
        prep_time_minutes: 20,
        rating: 4.8,
        tags: [],
        customization_groups: groups,
        addons: allowedAddons,
      },
    });
  }

  if (fulfillmentType === "delivery" && subtotalPaise < settings.min_order_paise) {
    return NextResponse.json(
      {
        error: `Minimum order for delivery is ₹${(
          settings.min_order_paise / 100
        ).toFixed(0)}.`,
      },
      { status: 400 }
    );
  }

  // Server-side promo discount calculation
  const promos: PromoCode[] =
    promoRes.data && promoRes.data.length > 0
      ? (promoRes.data as PromoCode[])
      : INITIAL_PROMO_CODES;
  const cleanPromo = body.promo_code?.trim().toUpperCase() || null;
  let appliedPromoCode: string | null = null;
  let discountPaise = 0;

  if (cleanPromo) {
    const promo = promos.find((p) => p.code === cleanPromo && p.is_active);
    if (promo && subtotalPaise >= promo.min_order_paise) {
      appliedPromoCode = promo.code;
      discountPaise =
        promo.discount_type === "percent"
          ? Math.round((subtotalPaise * promo.discount_value) / 100)
          : Math.min(promo.discount_value, subtotalPaise);
    }
  }

  const deliveryFeePaise =
    fulfillmentType === "delivery" ? settings.delivery_fee_paise : 0;
  const taxablePaise = Math.max(0, subtotalPaise - discountPaise);
  const taxPaise = Math.round((taxablePaise * settings.tax_percent) / 100);
  const totalPaise = taxablePaise + deliveryFeePaise + taxPaise;

  const orderId = crypto.randomUUID();
  const orderNumber = `ET-${crypto.randomBytes(3).toString("hex").toUpperCase()}`;
  const scheduledSlot =
    body.scheduled_slot?.trim() ||
    (fulfillmentType === "delivery"
      ? `ASAP (${settings.estimated_delivery_minutes} min)`
      : "ASAP (15–20 min)");

  let razorpayOrder: {
    orderId: string;
    amount: number;
    currency: string;
    keyId: string;
  } | null = null;

  if (paymentMethod === "razorpay") {
    const keyId = process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID?.trim();
    const keySecret = process.env.RAZORPAY_KEY_SECRET?.trim();
    if (!keyId || !keySecret) {
      return NextResponse.json(
        { error: "Razorpay is not configured on the server." },
        { status: 503 }
      );
    }

    const auth = Buffer.from(`${keyId}:${keySecret}`).toString("base64");
    const rzpRes = await fetch("https://api.razorpay.com/v1/orders", {
      method: "POST",
      headers: {
        Authorization: `Basic ${auth}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        amount: totalPaise,
        currency: "INR",
        receipt: orderNumber,
        notes: { order_id: orderId, order_number: orderNumber },
      }),
    });

    const rzpData = (await rzpRes.json()) as {
      id?: string;
      amount?: number;
      currency?: string;
      error?: { description?: string };
    };

    if (!rzpRes.ok || !rzpData.id) {
      return NextResponse.json(
        {
          error:
            rzpData.error?.description || "Failed to create Razorpay order.",
        },
        { status: 502 }
      );
    }

    razorpayOrder = {
      orderId: rzpData.id,
      amount: rzpData.amount ?? totalPaise,
      currency: rzpData.currency ?? "INR",
      keyId,
    };
  }

  let payuPayload: {
    actionUrl: string;
    fields: Record<string, string>;
  } | null = null;
  let payuTxnid: string | null = null;

  if (paymentMethod === "payu") {
    const payuConfig = getPayUConfig();
    if (!payuConfig) {
      return NextResponse.json(
        { error: "PayU is not configured on the server." },
        { status: 503 }
      );
    }

    const reqUrl = new URL(request.url);
    const forwardedHost = request.headers.get("x-forwarded-host");
    const forwardedProto = request.headers.get("x-forwarded-proto") ?? "https";
    const origin = forwardedHost
      ? `${forwardedProto}://${forwardedHost}`
      : reqUrl.origin;

    payuTxnid = orderNumber;
    const amountStr = (totalPaise / 100).toFixed(2);
    const productinfo = `Eats and Treats Order ${orderNumber}`;
    const firstname = (customerName.split(" ")[0] || customerName).replace(/[^a-zA-Z0-9 ]/g, "") || "Customer";
    const emailForPayU = customerEmail || "customer@eatsandtreats.in";
    const phoneForPayU = customerPhone.replace(/\D/g, "").slice(-10) || "9999999999";
    const callbackUrl = `${origin}/api/payu/callback`;

    const hash = computePayURequestHash(
      {
        key: payuConfig.key,
        txnid: payuTxnid,
        amount: amountStr,
        productinfo,
        firstname,
        email: emailForPayU,
        udf1: orderId,
      },
      payuConfig.salt
    );

    payuPayload = {
      actionUrl: payuConfig.actionUrl,
      fields: {
        key: payuConfig.key,
        txnid: payuTxnid,
        amount: amountStr,
        productinfo,
        firstname,
        email: emailForPayU,
        phone: phoneForPayU,
        surl: callbackUrl,
        furl: callbackUrl,
        udf1: orderId,
        hash,
      },
    };
  }

  // Persist order row BEFORE returning to browser so payment capture can never be lost
  const { error: insertOrderErr } = await supabase.from("orders").insert({
    id: orderId,
    order_number: orderNumber,
    user_id: user.id,
    fulfillment_type: fulfillmentType,
    scheduled_slot: scheduledSlot,
    payment_method: paymentMethod,
    payment_status: "pending",
    status: "received",
    subtotal_paise: subtotalPaise,
    discount_paise: discountPaise,
    delivery_fee_paise: deliveryFeePaise,
    tax_paise: taxPaise,
    total_paise: totalPaise,
    promo_code: appliedPromoCode,
    customer_name: customerName,
    customer_phone: customerPhone,
    customer_email: customerEmail,
    delivery_address: deliveryAddress,
    notes: body.notes?.trim() || null,
    razorpay_order_id: razorpayOrder?.orderId ?? null,
    razorpay_payment_id: null,
    payu_txnid: payuTxnid,
    payu_mihpayid: null,
  });

  if (insertOrderErr) {
    return NextResponse.json(
      { error: `Could not save order: ${insertOrderErr.message}` },
      { status: 500 }
    );
  }

  const uuidRe =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  const { error: insertItemsErr } = await supabase.from("order_items").insert(
    validatedItems.map((ci) => ({
      order_id: orderId,
      menu_item_id: uuidRe.test(ci.item.id) ? ci.item.id : null,
      name_snapshot: ci.item.name,
      unit_price_paise: ci.unitPricePaise,
      quantity: ci.quantity,
      selected_options: ci.selectedOptions,
      selected_addons: ci.selectedAddons,
      special_instructions: ci.specialInstructions ?? null,
    }))
  );

  if (insertItemsErr) {
    return NextResponse.json(
      { error: `Could not save order items: ${insertItemsErr.message}` },
      { status: 500 }
    );
  }

  return NextResponse.json({
    order: {
      id: orderId,
      user_id: user.id,
      order_number: orderNumber,
      fulfillment_type: fulfillmentType,
      scheduled_slot: scheduledSlot,
      payment_method: paymentMethod,
      payment_status: "pending" as const,
      status: "received" as const,
      subtotal_paise: subtotalPaise,
      discount_paise: discountPaise,
      delivery_fee_paise: deliveryFeePaise,
      tax_paise: taxPaise,
      total_paise: totalPaise,
      promo_code: appliedPromoCode,
      customer_name: customerName,
      customer_phone: customerPhone,
      customer_email: customerEmail ?? undefined,
      delivery_address: deliveryAddress,
      notes: body.notes?.trim() || undefined,
      razorpay_order_id: razorpayOrder?.orderId ?? null,
      razorpay_payment_id: null,
      payu_txnid: payuTxnid,
      payu_mihpayid: null,
      items: validatedItems,
      created_at: new Date().toISOString(),
    },
    razorpay: razorpayOrder,
    payu: payuPayload,
  });
}
