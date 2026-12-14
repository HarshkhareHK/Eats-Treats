"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, Clock, MapPin, ShieldCheck, Star } from "lucide-react";
import { BestsellersStrip } from "@/components/BestsellersStrip";
import { MenuExplorer } from "@/components/MenuExplorer";
import { Hero3DHeadline } from "@/components/three/Hero3DHeadline";
import { PerspectiveFlipHeadline } from "@/components/three/KineticText";
import { useStore } from "@/context/StoreContext";

const DELHI_ZONES = [
  { name: "Connaught Place", eta: "20–25 min", fee: "₹40" },
  { name: "Greater Kailash", eta: "25–30 min", fee: "₹40" },
  { name: "Hauz Khas & SDA", eta: "25–35 min", fee: "₹40" },
  { name: "Saket & Malviya Nagar", eta: "30–35 min", fee: "₹40" },
  { name: "Chanakyapuri", eta: "20–30 min", fee: "₹40" },
  { name: "Vasant Kunj", eta: "30–40 min", fee: "₹40" },
];

const REVIEWS = [
  {
    name: "Riya Malhotra",
    area: "Greater Kailash I",
    quote:
      "The Royal Dum Chicken Biryani arrives piping hot in a sealed handi. The saffron aroma fills the room.",
  },
  {
    name: "Kabir Khanna",
    area: "Connaught Place",
    quote:
      "Best Dal Makhani and Chandni Chowk Jalebi in South Delhi. Zero third-party markup and always on time.",
  },
  {
    name: "Ananya Verma",
    area: "Hauz Khas",
    quote:
      "Loved customizing the spice level and adding roasted boondi raita. The Alphonso Mango Lassi is unreal.",
  },
];

