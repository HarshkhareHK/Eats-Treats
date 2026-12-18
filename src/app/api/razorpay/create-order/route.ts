import { NextResponse } from "next/server";

function isLiveRazorpayConfigured() {
  const keyId = process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID?.trim() ?? "";
  const keySecret = process.env.RAZORPAY_KEY_SECRET?.trim() ?? "";
  return (
    Boolean(keyId) &&
    Boolean(keySecret) &&
    !keyId.includes("dummy") &&
    !keyId.includes("your_") &&
    !keySecret.includes("dummy") &&
    !keySecret.includes("your_")
  );
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      amountPaise?: number;
      receipt?: string;
    };

    const amountPaise = Math.round(Number(body.amountPaise ?? 0));
    if (!Number.isFinite(amountPaise) || amountPaise < 100) {
      return NextResponse.json(
        { error: "Invalid payment amount." },
        { status: 400 }
      );
    }

    const receipt = body.receipt?.trim() || `rcpt_${Date.now()}`;

    if (!isLiveRazorpayConfigured()) {
      return NextResponse.json({
        mode: "dummy",
        orderId: `order_dummy_${Date.now()}`,
        amount: amountPaise,
        currency: "INR",
        keyId: "rzp_test_dummy",
      });
    }

    const keyId = process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID!.trim();
    const keySecret = process.env.RAZORPAY_KEY_SECRET!.trim();
    const authHeader = Buffer.from(`${keyId}:${keySecret}`).toString("base64");

    const rzpRes = await fetch("https://api.razorpay.com/v1/orders", {
      method: "POST",
      headers: {
        Authorization: `Basic ${authHeader}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        amount: amountPaise,
        currency: "INR",
        receipt,
      }),
    });

    const data = (await rzpRes.json()) as {
      id?: string;
      amount?: number;
      currency?: string;
      error?: { description?: string };
    };

    if (!rzpRes.ok || !data.id) {
      return NextResponse.json(
        {
          error:
            data.error?.description || "Failed to create Razorpay order.",
        },
        { status: 502 }
      );
    }

    return NextResponse.json({
      mode: "live",
      orderId: data.id,
      amount: data.amount ?? amountPaise,
      currency: data.currency ?? "INR",
      keyId,
    });
  } catch {
    return NextResponse.json(
      { error: "Unable to initialize payment." },
      { status: 500 }
    );
  }
}
