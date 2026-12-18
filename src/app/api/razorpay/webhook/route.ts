import { NextResponse } from "next/server";
import crypto from "node:crypto";
import { createClient } from "@supabase/supabase-js";

export const runtime = "nodejs";

// Razorpay webhook — the authoritative, out-of-band confirmation of payment.
// Configure it in the Razorpay dashboard pointing at /api/razorpay/webhook with
// the `payment.captured` event and a webhook secret (RAZORPAY_WEBHOOK_SECRET).
export async function POST(request: Request) {
  const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET;
  if (!webhookSecret) {
    return NextResponse.json(
      { error: "Webhook secret not configured." },
      { status: 503 }
    );
  }

  const signature = request.headers.get("x-razorpay-signature");
  const rawBody = await request.text();

  if (!signature) {
    return NextResponse.json({ error: "Missing signature." }, { status: 400 });
  }

  const expected = crypto
    .createHmac("sha256", webhookSecret)
    .update(rawBody)
    .digest("hex");

  const valid =
    expected.length === signature.length &&
    crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(signature));

  if (!valid) {
    return NextResponse.json({ error: "Invalid signature." }, { status: 401 });
  }

  let event: {
    event?: string;
    payload?: {
      payment?: {
        entity?: {
          id?: string;
          order_id?: string;
          notes?: { order_number?: string };
        };
      };
    };
  };
  try {
    event = JSON.parse(rawBody);
  } catch {
    return NextResponse.json({ error: "Invalid payload." }, { status: 400 });
  }

  const payment = event.payload?.payment?.entity;
  const isPaid =
    event.event === "payment.captured" || event.event === "order.paid";

  if (isPaid && payment?.order_id) {
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

    // Service-role client bypasses RLS so the gateway can mark the order paid.
    if (supabaseUrl && serviceKey) {
      const admin = createClient(supabaseUrl, serviceKey, {
        auth: { persistSession: false },
      });

      const update = {
        payment_status: "paid" as const,
        razorpay_payment_id: payment.id ?? null,
      };

      // Match by the Razorpay order id we stored on checkout; fall back to the
      // order_number we passed in the Razorpay order notes.
      const byOrderId = await admin
        .from("orders")
        .update(update)
        .eq("razorpay_order_id", payment.order_id)
        .select("id");

      if (!byOrderId.data?.length && payment.notes?.order_number) {
        await admin
          .from("orders")
          .update(update)
          .eq("order_number", payment.notes.order_number);
      }
    }
  }

  // Always 200 so Razorpay does not retry a well-formed, verified event.
  return NextResponse.json({ received: true });
}