export default function HomePage() {
  const { settings } = useStore();
  const [selectedZone, setSelectedZone] = useState(DELHI_ZONES[0]);

  return (
    <div>
      {/* 1. Full-Viewport 3D Hero */}
      <section className="relative flex min-h-[calc(100svh-4rem)] items-center overflow-hidden border-b border-white/10 bg-[#0F0F11] py-16">
        {/* Ambient 9s Hero Video */}
        <video
          autoPlay
          loop
          muted
          playsInline
          poster="/images/biryani.jpg"
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-25"
        >
          <source src="/videos/hero.mp4" type="video/mp4" />
        </video>

        {/* Ambient radial glow */}
        <div className="pointer-events-none absolute -top-32 left-1/2 h-[520px] w-[760px] -translate-x-1/2 rounded-full bg-[#FF5500]/15 blur-[140px]" />

        <div className="relative mx-auto w-full max-w-6xl px-4">
          <div className="max-w-3xl space-y-6" data-enter>
            <div className="flex flex-wrap items-center gap-3">
              <span
                className={`inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-xs font-bold ${
                  settings.is_open
                    ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-400"
                    : "border-red-500/30 bg-red-500/10 text-red-400"
                }`}
              >
                <span
                  className={`h-2 w-2 rounded-full ${
                    settings.is_open
                      ? "animate-pulse bg-emerald-400"
                      : "bg-red-400"
                  }`}
                />
                {settings.is_open ? "Kitchen Open Now" : "Kitchen Closed"}
              </span>

              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-3.5 py-1.5 text-xs font-medium text-stone-300">
                <Clock className="h-3.5 w-3.5 text-[#FF5500]" />
                Est. {settings.estimated_delivery_minutes} min in {settings.city}
              </span>
            </div>

            <Hero3DHeadline lines={["CRAFTED", "OVER FIRE"]} />

            <p className="max-w-lg text-base leading-relaxed text-stone-300 sm:text-lg">
              Authentic Delhi tandoor-fired veg &amp; non-veg classics, slow-sealed
              copper handi biryanis, pure desi ghee sweets, and kulhad drinks —
              delivered direct from our kitchen.
            </p>

            <div className="flex flex-wrap items-center gap-4 pt-2">
              <a
                href="#menu"
                className="inline-flex items-center gap-2.5 rounded-2xl bg-[#FF5500] px-7 py-4 font-display text-base font-extrabold uppercase tracking-wide text-white shadow-[0_6px_0_#9a3412,0_14px_30px_rgba(255,85,0,0.4)] transition hover:bg-[#ff681a] active:translate-y-1 active:shadow-[0_2px_0_#9a3412]"
              >
                Order Now
                <ArrowRight className="h-5 w-5" />
              </a>

              <Link
                href="/orders"
                className="inline-flex items-center gap-2 rounded-2xl border border-white/15 bg-white/5 px-6 py-4 text-sm font-semibold text-stone-200 transition hover:border-white/30 hover:bg-white/10"
              >
                Track Order
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Chef's Bestsellers */}
      <BestsellersStrip />

      {/* 4. Interactive Menu & Customization */}
      <MenuExplorer />

      {/* 5. Delhi Reviews & Delivery Radius */}
      <section className="border-t border-white/10 bg-[#121216] py-20">
        <div className="mx-auto max-w-6xl px-4">
          <div className="grid gap-12 lg:grid-cols-12">
            {/* Reviews */}
            <div className="space-y-6 lg:col-span-6" data-enter>
              <div>
                <PerspectiveFlipHeadline
                  text="4.9★ KITCHEN RATING"
                  className="text-3xl text-white sm:text-4xl"
                />
                <p className="mt-2 text-sm text-stone-400">
                  Trusted by Delhi food lovers for direct, piping-hot delivery.
                </p>
              </div>

              <div className="space-y-4">
                {REVIEWS.map((rev) => (
                  <div
                    key={rev.name}
                    className="rounded-2xl border border-white/10 bg-[#16161B] p-5"
                  >
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="font-semibold text-white">{rev.name}</p>
                        <p className="text-xs text-stone-500">{rev.area}</p>
                      </div>
                      <div className="flex gap-0.5 text-amber-400">
                        {Array.from({ length: 5 }).map((_, i) => (
                          <Star
                            key={i}
                            className="h-3.5 w-3.5 fill-amber-400"
                          />
                        ))}
                      </div>
                    </div>
                    <p className="mt-3 text-sm text-stone-300">
                      &ldquo;{rev.quote}&rdquo;
                    </p>
                  </div>
                ))}
              </div>
            </div>

            {/* Interactive Delhi Delivery Radius */}
            <div className="space-y-6 lg:col-span-6" data-enter>
              <div>
                <PerspectiveFlipHeadline
                  text="ACROSS CENTRAL & SOUTH DELHI"
                  className="text-3xl text-white sm:text-4xl"
                />
                <p className="mt-2 text-sm text-stone-400">
                  Select your neighborhood to check live kitchen dispatch times.
                </p>
              </div>

              <div className="rounded-3xl border border-white/10 bg-[#16161B] p-6">
                <div className="flex flex-wrap gap-2">
                  {DELHI_ZONES.map((zone) => {
                    const active = selectedZone.name === zone.name;
                    return (
                      <button
                        key={zone.name}
                        type="button"
                        onClick={() => setSelectedZone(zone)}
                        className={`rounded-xl border px-3.5 py-2 text-xs font-semibold transition ${
                          active
                            ? "border-[#FF5500] bg-[#FF5500]/15 text-white"
                            : "border-white/10 bg-black/40 text-stone-400 hover:border-white/25 hover:text-white"
                        }`}
                      >
                        {zone.name}
                      </button>
                    );
                  })}
                </div>

                <div className="mt-6 rounded-2xl border border-white/10 bg-black/50 p-5">
                  <div className="flex items-center gap-2 text-sm font-bold text-white">
                    <MapPin className="h-4 w-4 text-[#FF5500]" />
                    <span>{selectedZone.name}, Delhi</span>
                  </div>
                  <div className="mt-3 grid grid-cols-2 gap-4 text-xs">
                    <div>
                      <p className="text-stone-500">Estimated Arrival</p>
                      <p className="mt-1 text-base font-bold tabular-nums text-emerald-400">
                        {selectedZone.eta}
                      </p>
                    </div>
                    <div>
                      <p className="text-stone-500">Flat Delivery Fee</p>
                      <p className="mt-1 text-base font-bold tabular-nums text-amber-400">
                        {selectedZone.fee}
                      </p>
                    </div>
                  </div>
                  <a
                    href="#menu"
                    className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#FF5500] px-4 py-2.5 text-xs font-bold text-white transition hover:bg-[#ff6a1f]"
                  >
                    Order to {selectedZone.name}
                    <ArrowRight className="h-3.5 w-3.5" />
                  </a>
                </div>

                <div className="mt-5 flex items-center gap-2 text-xs text-stone-400">
                  <ShieldCheck className="h-4 w-4 text-emerald-400" />
                  <span>
                    Tamper-evident copper &amp; foil thermal packaging on every
                    order.
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
