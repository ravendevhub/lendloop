import { httpRouter } from "convex/server";
import { internal } from "./_generated/api";
import { httpAction } from "./_generated/server";
import {
  SIGNATURE_HEADER,
  TIMESTAMP_HEADER,
  verifyWebhookSignature,
} from "./hmac";
import { getTodayUtcIsoDate } from "./lib/auth";

const http = httpRouter();

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "Content-Type": "application/json",
    },
  });
}

async function authorizeInboundRequest(request: Request, rawBody: string) {
  const secret = process.env.LENDLOOP_WEBHOOK_SECRET?.trim() ?? "";
  return await verifyWebhookSignature({
    secret,
    method: request.method,
    rawBody,
    signatureHeader: request.headers.get(SIGNATURE_HEADER),
    timestampHeader: request.headers.get(TIMESTAMP_HEADER),
  });
}

http.route({
  path: "/api/overdue-loans",
  method: "GET",
  handler: httpAction(async (ctx, request) => {
    const authResult = await authorizeInboundRequest(request, "");
    if (!authResult.ok) {
      return jsonResponse({ error: authResult.reason }, 401);
    }

    const todayDate = getTodayUtcIsoDate();
    const loans = await ctx.runQuery(
      internal.reminders.getOverdueLoansInternal,
      { todayDate }
    );

    return jsonResponse({
      generatedAt: new Date().toISOString(),
      todayDate,
      count: loans.length,
      loans,
    });
  }),
});

http.route({
  path: "/api/reminders/ack",
  method: "POST",
  handler: httpAction(async (ctx, request) => {
    const rawBody = await request.text();
    const authResult = await authorizeInboundRequest(request, rawBody);
    if (!authResult.ok) {
      return jsonResponse({ error: authResult.reason }, 401);
    }

    let parsed: {
      loanId?: unknown;
      idempotencyKey?: unknown;
      sentAt?: unknown;
      channel?: unknown;
      status?: unknown;
      workflowExecutionId?: unknown;
    };

    try {
      parsed = JSON.parse(rawBody);
    } catch {
      return jsonResponse({ error: "Invalid JSON payload" }, 400);
    }

    if (
      typeof parsed.loanId !== "string" ||
      !parsed.loanId.trim() ||
      typeof parsed.idempotencyKey !== "string" ||
      !parsed.idempotencyKey.trim()
    ) {
      return jsonResponse(
        { error: "loanId and idempotencyKey are required strings" },
        400
      );
    }

    const result = await ctx.runMutation(
      internal.reminders.ackOverdueReminderInternal,
      {
        loanId: parsed.loanId.trim(),
        idempotencyKey: parsed.idempotencyKey.trim(),
        sentAt: typeof parsed.sentAt === "number" ? parsed.sentAt : undefined,
        channel:
          typeof parsed.channel === "string" ? parsed.channel : undefined,
        status: typeof parsed.status === "string" ? parsed.status : undefined,
        workflowExecutionId:
          typeof parsed.workflowExecutionId === "string"
            ? parsed.workflowExecutionId
            : undefined,
      }
    );

    if (!result.ok) {
      return jsonResponse({ error: result.error }, 404);
    }

    return jsonResponse(result, 200);
  }),
});

export default http;
