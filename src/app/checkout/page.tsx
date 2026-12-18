"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import QRCode from "qrcode";
import {
  Check,
  CheckCircle2,
  Copy,
  CreditCard,
  ExternalLink,
  MapPin,
  ShieldCheck,
  Smartphone,
  Store,
  Wallet,
  X,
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

interface RazorpaySuccessResponse {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
}

interface RazorpayInstance {
  open: () => void;
}

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => RazorpayInstance;
  }
}

function loadRazorpayScript(): Promise<boolean> {
  return new Promise((resolve) => {
    if (typeof window === "undefined") {
      resolve(false);
      return;
    }
    if (window.Razorpay) {
      resolve(true);
      return;
    }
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
  const { settings, placeOrder, authUser } = useStore();

  const [customerName, setCustomerName] = useState(authUser?.name ?? "");
  const [customerPhone, setCustomerPhone] = useState(authUser?.phone ?? "");
  const [customerEmail, setCustomerEmail] = useState(authUser?.email ?? "");
  const [deliveryAddress, setDeliveryAddress] = useState(authUser?.address ?? "");
  const [scheduledSlot, setScheduledSlot] = useState(PICKUP_SLOTS[0]);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("gpay");
  const [gpayUtr, setGpayUtr] = useState("");
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);
  const [copiedUpi, setCopiedUpi] = useState(false);
  const [notes, setNotes] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [dummyGatewayOrder, setDummyGatewayOrder] = useState<{
    orderId: string;
    amount: number;
  } | null>(null);
  const [dummyMethod, setDummyMethod] = useState<"upi" | "card" | "netbanking">(
    "upi"
  );

  useEffect(() => {
    if (!authUser) return;
    setCustomerName((prev) => prev || authUser.name || "");
    setCustomerPhone((prev) => prev || authUser.phone || "");
    setCustomerEmail((prev) => prev || authUser.email || "");
    setDeliveryAddress((prev) => prev || authUser.address || "");
  }, [authUser]);

  const gpayUpiId =
    process.env.NEXT_PUBLIC_GPAY_UPI_ID || "eatsandtreats@okicici";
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

  const belowMinOrder =
    fulfillmentType === "delivery" && subtotalPaise < settings.min_order_paise;

  const finalizeOrder = (
    paymentStatus: "paid" | "pending",
    paymentRef?: string
  ) => {
    const combinedNotes = [
      notes.trim(),
      paymentMethod === "gpay" && gpayUtr.trim()
        ? `GPay UTR: ${gpayUtr.trim()}`
        : "",
      paymentRef ? `Payment Ref: ${paymentRef}` : "",
    ]
      .filter(Boolean)
      .join(" | ");

    const created = placeOrder({
      fulfillment_type: fulfillmentType,
      scheduled_slot:
        fulfillmentType === "delivery"
          ? `ASAP (${settings.estimated_delivery_minutes} min)`
          : scheduledSlot,
      payment_method: paymentMethod,
      payment_status: paymentStatus,
      subtotal_paise: subtotalPaise,
      discount_paise: discountPaise,
      delivery_fee_paise: deliveryFeePaise,
      tax_paise: taxPaise,
      total_paise: totalPaise,
      promo_code: appliedPromoCode,
      customer_name: customerName.trim(),
      customer_phone: customerPhone.trim(),
      customer_email: customerEmail.trim() || undefined,
      delivery_address:
        fulfillmentType === "delivery"
          ? deliveryAddress.trim()
          : "Self Pickup — Eats&Treats, Connaught Place, Delhi",
      notes: combinedNotes || undefined,
      items,
    });

    clearCart();
    router.push(`/orders/${created.id}`);
  };

  const handleDummyPayment = async (succeed: boolean) => {
    if (!dummyGatewayOrder) return;
    if (!succeed) {
      setDummyGatewayOrder(null);
      setSubmitting(false);
      setError("Simulated payment failed. You can retry or choose COD.");
      return;
    }

    const dummyPaymentId = `pay_dummy_${Date.now()}`;
    const verifyRes = await fetch("/api/razorpay/verify", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        mode: "dummy",
        razorpay_order_id: dummyGatewayOrder.orderId,
        razorpay_payment_id: dummyPaymentId,
        razorpay_signature: "dummy_sig",
      }),
    });
    const verifyData = (await verifyRes.json()) as {
      verified?: boolean;
      error?: string;
    };
    setDummyGatewayOrder(null);
    if (!verifyRes.ok || !verifyData.verified) {
      setSubmitting(false);
      setError(verifyData.error || "Payment verification failed.");
      return;
    }
    finalizeOrder("paid", `${dummyMethod.toUpperCase()} • ${dummyPaymentId}`);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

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

    setSubmitting(true);

    if (paymentMethod !== "razorpay") {
      finalizeOrder(
        paymentMethod === "gpay" && Boolean(gpayUtr.trim()) ? "paid" : "pending"
      );
      return;
    }

    try {
      const res = await fetch("/api/razorpay/create-order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          amountPaise: totalPaise,
          receipt: `et_${Date.now()}`,
        }),
      });
      const data = (await res.json()) as {
        mode?: "live" | "dummy";
        orderId?: string;
        amount?: number;
        currency?: string;
        keyId?: string;
        error?: string;
      };

      if (!res.ok || !data.orderId) {
        setError(data.error || "Could not start payment.");
        setSubmitting(false);
        return;
      }

      if (data.mode === "dummy") {
        setDummyGatewayOrder({
          orderId: data.orderId,
          amount: data.amount ?? totalPaise,
        });
        return;
      }

      const loaded = await loadRazorpayScript();
      if (!loaded || !window.Razorpay) {
        setError("Failed to load Razorpay Checkout. Please retry.");
        setSubmitting(false);
        return;
      }

      const rzp = new window.Razorpay({
        key: data.keyId,
        amount: data.amount ?? totalPaise,
        currency: data.currency ?? "INR",
        name: settings.store_name || "Eats&Treats",
        description: "Delhi Kitchen Order",
        order_id: data.orderId,
        prefill: {
          name: customerName.trim(),
          email: customerEmail.trim() || undefined,
          contact: customerPhone.trim(),
        },
        theme: { color: "#FF5500" },
        modal: {
          ondismiss: () => setSubmitting(false),
        },
        handler: async (response: RazorpaySuccessResponse) => {
          const verifyRes = await fetch("/api/razorpay/verify", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ mode: "live", ...response }),
          });
          const verifyData = (await verifyRes.json()) as {
            verified?: boolean;
            error?: string;
          };
          if (!verifyRes.ok || !verifyData.verified) {
            setError(verifyData.error || "Payment signature verification failed.");
            setSubmitting(false);
            return;
          }
          finalizeOrder("paid", response.razorpay_payment_id);
        },
      });
      rzp.open();
    } catch {
      setError("Network error while initializing payment.");
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-12">
      <h1 className="font-display text-3xl font-extrabold text-white sm:text-4xl">
        Checkout
      </h1>
      <p className="mt-1 text-sm text-stone-400">
        Guest checkout enabled — no account required.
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
                onClick={() => setPaymentMethod("razorpay")}
                className={`flex items-center gap-3 rounded-2xl border p-4 text-left transition ${
                  paymentMethod === "razorpay"
                    ? "border-[#FF5500] bg-[#FF5500]/15 text-white"
                    : "border-white/10 bg-black/40 text-stone-400"
                }`}
              >
                <CreditCard className="h-5 w-5 shrink-0 text-[#FF5500]" />
                <div>
                  <p className="text-sm font-bold">Online Payment</p>
                  <p className="text-[11px] text-stone-400">
                    UPI, Cards, NetBanking
                  </p>
                </div>
              </button>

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
                  <p className="text-sm font-bold">GPay QR</p>
                  <p className="text-[11px] text-stone-400">
                    Scan QR or UPI App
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

            {paymentMethod === "gpay" && (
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

                  <div className="w-full flex-1 space-y-3 text-xs">
                    <div>
                      <p className="text-sm font-bold text-white">
                        Pay {formatINR(totalPaise)} via Google Pay
                      </p>
                      <p className="mt-0.5 text-stone-400">
                        Scan with Google Pay (or any UPI app) or open the app
                        directly on mobile.
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <code className="rounded-lg border border-white/15 bg-white/5 px-3 py-1.5 font-mono text-xs font-semibold text-white">
                        {gpayUpiId}
                      </code>
                      <button
                        type="button"
                        onClick={() => {
                          navigator.clipboard?.writeText(gpayUpiId);
                          setCopiedUpi(true);
                          setTimeout(() => setCopiedUpi(false), 1800);
                        }}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-semibold text-white transition hover:border-[#FF5500]"
                      >
                        {copiedUpi ? (
                          <>
                            <Check className="h-3.5 w-3.5 text-[#FF5500]" />
                            Copied
                          </>
                        ) : (
                          <>
                            <Copy className="h-3.5 w-3.5" />
                            Copy UPI ID
                          </>
                        )}
                      </button>

                      <a
                        href={upiUri}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-[#FF5500] px-3.5 py-1.5 text-xs font-bold text-white transition hover:bg-[#ff6a1f]"
                      >
                        <ExternalLink className="h-3.5 w-3.5" />
                        Open GPay / UPI App
                      </a>
                    </div>

                    <div>
                      <label className="mb-1.5 block text-xs font-semibold text-stone-300">
                        GPay / UPI Transaction ID (UTR) — optional
                      </label>
                      <input
                        type="text"
                        value={gpayUtr}
                        onChange={(e) => setGpayUtr(e.target.value)}
                        placeholder="e.g. 435112894012 (12-digit UPI ref)"
                        className="w-full rounded-xl border border-white/15 bg-black/50 px-3.5 py-2.5 text-sm text-white placeholder:text-stone-500 focus:border-[#FF5500] focus:outline-none"
                      />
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

      {dummyGatewayOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-3xl border border-white/15 bg-[#151519] p-6 shadow-2xl">
            <div className="flex items-start justify-between gap-3 border-b border-white/10 pb-4">
              <div className="flex items-center gap-2.5">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#FF5500] text-white">
                  <ShieldCheck className="h-5 w-5" />
                </span>
                <div>
                  <p className="text-sm font-extrabold text-white">
                    Eats&amp;Treats Payment Gateway
                  </p>
                  <p className="text-[11px] text-stone-400">
                    Demo / Sandbox Mode • Order {dummyGatewayOrder.orderId}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setDummyGatewayOrder(null);
                  setSubmitting(false);
                }}
                className="rounded-lg p-1 text-stone-400 hover:bg-white/10"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="my-5 rounded-2xl border border-white/10 bg-black/40 p-4">
              <p className="text-xs text-stone-400">Amount Payable</p>
              <p className="mt-1 font-display text-2xl font-extrabold text-[#FF5500]">
                {formatINR(dummyGatewayOrder.amount)}
              </p>
            </div>

            <div className="grid grid-cols-3 gap-2">
              {(["upi", "card", "netbanking"] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setDummyMethod(m)}
                  className={`rounded-xl border py-2.5 text-xs font-bold uppercase transition ${
                    dummyMethod === m
                      ? "border-[#FF5500] bg-[#FF5500]/15 text-white"
                      : "border-white/10 bg-black/40 text-stone-400"
                  }`}
                >
                  {m}
                </button>
              ))}
            </div>

            <div className="mt-5 flex flex-col gap-2.5">
              <button
                type="button"
                onClick={() => handleDummyPayment(true)}
                className="w-full rounded-xl bg-[#FF5500] py-3 text-sm font-extrabold text-white transition hover:bg-[#ff6a1f]"
              >
                Simulate Successful Payment •{" "}
                {formatINR(dummyGatewayOrder.amount)}
              </button>
              <button
                type="button"
                onClick={() => handleDummyPayment(false)}
                className="w-full rounded-xl border border-white/15 bg-black/40 py-2.5 text-xs font-semibold text-stone-300 transition hover:border-red-500/50"
              >
                Simulate Payment Failure
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

