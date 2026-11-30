import assert from "node:assert/strict";
import test from "node:test";
import {
  constantTimeEqualBytes,
  signWebhookPayload,
  verifyWebhookSignature,
} from "../convex/hmac.ts";

test("signWebhookPayload and verifyWebhookSignature succeed for valid POST payload", async () => {
  const secret = "test-secret-key-123";
  const body = JSON.stringify({ event: "request_created", loanId: "loan_1" });
  const now = 1_760_000_000;

  const { timestamp, signature } = await signWebhookPayload({
    secret,
    method: "POST",
    rawBody: body,
    timestampSeconds: now,
  });

  const result = await verifyWebhookSignature({
    secret,
    method: "POST",
    rawBody: body,
    signatureHeader: signature,
    timestampHeader: timestamp,
    nowSeconds: now + 30,
  });

  assert.equal(result.ok, true);
});

test("verifyWebhookSignature rejects tampered body", async () => {
  const secret = "test-secret-key-123";
  const now = 1_760_000_000;

  const { timestamp, signature } = await signWebhookPayload({
    secret,
    method: "POST",
    rawBody: JSON.stringify({ loanId: "loan_1" }),
    timestampSeconds: now,
  });

  const result = await verifyWebhookSignature({
    secret,
    method: "POST",
    rawBody: JSON.stringify({ loanId: "loan_2" }),
    signatureHeader: signature,
    timestampHeader: timestamp,
    nowSeconds: now,
  });

  assert.equal(result.ok, false);
});

test("verifyWebhookSignature rejects expired timestamp outside 300s window", async () => {
  const secret = "test-secret-key-123";
  const now = 1_760_000_000;

  const { timestamp, signature } = await signWebhookPayload({
    secret,
    method: "GET",
    rawBody: "",
    timestampSeconds: now - 301,
  });

  const result = await verifyWebhookSignature({
    secret,
    method: "GET",
    rawBody: "",
    signatureHeader: signature,
    timestampHeader: timestamp,
    nowSeconds: now,
  });

  assert.equal(result.ok, false);
});

test("constantTimeEqualBytes checks lengths and contents", () => {
  assert.equal(
    constantTimeEqualBytes(new Uint8Array([1, 2, 3]), new Uint8Array([1, 2, 3])),
    true
  );
  assert.equal(
    constantTimeEqualBytes(new Uint8Array([1, 2, 3]), new Uint8Array([1, 2, 4])),
    false
  );
  assert.equal(
    constantTimeEqualBytes(new Uint8Array([1, 2]), new Uint8Array([1, 2, 3])),
    false
  );
});
