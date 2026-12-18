import crypto from "node:crypto";

export interface PayUConfig {
  key: string;
  salt: string;
  actionUrl: string;
}

export function getPayUConfig(): PayUConfig | null {
  const key =
    process.env.PAYU_MERCHANT_KEY?.trim() ||
    process.env.NEXT_PUBLIC_PAYU_KEY?.trim() ||
    "";
  const salt = process.env.PAYU_MERCHANT_SALT?.trim() || "";
  if (!key || !salt) return null;

  const isLive = process.env.PAYU_ENV?.trim().toLowerCase() === "live";
  const actionUrl = isLive
    ? "https://secure.payu.in/_payment"
    : "https://test.payu.in/_payment";

  return { key, salt, actionUrl };
}

export interface PayURequestParams {
  key: string;
  txnid: string;
  amount: string;
  productinfo: string;
  firstname: string;
  email: string;
  udf1?: string;
  udf2?: string;
  udf3?: string;
  udf4?: string;
  udf5?: string;
}

export function computePayURequestHash(
  params: PayURequestParams,
  salt: string
): string {
  // PayU India SHA-512 request hash:
  // key|txnid|amount|productinfo|firstname|email|udf1|udf2|udf3|udf4|udf5||||||SALT
  const str = [
    params.key,
    params.txnid,
    params.amount,
    params.productinfo,
    params.firstname,
    params.email,
    params.udf1 ?? "",
    params.udf2 ?? "",
    params.udf3 ?? "",
    params.udf4 ?? "",
    params.udf5 ?? "",
    "",
    "",
    "",
    "",
    "",
    salt,
  ].join("|");

  return crypto.createHash("sha512").update(str).digest("hex");
}

export interface PayUResponseParams {
  key: string;
  txnid: string;
  amount: string;
  productinfo: string;
  firstname: string;
  email: string;
  status: string;
  hash: string;
  udf1?: string;
  udf2?: string;
  udf3?: string;
  udf4?: string;
  udf5?: string;
  additionalCharges?: string;
}

export function verifyPayUResponseHash(
  params: PayUResponseParams,
  salt: string
): boolean {
  if (!params.hash) return false;

  const core = [
    salt,
    params.status,
    "",
    "",
    "",
    "",
    "",
    params.udf5 ?? "",
    params.udf4 ?? "",
    params.udf3 ?? "",
    params.udf2 ?? "",
    params.udf1 ?? "",
    params.email,
    params.firstname,
    params.productinfo,
    params.amount,
    params.txnid,
    params.key,
  ].join("|");

  const str = params.additionalCharges
    ? `${params.additionalCharges}|${core}`
    : core;

  const expected = crypto.createHash("sha512").update(str).digest("hex");
  const expectedBuf = Buffer.from(expected, "utf8");
  const receivedBuf = Buffer.from(params.hash.toLowerCase(), "utf8");

  return (
    expectedBuf.length === receivedBuf.length &&
    crypto.timingSafeEqual(expectedBuf, receivedBuf)
  );
}
