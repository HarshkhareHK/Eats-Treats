"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import QRCode from "qrcode";
import {
  Check,
  CheckCircle2,
  Copy,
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
  const [upiApp, setUpiApp] = useState<UpiAppKey>("gpay");
  const [gpayUtr, setGpayUtr] = useState("");
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);
  const [copiedUpi, setCopiedUpi] = useState(false);
  const [notes, setNotes] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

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

  const handleSubmit = (e: FormEvent) => {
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

    const combinedNotes = [
      notes.trim(),
      paymentMethod === "gpay"
        ? `Online (${UPI_APPS[upiApp].shortLabel})${
            gpayUtr.trim() ? ` • UTR: ${gpayUtr.trim()}` : ""
          }`
        : "",
    ]
      .filter(Boolean)
      .join(" | ");

    setSubmitting(true);
    const created = placeOrder({
      fulfillment_type: fulfillmentType,
      scheduled_slot:
        fulfillmentType === "delivery"
          ? `ASAP (${settings.estimated_delivery_minutes} min)`
          : scheduledSlot,
      payment_method: paymentMethod,
      payment_status:
        paymentMethod === "gpay" && Boolean(gpayUtr.trim())
          ? "paid"
          : "pending",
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
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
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
                      <label
                        htmlFor="upi-app-select"
                        className="mb-1.5 block text-xs font-semibold text-stone-300"
                      >
                        Choose Payment App
                      </label>
                      <select
                        id="upi-app-select"
                        value={upiApp}
                        onChange={(e) => setUpiApp(e.target.value as UpiAppKey)}
                        className="w-full rounded-xl border border-white/15 bg-black/50 px-3.5 py-2.5 text-sm font-semibold text-white focus:border-[#FF5500] focus:outline-none"
                      >
                        <option value="gpay">Google Pay (GPay)</option>
                        <option value="paytm">Paytm</option>
                        <option value="phonepe">PhonePe</option>
                      </select>
                    </div>

                    <div>
                      <p className="text-sm font-bold text-white">
                        Pay {formatINR(totalPaise)} via{" "}
                        {UPI_APPS[upiApp].label}
                      </p>
                      <p className="mt-0.5 text-stone-400">
                        Scan with {UPI_APPS[upiApp].shortLabel} (or any UPI app)
                        or open the app directly on mobile.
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
                        Open {UPI_APPS[upiApp].shortLabel}
                      </a>
                    </div>

                    <div>
                      <label className="mb-1.5 block text-xs font-semibold text-stone-300">
                        {UPI_APPS[upiApp].shortLabel} / UPI Transaction ID (UTR)
                        — optional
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
    </div>
  );
}

