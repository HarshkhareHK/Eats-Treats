import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { getPayUConfig, verifyPayUResponseHash } from "@/lib/payu";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const config = getPayUConfig();
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!config || !supabaseUrl || !serviceKey) {
    return NextResponse.json(
      { error: "PayU webhook or Supabase service role is not configured." },
      { status: 503 }
    );
  }

  const contentType = request.headers.get("content-type") ?? "";
  const fields: Record<string, string> = {};
  if (contentType.includes("application/json")) {
    const json = (await request.json().catch(() => ({}))) as Record<
      string,
      unknown
    >;
    for (const [k, v] of Object.entries(json)) {
      if (v !== undefined && v !== null) fields[k] = String(v);
    }
  } else {
    const form = await request.formData();
    form.forEach((value, key) => {
      fields[key] = typeof value === "string" ? value : "";
    });
  }

  const hashOk = verifyPayUResponseHash(
    {
      key: fields.key ?? "",
      txnid: fields.txnid ?? "",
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
    return NextResponse.json({ error: "Invalid PayU hash." }, { status: 400 });
  }

  if (fields.status?.trim().toLowerCase() !== "success") {
    return NextResponse.json({ ok: true, ignored: true });
  }

  const admin = createClient(supabaseUrl, serviceKey, {
    auth: { persistSession: false },
  });

  const orderId = fields.udf1?.trim() ?? "";
  const txnid = fields.txnid?.trim() ?? "";
  const mihpayid = fields.mihpayid?.trim() ?? "";

  const query = orderId
    ? admin.from("orders").select("id, total_paise").eq("id", orderId).maybeSingle()
    : admin
        .from("orders")
        .select("id, total_paise")
        .eq("payu_txnid", txnid)
        .maybeSingle();

  const { data: orderRow } = await query;
  if (!orderRow) {
    return NextResponse.json({ error: "Order not found." }, { status: 404 });
  }

  const expectedRupees = (Number(orderRow.total_paise) / 100).toFixed(2);
  const paidRupees = Number(fields.amount ?? 0).toFixed(2);
  if (expectedRupees !== paidRupees) {
    return NextResponse.json({ error: "Amount mismatch." }, { status: 400 });
  }

  const { error } = await admin
    .from("orders")
    .update({
      payment_status: "paid",
      payu_txnid: txnid || null,
      payu_mihpayid: mihpayid || null,
    })
    .eq("id", orderRow.id);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}
