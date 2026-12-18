import crypto from "node:crypto";
import { NextResponse } from "next/server";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      mode?: "live" | "dummy";
      razorpay_order_id?: string;
      razorpay_payment_id?: string;
      razorpay_signature?: string;
    };

    const orderId = body.razorpay_order_id?.trim() ?? "";
    const paymentId = body.razorpay_payment_id?.trim() ?? "";
    const signature = body.razorpay_signature?.trim() ?? "";

    if (!orderId || !paymentId) {
      return NextResponse.json(
        { verified: false, error: "Missing payment identifiers." },
        { status: 400 }
      );
    }

    const keySecret = process.env.RAZORPAY_KEY_SECRET?.trim() ?? "";

    if (body.mode === "dummy" || !keySecret || keySecret.includes("dummy")) {
      return NextResponse.json({
        verified: true,
        mode: "dummy",
        paymentId,
      });
    }

    if (!signature) {
      return NextResponse.json(
        { verified: false, error: "Missing Razorpay signature." },
        { status: 400 }
      );
    }

    const expected = crypto
      .createHmac("sha256", keySecret)
      .update(`${orderId}|${paymentId}`)
      .digest("hex");

    const isMatch =
      expected.length === signature.length &&
      crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(signature));

    if (!isMatch) {
      return NextResponse.json(
        { verified: false, error: "Payment signature verification failed." },
        { status: 400 }
      );
    }

    return NextResponse.json({
      verified: true,
      mode: "live",
      paymentId,
    });
  } catch {
    return NextResponse.json(
      { verified: false, error: "Payment verification failed." },
      { status: 500 }
    );
  }
}
