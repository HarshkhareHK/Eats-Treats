import { NextResponse } from "next/server";

export const runtime = "nodejs";

// Creates a Razorpay order server-side so the secret key never reaches the
// browser. Uses the REST API directly (no SDK dependency required).
export async function POST(request: Request) {
  const keyId = process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID;
  const keySecret = process.env.RAZORPAY_KEY_SECRET;

  if (!keyId || !keySecret) {
    return NextResponse.json(
      { error: "Razorpay is not configured on the server." },
      { status: 503 }
    );
  }

  let body: { amountPaise?: number; receipt?: string; orderNumber?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  const amountPaise = Math.round(Number(body.amountPaise));
  if (!Number.isFinite(amountPaise) || amountPaise <= 0) {
    return NextResponse.json({ error: "Invalid amount." }, { status: 400 });
  }

  const auth = Buffer.from(`${keyId}:${keySecret}`).toString("base64");

  try {
    const res = await fetch("https://api.razorpay.com/v1/orders", {
      method: "POST",
      headers: {
        Authorization: `Basic ${auth}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        amount: amountPaise, // Razorpay amounts are in paise
        currency: "INR",
        receipt: body.receipt?.slice(0, 40) || `rcpt_${Date.now()}`,
        notes: body.orderNumber ? { order_number: body.orderNumber } : undefined,
      }),
    });

    const data = (await res.json()) as {
      id?: string;
      amount?: number;
      currency?: string;
      error?: { description?: string };
    };

    if (!res.ok || !data.id) {
      return NextResponse.json(
        { error: data.error?.description || "Failed to create Razorpay order." },
        { status: 502 }
      );
    }

    return NextResponse.json({
      orderId: data.id,
      amount: data.amount,
      currency: data.currency,
      keyId,
    });
  } catch {
    return NextResponse.json(
      { error: "Could not reach the payment gateway." },
      { status: 502 }
    );
  }
}
