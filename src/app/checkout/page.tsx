"use client";

import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import QRCode from "qrcode";
import {
  Check,
  CheckCircle2,
  ChevronDown,
  ExternalLink,
  MapPin,
  Smartphone,
  Store,
  Wallet,
} from "lucide-react";
import { useCart } from "@/context/CartContext";
import { useStore } from "@/context/StoreContext";
import { formatINR } from "@/lib/mock-data";
import type { PaymentMethod } from "@/types/database";

const PICKUP_SLOTS = [
  "ASAP (15–20 min)",
  "In 30 min",
  "In 45 min",
  "In 60 min",
];

type UpiAppKey = "gpay" | "paytm" | "phonepe";

const UPI_APPS: Record<UpiAppKey, { label: string; shortLabel: string }> = {
  gpay: { label: "Google Pay (GPay)", shortLabel: "GPay" },
  paytm: { label: "Paytm", shortLabel: "Paytm" },
  phonepe: { label: "PhonePe", shortLabel: "PhonePe" },
};

// Razorpay is active only when a public key id is configured. Without it, the
// checkout gracefully falls back to the manual UPI QR flow below.
const RAZORPAY_CONFIGURED = Boolean(process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID);
const PAYU_CONFIGURED = Boolean(process.env.NEXT_PUBLIC_PAYU_KEY);

type RazorpaySuccess = {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
};

interface RazorpayOptions {
  key: string;
  amount: number;
  currency: string;
  order_id: string;
  name: string;
  description?: string;
  prefill?: { name?: string; email?: string; contact?: string };
  theme?: { color?: string };
  handler: (response: RazorpaySuccess) => void;
  modal?: { ondismiss?: () => void };
}

interface RazorpayInstance {
  open: () => void;
  on: (event: string, cb: (...args: unknown[]) => void) => void;
}

declare global {
  interface Window {
    Razorpay?: new (options: RazorpayOptions) => RazorpayInstance;
  }
}

