import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { getPayUConfig, verifyPayUResponseHash } from "@/lib/payu";

export const runtime = "nodejs";

function getBaseUrl(request: Request): string {
  const url = new URL(request.url);
  const forwardedHost = request.headers.get("x-forwarded-host");
  const forwardedProto = request.headers.get("x-forwarded-proto") ?? "https";
  if (forwardedHost) {
    return `${forwardedProto}://${forwardedHost}`;
  }
  return url.origin;
}

async function parsePayUPayload(request: Request): Promise<Record<string, string>> {
  const contentType = request.headers.get("content-type") ?? "";
  if (contentType.includes("application/json")) {
    const json = (await request.json().catch(() => ({}))) as Record<
      string,
      unknown
    >;
    const out: Record<string, string> = {};
    for (const [k, v] of Object.entries(json)) {
      if (v !== undefined && v !== null) out[k] = String(v);
    }
    return out;
  }

  const form = await request.formData();
  const out: Record<string, string> = {};
  form.forEach((value, key) => {
    out[key] = typeof value === "string" ? value : "";
  });
  return out;
}

export async function POST(request: Request) {
  const baseUrl = getBaseUrl(request);
  const config = getPayUConfig();
  if (!config) {
    return NextResponse.redirect(
      new URL("/checkout?payu_error=PayU+is+not+configured", baseUrl),
      303
    );
  }

  const fields = await parsePayUPayload(request);
  const orderId = fields.udf1?.trim() ?? "";
  const txnid = fields.txnid?.trim() ?? "";
  const mihpayid = fields.mihpayid?.trim() ?? "";
  const status = fields.status?.trim().toLowerCase() ?? "";

  const hashOk = verifyPayUResponseHash(
    {
      key: fields.key ?? "",
      txnid,
      amount: fields.amount ?? "",
      productinfo: fields.productinfo ?? "",
      firstname: fields.firstname ?? "",
      email: fields.email ?? "",
      status: fields.status ?? "",
      hash: fields.hash ?? "",
      udf1: fields.udf1 ?? "",
      udf2: fields.udf2 ?? "",
      udf3: fields.udf3 ?? "",
      udf4: fields.udf4 ?? "",
      udf5: fields.udf5 ?? "",
      additionalCharges: fields.additionalCharges,
    },
    config.salt
  );

  if (!hashOk) {
    return NextResponse.redirect(
      new URL(
        "/checkout?payu_error=Payment+signature+verification+failed",
        baseUrl
      ),
      303
    );
  }

  if (status !== "success") {
    const reason =
      fields.error_Message || fields.field9 || "Payment was cancelled or failed.";
    return NextResponse.redirect(
      new URL(`/checkout?payu_error=${encodeURIComponent(reason)}`, baseUrl),
      303
    );
  }

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (supabaseUrl && serviceKey) {
    const admin = createClient(supabaseUrl, serviceKey, {
      auth: { persistSession: false },
    });

    // Verify paid amount matches stored order total before marking paid
    const query = orderId
      ? admin.from("orders").select("id, total_paise").eq("id", orderId).maybeSingle()
      : admin
          .from("orders")
          .select("id, total_paise")
          .eq("payu_txnid", txnid)
          .maybeSingle();

    const { data: orderRow } = await query;
    if (orderRow) {
      const expectedRupees = (Number(orderRow.total_paise) / 100).toFixed(2);
      const paidRupees = Number(fields.amount ?? 0).toFixed(2);
      if (expectedRupees !== paidRupees) {
        return NextResponse.redirect(
          new URL("/checkout?payu_error=Payment+amount+mismatch", baseUrl),
          303
        );
      }

      await admin
        .from("orders")
        .update({
          payment_status: "paid",
          payu_txnid: txnid || null,
          payu_mihpayid: mihpayid || null,
        })
        .eq("id", orderRow.id);

      return NextResponse.redirect(
        new URL(`/orders/${orderRow.id}?clearCart=1`, baseUrl),
        303
      );
    }
  }

  if (orderId) {
    return NextResponse.redirect(
      new URL(`/orders/${orderId}?clearCart=1`, baseUrl),
      303
    );
  }

  return NextResponse.redirect(new URL("/orders", baseUrl), 303);
}
