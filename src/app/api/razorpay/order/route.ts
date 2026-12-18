import { NextResponse } from "next/server";

export const runtime = "nodejs";

// Deprecated: order creation + Razorpay order minting is handled atomically by
// POST /api/orders/create so amounts are always computed server-side.
export async function POST() {
  return NextResponse.json(
    { error: "Use POST /api/orders/create instead." },
    { status: 410 }
  );
}