function loadRazorpayScript(): Promise<boolean> {
  return new Promise((resolve) => {
    if (typeof window === "undefined") return resolve(false);
    if (window.Razorpay) return resolve(true);
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

export default function CheckoutPage() {
  const router = useRouter();
  const {
    items,
    subtotalPaise,
    discountPaise,
    deliveryFeePaise,
    taxPaise,
    totalPaise,
    appliedPromoCode,
    fulfillmentType,
    setFulfillmentType,
    clearCart,
  } = useCart();
  const { settings, placeOrder, upsertOrderInState, authUser, isSupabaseLive } = useStore();

  const [customerName, setCustomerName] = useState(authUser?.name ?? "");
  const [customerPhone, setCustomerPhone] = useState(authUser?.phone ?? "");
  const [customerEmail, setCustomerEmail] = useState(authUser?.email ?? "");
  const [deliveryAddress, setDeliveryAddress] = useState(authUser?.address ?? "");
  const [scheduledSlot, setScheduledSlot] = useState(PICKUP_SLOTS[0]);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("gpay");
  const [upiApp, setUpiApp] = useState<UpiAppKey>("gpay");
  const [upiMenuOpen, setUpiMenuOpen] = useState(false);
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);
  const [notes, setNotes] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const paymentHandledRef = useRef(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    const payuError = params.get("payu_error");
    if (payuError) {
      setError(payuError);
    }
  }, []);

  useEffect(() => {
    if (!authUser) return;
    setCustomerName((prev) => prev || authUser.name || "");
    setCustomerPhone((prev) => prev || authUser.phone || "");
    setCustomerEmail((prev) => prev || authUser.email || "");
    setDeliveryAddress((prev) => prev || authUser.address || "");
  }, [authUser]);

  const gpayUpiId =
    process.env.NEXT_PUBLIC_GPAY_UPI_ID || "harshkharestudent-1@oksbi";
  const gpayMerchantName =
    process.env.NEXT_PUBLIC_GPAY_MERCHANT_NAME || "Eats&Treats Delhi";

  const upiUri = useMemo(() => {
    const amount = (totalPaise / 100).toFixed(2);
    return `upi://pay?pa=${encodeURIComponent(gpayUpiId)}&pn=${encodeURIComponent(
      gpayMerchantName
    )}&am=${amount}&cu=INR&tn=${encodeURIComponent("Eats&Treats Order")}`;
  }, [gpayUpiId, gpayMerchantName, totalPaise]);

  useEffect(() => {
    if (paymentMethod !== "gpay" || totalPaise <= 0) return;
    let active = true;
    QRCode.toDataURL(upiUri, {
      width: 220,
      margin: 1,
      color: { dark: "#0F0F11", light: "#FFFFFF" },
    })
      .then((url) => {
        if (active) setQrDataUrl(url);
      })
      .catch(() => {
        if (active) setQrDataUrl(null);
      });
    return () => {
      active = false;
    };
  }, [paymentMethod, totalPaise, upiUri]);

  if (items.length === 0) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center">
        <h1 className="font-display text-3xl font-bold text-white">
          Your cart is empty
        </h1>
        <p className="mt-2 text-sm text-stone-400">
          Add dishes from our Delhi menu before checking out.
        </p>
        <Link
          href="/#menu"
          className="mt-6 inline-block rounded-xl bg-[#FF5500] px-6 py-3 text-sm font-bold text-white"
        >
          Browse Menu
        </Link>
      </div>
    );
  }

  if (!authUser) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center">
        <div className="rounded-3xl border border-white/10 bg-[#151519] p-8">
          <h1 className="font-display text-3xl font-extrabold text-white">
            Sign in to continue
          </h1>
          <p className="mt-2 text-sm text-stone-400">
            Please sign in or create an account to place your order and track
            live kitchen updates. Your cart items are saved.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link
              href="/login?next=/checkout"
              className="rounded-xl bg-[#FF5500] px-6 py-3 text-sm font-bold text-white transition hover:bg-[#ff6a1f]"
            >
              Sign In / Register
            </Link>
            <Link
              href="/#menu"
              className="rounded-xl border border-white/15 bg-white/5 px-6 py-3 text-sm font-semibold text-white transition hover:border-[#FF5500]"
            >
              Back to Menu
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const belowMinOrder =
    fulfillmentType === "delivery" && subtotalPaise < settings.min_order_paise;

  const payViaRazorpay = paymentMethod === "gpay" && RAZORPAY_CONFIGURED;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!authUser) {
      setError("Please sign in before placing an order.");
      return;
    }

    if (!settings.is_open) {
      setError("The kitchen is currently closed for new orders.");
      return;
    }
    if (!customerName.trim() || !customerPhone.trim()) {
      setError("Please enter your name and phone number.");
      return;
    }
    if (fulfillmentType === "delivery" && !deliveryAddress.trim()) {
      setError("Please enter your Delhi delivery address.");
      return;
    }
    if (belowMinOrder) {
      setError(
        `Minimum order for delivery is ${formatINR(settings.min_order_paise)}.`
      );
      return;
    }

    const onlineTag =
      paymentMethod === "cod"
        ? ""
        : paymentMethod === "payu"
        ? "Online (PayU)"
        : payViaRazorpay
        ? "Online (Razorpay)"
        : `Online (${UPI_APPS[upiApp].shortLabel})`;

    const combinedNotes = [notes.trim(), onlineTag].filter(Boolean).join(" | ");
    const resolvedPaymentMethod: PaymentMethod = payViaRazorpay ? "razorpay" : paymentMethod;
    const scheduledSlotValue =
      fulfillmentType === "delivery"
        ? `ASAP (${settings.estimated_delivery_minutes} min)`
        : scheduledSlot;
    const deliveryAddressValue =
      fulfillmentType === "delivery"
        ? deliveryAddress.trim()
        : "Self Pickup — Eats&Treats, Connaught Place, Delhi";

    const createOrderServerSide = async () => {
      const res = await fetch("/api/orders/create", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fulfillment_type: fulfillmentType,
          scheduled_slot: scheduledSlotValue,
          payment_method: resolvedPaymentMethod,
          promo_code: appliedPromoCode,
          customer_name: customerName.trim(),
          customer_phone: customerPhone.trim(),
          customer_email: customerEmail.trim() || undefined,
          delivery_address: deliveryAddressValue,
          notes: combinedNotes || undefined,
          items: items.map((ci) => ({
            menuItemId: ci.item.id,
            item: { id: ci.item.id, name: ci.item.name },
            quantity: ci.quantity,
            selectedOptions: ci.selectedOptions,
            selectedAddons: ci.selectedAddons,
            specialInstructions: ci.specialInstructions,
          })),
        }),
      });
      const data = (await res.json()) as {
        order?: {
          id: string;
          order_number: string;
          user_id?: string | null;
          status: "received";
          fulfillment_type: "delivery" | "pickup";
          scheduled_slot: string;
          payment_method: PaymentMethod;
          payment_status: "pending" | "paid";
          razorpay_order_id?: string | null;
          razorpay_payment_id?: string | null;
          payu_txnid?: string | null;
          payu_mihpayid?: string | null;
          subtotal_paise: number;
          discount_paise: number;
          delivery_fee_paise: number;
          tax_paise: number;
          total_paise: number;
          promo_code: string | null;
          customer_name: string;
          customer_phone: string;
          customer_email?: string;
          delivery_address?: string;
          notes?: string;
          created_at: string;
        };
        razorpay?: {
          orderId: string;
          amount: number;
          currency: string;
          keyId: string;
        } | null;
        payu?: {
          actionUrl: string;
          fields: Record<string, string>;
        } | null;
        error?: string;
      };
      if (!res.ok || !data.order) {
        throw new Error(data.error || "Could not create order. Please try again.");
      }
      const hydratedOrder = {
        ...data.order,
        items,
      };
      upsertOrderInState(hydratedOrder);
      return {
        order: hydratedOrder,
        razorpay: data.razorpay ?? null,
        payu: data.payu ?? null,
      };
    };

    // PayU Hosted Checkout flow: persist order server-side, then POST signed form to PayU.
    if (paymentMethod === "payu") {
      if (!PAYU_CONFIGURED) {
        setError(
          "PayU is not configured yet. Add NEXT_PUBLIC_PAYU_KEY and PAYU_MERCHANT_SALT in .env.local."
        );
        return;
      }
      setSubmitting(true);
      try {
        const { payu } = await createOrderServerSide();
        if (!payu?.actionUrl || !payu.fields) {
          setError("Could not start PayU checkout. Please try again.");
          setSubmitting(false);
          return;
        }
        const form = document.createElement("form");
        form.method = "POST";
        form.action = payu.actionUrl;
        for (const [k, v] of Object.entries(payu.fields)) {
          const input = document.createElement("input");
          input.type = "hidden";
          input.name = k;
          input.value = v;
          form.appendChild(input);
        }
        document.body.appendChild(form);
        form.submit();
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : "Something went wrong while starting PayU payment."
        );
        setSubmitting(false);
      }
      return;
    }

    // Cash on delivery (or online fallback without Razorpay) — persist & redirect.
    if (!payViaRazorpay) {
      setSubmitting(true);
      try {
        if (isSupabaseLive) {
          const { order } = await createOrderServerSide();
          clearCart();
          router.push(`/orders/${order.id}`);
        } else {
          const created = placeOrder({
            fulfillment_type: fulfillmentType,
            scheduled_slot: scheduledSlotValue,
            payment_method: resolvedPaymentMethod,
            payment_status: "pending",
            subtotal_paise: subtotalPaise,
            discount_paise: discountPaise,
            delivery_fee_paise: deliveryFeePaise,
            tax_paise: taxPaise,
            total_paise: totalPaise,
            promo_code: appliedPromoCode,
            customer_name: customerName.trim(),
            customer_phone: customerPhone.trim(),
            customer_email: customerEmail.trim() || undefined,
            delivery_address: deliveryAddressValue,
            notes: combinedNotes || undefined,
            items,
          });
          clearCart();
          router.push(`/orders/${created.id}`);
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : "Could not place order. Please try again.");
        setSubmitting(false);
      }
      return;
    }

    // Real Razorpay payment flow: persist order server-side BEFORE opening Checkout.
    setSubmitting(true);
    paymentHandledRef.current = false;
    try {
      const scriptReady = await loadRazorpayScript();
      if (!scriptReady || !window.Razorpay) {
        setError("Could not load the payment gateway. Please try again.");
        setSubmitting(false);
        return;
      }

      const { order: createdOrder, razorpay: rzpData } = await createOrderServerSide();
      if (!rzpData?.orderId || !rzpData?.keyId) {
        setError("Could not start the payment. Please try again.");
        setSubmitting(false);
        return;
      }

      const rzp = new window.Razorpay({
        key: rzpData.keyId,
        amount: rzpData.amount,
        currency: rzpData.currency,
        order_id: rzpData.orderId,
        name: gpayMerchantName,
        description: `Eats&Treats Order ${createdOrder.order_number}`,
        prefill: {
          name: customerName.trim(),
          email: customerEmail.trim() || undefined,
          contact: customerPhone.trim(),
        },
        theme: { color: "#FF5500" },
        handler: async (response: RazorpaySuccess) => {
          if (paymentHandledRef.current) return;
          paymentHandledRef.current = true;
          try {
            const verifyRes = await fetch("/api/razorpay/verify", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                ...response,
                orderId: createdOrder.id,
              }),
            });
            const verifyData = (await verifyRes.json()) as { verified?: boolean };
            if (verifyData.verified) {
              upsertOrderInState({
                ...createdOrder,
                payment_status: "paid",
                razorpay_order_id: response.razorpay_order_id,
                razorpay_payment_id: response.razorpay_payment_id,
              });
              clearCart();
              router.push(`/orders/${createdOrder.id}`);
            } else {
              paymentHandledRef.current = false;
              setError(
                "Payment could not be verified. If money was deducted it will be refunded — please contact us."
              );
              setSubmitting(false);
            }
          } catch {
            paymentHandledRef.current = false;
            setError("Payment verification failed. Please contact support.");
            setSubmitting(false);
          }
        },
        modal: { ondismiss: () => setSubmitting(false) },
      });
      rzp.on("payment.failed", () => {
        setError("Payment failed or was cancelled. Please try again.");
        setSubmitting(false);
      });
      rzp.open();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong while starting the payment.");
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-12">
      <h1 className="font-display text-3xl font-extrabold text-white sm:text-4xl">
        Checkout
      </h1>
      <p className="mt-1 text-sm text-stone-400">
        Ordering as <span className="font-semibold text-white">{authUser.name}</span>
      </p>

      <form
        onSubmit={handleSubmit}
        className="mt-8 grid gap-8 lg:grid-cols-12"
      >
        {/* Left: Fulfillment, Details & Payment */}
        <div className="space-y-6 lg:col-span-7">
          {/* Fulfillment Toggle */}
          <div className="rounded-3xl border border-white/10 bg-[#151519] p-6">
            <h2 className="font-display text-lg font-bold text-white">
              1. Fulfillment Method
            </h2>
            <div className="mt-4 grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setFulfillmentType("delivery")}
                className={`flex items-center gap-2.5 rounded-2xl border p-4 text-left transition ${
                  fulfillmentType === "delivery"
                    ? "border-[#FF5500] bg-[#FF5500]/15 text-white"
                    : "border-white/10 bg-black/40 text-stone-400"
                }`}
              >
                <MapPin className="h-5 w-5 text-[#FF5500]" />
                <div>
                  <p className="text-sm font-bold">Delivery</p>
                  <p className="text-[11px] text-stone-400">
                    ~{settings.estimated_delivery_minutes} min
                  </p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setFulfillmentType("pickup")}
                className={`flex items-center gap-2.5 rounded-2xl border p-4 text-left transition ${
                  fulfillmentType === "pickup"
                    ? "border-[#FF5500] bg-[#FF5500]/15 text-white"
                    : "border-white/10 bg-black/40 text-stone-400"
                }`}
              >
                <Store className="h-5 w-5 text-[#FF5500]" />
                <div>
                  <p className="text-sm font-bold">Self Pickup</p>
                  <p className="text-[11px] text-stone-400">15-min slots</p>
                </div>
              </button>
            </div>

            {fulfillmentType === "pickup" && (
              <div className="mt-4">
                <label className="mb-2 block text-xs font-semibold text-stone-300">
                  Select Pickup Slot
                </label>
                <div className="flex flex-wrap gap-2">
                  {PICKUP_SLOTS.map((slot) => (
                    <button
                      key={slot}
                      type="button"
                      onClick={() => setScheduledSlot(slot)}
                      className={`rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                        scheduledSlot === slot
                          ? "border-[#FF5500] bg-[#FF5500]/15 text-white"
                          : "border-white/10 bg-black/40 text-stone-400"
                      }`}
                    >
                      {slot}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Contact & Address */}
          <div className="rounded-3xl border border-white/10 bg-[#151519] p-6 space-y-4">
            <h2 className="font-display text-lg font-bold text-white">
              2. Contact &amp; {fulfillmentType === "delivery" ? "Delivery Address" : "Pickup Details"}
            </h2>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-stone-300">
                  Full Name *
                </label>
                <input
                  type="text"
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="John Doe"
                  className="w-full rounded-xl border border-white/15 bg-black/50 px-3.5 py-2.5 text-sm text-white placeholder:text-stone-600 focus:border-[#FF5500] focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-stone-300">
                  Phone Number *
                </label>
                <input
                  type="tel"
                  required
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  placeholder="+91 98110 00000"
                  className="w-full rounded-xl border border-white/15 bg-black/50 px-3.5 py-2.5 text-sm text-white placeholder:text-stone-600 focus:border-[#FF5500] focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-stone-300">
                Email (for receipt)
              </label>
              <input
                type="email"
                value={customerEmail}
                onChange={(e) => setCustomerEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full rounded-xl border border-white/15 bg-black/50 px-3.5 py-2.5 text-sm text-white placeholder:text-stone-600 focus:border-[#FF5500] focus:outline-none"
              />
            </div>

            {fulfillmentType === "delivery" && (
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-stone-300">
                  Delhi Delivery Address *
                </label>
                <textarea
                  required
                  rows={2}
                  value={deliveryAddress}
                  onChange={(e) => setDeliveryAddress(e.target.value)}
                  placeholder="House/Flat No, Block, Sector / Colony, New Delhi"
                  className="w-full rounded-xl border border-white/15 bg-black/50 px-3.5 py-2.5 text-sm text-white placeholder:text-stone-600 focus:border-[#FF5500] focus:outline-none"
                />
              </div>
            )}

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-stone-300">
                Delivery / Kitchen Notes
              </label>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Gate code, ring bell twice, etc."
                className="w-full rounded-xl border border-white/15 bg-black/50 px-3.5 py-2.5 text-sm text-white placeholder:text-stone-600 focus:border-[#FF5500] focus:outline-none"
              />
            </div>
          </div>

          {/* Payment */}
          <div className="rounded-3xl border border-white/10 bg-[#151519] p-6">
            <h2 className="font-display text-lg font-bold text-white">
              3. Payment Method
            </h2>
            <div className="mt-4 grid gap-3 sm:grid-cols-3">
              <button
                type="button"
                onClick={() => setPaymentMethod("gpay")}
                className={`flex items-center gap-3 rounded-2xl border p-4 text-left transition ${
                  paymentMethod === "gpay"
                    ? "border-[#FF5500] bg-[#FF5500]/15 text-white"
                    : "border-white/10 bg-black/40 text-stone-400"
                }`}
              >
                <Smartphone className="h-5 w-5 shrink-0 text-emerald-400" />
                <div>
                  <p className="text-sm font-bold">Online Payment</p>
                  <p className="text-[11px] text-stone-400">
                    GPay, Paytm, PhonePe (UPI)
                  </p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setPaymentMethod("payu")}
                className={`flex items-center gap-3 rounded-2xl border p-4 text-left transition ${
                  paymentMethod === "payu"
                    ? "border-[#FF5500] bg-[#FF5500]/15 text-white"
                    : "border-white/10 bg-black/40 text-stone-400"
                }`}
              >
                <Smartphone className="h-5 w-5 shrink-0 text-sky-400" />
                <div>
                  <p className="text-sm font-bold">PayU</p>
                  <p className="text-[11px] text-stone-400">
                    UPI, Cards, NetBanking
                  </p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setPaymentMethod("cod")}
                className={`flex items-center gap-3 rounded-2xl border p-4 text-left transition ${
                  paymentMethod === "cod"
                    ? "border-[#FF5500] bg-[#FF5500]/15 text-white"
                    : "border-white/10 bg-black/40 text-stone-400"
                }`}
              >
                <Wallet className="h-5 w-5 shrink-0 text-amber-400" />
                <div>
                  <p className="text-sm font-bold">Cash on Delivery</p>
                  <p className="text-[11px] text-stone-400">
                    Pay at your door
                  </p>
                </div>
              </button>
            </div>

            {paymentMethod === "payu" && (
              <div className="mt-5 flex items-start gap-3 rounded-2xl border border-white/10 bg-black/40 p-4 sm:p-5">
                <Smartphone className="mt-0.5 h-5 w-5 shrink-0 text-sky-400" />
                <div className="text-xs">
                  <p className="text-sm font-bold text-white">
                    Secure payment via PayU
                  </p>
                  <p className="mt-1 text-stone-400">
                    {PAYU_CONFIGURED
                      ? `Tap “Place Order” to pay ${formatINR(totalPaise)} on PayU Hosted Checkout using UPI, cards, net banking, or wallets.`
                      : "Add NEXT_PUBLIC_PAYU_KEY and PAYU_MERCHANT_SALT to .env.local to enable PayU test/live checkout."}
                  </p>
                </div>
              </div>
            )}

            {paymentMethod === "gpay" && payViaRazorpay && (
              <div className="mt-5 flex items-start gap-3 rounded-2xl border border-white/10 bg-black/40 p-4 sm:p-5">
                <Smartphone className="mt-0.5 h-5 w-5 shrink-0 text-emerald-400" />
                <div className="text-xs">
                  <p className="text-sm font-bold text-white">
                    Secure payment via Razorpay
                  </p>
                  <p className="mt-1 text-stone-400">
                    Tap “Place Order” to pay {formatINR(totalPaise)} using UPI
                    (GPay, PhonePe, Paytm), cards, net banking or wallets. Your
                    payment is verified before the order is confirmed.
                  </p>
                </div>
              </div>
            )}

            {paymentMethod === "gpay" && !payViaRazorpay && (
              <div className="mt-5 rounded-2xl border border-white/10 bg-black/40 p-4 sm:p-5">
                <div className="flex flex-col items-center gap-5 sm:flex-row">
                  <div className="shrink-0 rounded-xl border border-black/10 bg-white p-2.5">
                    {qrDataUrl ? (
                      <img
                        src={qrDataUrl}
                        alt="Google Pay UPI QR Code"
                        className="h-36 w-36"
                      />
                    ) : (
                      <div className="flex h-36 w-36 items-center justify-center text-xs text-stone-500">
                        Generating QR...
                      </div>
                    )}
                  </div>

                  <div className="w-full flex-1 space-y-3.5 text-xs">
                    <div className="relative">
                      <span className="mb-1.5 block text-xs font-semibold text-stone-300">
                        Choose Payment App
                      </span>
                      <button
                        type="button"
                        aria-haspopup="listbox"
                        aria-expanded={upiMenuOpen}
                        onClick={() => setUpiMenuOpen((prev) => !prev)}
                        className="flex w-full items-center justify-between rounded-xl border border-white/15 bg-black/50 px-3.5 py-2.5 text-sm font-semibold text-white transition hover:border-[#FF5500] focus:border-[#FF5500] focus:outline-none"
                      >
                        <span>{UPI_APPS[upiApp].label}</span>
                        <ChevronDown
                          className={`h-4 w-4 text-stone-400 transition-transform ${
                            upiMenuOpen ? "rotate-180" : ""
                          }`}
                        />
                      </button>

                      {upiMenuOpen && (
                        <div
                          role="listbox"
                          className="absolute left-0 right-0 top-full z-20 mt-1.5 overflow-hidden rounded-xl border border-white/15 bg-[#151519] p-1 shadow-xl"
                        >
                          {(Object.keys(UPI_APPS) as UpiAppKey[]).map((key) => {
                            const selected = upiApp === key;
                            return (
                              <button
                                key={key}
                                type="button"
                                role="option"
                                aria-selected={selected}
                                onClick={() => {
                                  setUpiApp(key);
                                  setUpiMenuOpen(false);
                                }}
                                className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-sm font-medium transition ${
                                  selected
                                    ? "bg-[#FF5500]/15 font-semibold text-white"
                                    : "text-stone-300 hover:bg-white/5"
                                }`}
                              >
                                <span>{UPI_APPS[key].label}</span>
                                {selected && (
                                  <Check className="h-4 w-4 text-[#FF5500]" />
                                )}
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>

                    <div>
                      <p className="text-sm font-bold text-white">
                        Pay {formatINR(totalPaise)} via {UPI_APPS[upiApp].label}
                      </p>
                      <p className="mt-1 text-stone-400">
                        Scan the QR code with {UPI_APPS[upiApp].shortLabel} or
                        open the app directly on mobile.
                      </p>
                    </div>

                    <div>
                      <a
                        href={upiUri}
                        className="inline-flex items-center gap-2 rounded-xl bg-[#FF5500] px-4 py-2.5 text-xs font-bold text-white transition hover:bg-[#ff6a1f]"
                      >
                        <ExternalLink className="h-3.5 w-3.5" />
                        Open {UPI_APPS[upiApp].shortLabel}
                      </a>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right: Order Summary */}
        <div className="lg:col-span-5">
          <div className="sticky top-24 rounded-3xl border border-white/10 bg-[#151519] p-6">
            <h2 className="font-display text-lg font-bold text-white">
              Order Summary
            </h2>

            <div className="mt-4 max-h-64 space-y-3 overflow-y-auto pr-1">
              {items.map((entry) => (
                <div
                  key={entry.cartItemId}
                  className="flex items-start justify-between gap-2 text-sm"
                >
                  <div>
                    <p className="font-medium text-white">
                      {entry.quantity}× {entry.item.name}
                    </p>
                    {entry.selectedOptions.length > 0 && (
                      <p className="text-[11px] text-stone-500">
                        {entry.selectedOptions.map((o) => o.choiceLabel).join(" • ")}
                      </p>
                    )}
                  </div>
                  <span className="font-semibold text-stone-200">
                    {formatINR(entry.unitPricePaise * entry.quantity)}
                  </span>
                </div>
              ))}
            </div>

            <div className="mt-5 space-y-2 border-t border-white/10 pt-4 text-xs text-stone-400">
              <div className="flex justify-between">
                <span>Subtotal</span>
                <span className="text-stone-200">{formatINR(subtotalPaise)}</span>
              </div>
              {discountPaise > 0 && (
                <div className="flex justify-between text-emerald-400">
                  <span>Promo ({appliedPromoCode})</span>
                  <span>-{formatINR(discountPaise)}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span>Delivery Fee</span>
                <span className="text-stone-200">
                  {deliveryFeePaise > 0 ? formatINR(deliveryFeePaise) : "Free"}
                </span>
              </div>
              <div className="flex justify-between">
                <span>GST ({settings.tax_percent}%)</span>
                <span className="text-stone-200">{formatINR(taxPaise)}</span>
              </div>
              <div className="flex justify-between border-t border-white/10 pt-3 text-base font-bold text-white">
                <span>Total Payable</span>
                <span className="text-[#FF5500]">{formatINR(totalPaise)}</span>
              </div>
            </div>

            {error && (
              <p className="mt-4 rounded-xl border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-300">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={submitting || belowMinOrder}
              className="mt-5 flex w-full items-center justify-center gap-2 rounded-2xl bg-[#FF5500] py-4 text-sm font-extrabold uppercase tracking-wide text-white shadow-[0_8px_24px_rgba(255,85,0,0.4)] transition hover:bg-[#ff6a1f] disabled:cursor-not-allowed disabled:bg-stone-700"
            >
              <CheckCircle2 className="h-4 w-4" />
              {submitting
                ? "Placing Order..."
                : `Place Order • ${formatINR(totalPaise)}`}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}

