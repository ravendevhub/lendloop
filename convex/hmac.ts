const encoder = new TextEncoder();

export const MAX_TIMESTAMP_DRIFT_SECONDS = 300;
export const SIGNATURE_HEADER = "X-LendLoop-Signature";
export const TIMESTAMP_HEADER = "X-LendLoop-Timestamp";

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

function hexToBytes(hex: string): Uint8Array | null {
  if (hex.length === 0 || hex.length % 2 !== 0 || !/^[0-9a-f]+$/i.test(hex)) {
    return null;
  }
  const out = new Uint8Array(hex.length / 2);
  for (let i = 0; i < out.length; i++) {
    out[i] = Number.parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  }
  return out;
}

/**
 * Constant-time comparison of two byte arrays.
 * Avoids early return on content mismatch so timing does not leak prefix bytes.
 */
export function constantTimeEqualBytes(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) {
    return false;
  }
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a[i] ^ b[i];
  }
  return diff === 0;
}

export function buildCanonicalPayload(
  timestampSeconds: string,
  method: string,
  rawBody: string
): string {
  return `${timestampSeconds}.${method.toUpperCase()}:${rawBody}`;
}

async function importHmacKey(secret: string): Promise<CryptoKey> {
  return crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
}

export async function signWebhookPayload(options: {
  secret: string;
  method: string;
  rawBody: string;
  timestampSeconds?: number;
}): Promise<{ timestamp: string; signature: string }> {
  const timestamp = String(
    options.timestampSeconds ?? Math.floor(Date.now() / 1000)
  );
  const message = buildCanonicalPayload(
    timestamp,
    options.method,
    options.rawBody
  );
  const key = await importHmacKey(options.secret);
  const sigBuffer = await crypto.subtle.sign(
    "HMAC",
    key,
    encoder.encode(message)
  );
  const hex = bytesToHex(new Uint8Array(sigBuffer));
  return {
    timestamp,
    signature: `sha256=${hex}`,
  };
}

export type VerifyResult =
  | { ok: true; timestampSeconds: number }
  | { ok: false; reason: string };

export async function verifyWebhookSignature(options: {
  secret: string;
  method: string;
  rawBody: string;
  signatureHeader: string | null;
  timestampHeader: string | null;
  nowSeconds?: number;
}): Promise<VerifyResult> {
  if (!options.secret) {
    return { ok: false, reason: "Webhook secret is not configured" };
  }
  if (!options.timestampHeader || !options.signatureHeader) {
    return { ok: false, reason: "Missing signature or timestamp header" };
  }

  if (!/^\d+$/.test(options.timestampHeader.trim())) {
    return { ok: false, reason: "Invalid timestamp header" };
  }
  const ts = Number.parseInt(options.timestampHeader.trim(), 10);
  const now = options.nowSeconds ?? Math.floor(Date.now() / 1000);
  if (Math.abs(now - ts) > MAX_TIMESTAMP_DRIFT_SECONDS) {
    return { ok: false, reason: "Signature timestamp outside allowed window" };
  }

  const trimmedSig = options.signatureHeader.trim();
  if (!trimmedSig.startsWith("sha256=")) {
    return { ok: false, reason: "Malformed signature prefix" };
  }
  const providedHex = trimmedSig.slice("sha256=".length);
  const providedBytes = hexToBytes(providedHex);
  if (!providedBytes) {
    return { ok: false, reason: "Malformed signature hex" };
  }

  const message = buildCanonicalPayload(
    String(ts),
    options.method,
    options.rawBody
  );
  const key = await importHmacKey(options.secret);
  const expectedBuffer = await crypto.subtle.sign(
    "HMAC",
    key,
    encoder.encode(message)
  );
  const expectedBytes = new Uint8Array(expectedBuffer);

  if (!constantTimeEqualBytes(expectedBytes, providedBytes)) {
    return { ok: false, reason: "Invalid HMAC signature" };
  }

  return { ok: true, timestampSeconds: ts };
}
