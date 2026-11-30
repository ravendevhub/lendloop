import { v } from "convex/values";
import { internal } from "./_generated/api";
import {
  internalAction,
  internalMutation,
  internalQuery,
} from "./_generated/server";
import {
  SIGNATURE_HEADER,
  TIMESTAMP_HEADER,
  signWebhookPayload,
} from "./hmac";
import { activityTypeValidator } from "./schema";

export const getLoanEventPayloadInternal = internalQuery({
  args: {
    loanId: v.id("loans"),
  },
  handler: async (ctx, args) => {
    const loan = await ctx.db.get(args.loanId);
    if (!loan) {
      return null;
    }

    const [tool, owner, borrower] = await Promise.all([
      ctx.db.get(loan.toolId),
      ctx.db.get(loan.ownerId),
      ctx.db.get(loan.borrowerId),
    ]);

    return {
      loanId: loan._id,
      toolName: tool?.name ?? loan.toolNameSnapshot,
      category: tool?.category ?? loan.toolCategorySnapshot,
      startDate: loan.startDate,
      endDate: loan.endDate,
      status: loan.status,
      ownerFirstName: (owner?.name ?? "Neighbor").split(" ")[0],
      borrowerFirstName: (borrower?.name ?? "Neighbor").split(" ")[0],
    };
  },
});

export const recordActivityInternal = internalMutation({
  args: {
    loanId: v.id("loans"),
    type: activityTypeValidator,
    message: v.string(),
    idempotencyKey: v.optional(v.string()),
    status: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    if (args.idempotencyKey) {
      const existing = await ctx.db
        .query("automationActivities")
        .withIndex("by_idempotencyKey", (q) =>
          q.eq("idempotencyKey", args.idempotencyKey!)
        )
        .unique();
      if (existing) {
        return existing._id;
      }
    }

    return await ctx.db.insert("automationActivities", {
      loanId: args.loanId,
      type: args.type,
      message: args.message,
      idempotencyKey: args.idempotencyKey,
      metadata: args.status ? { status: args.status, channel: "n8n" } : undefined,
      createdAt: Date.now(),
    });
  },
});

const EVENT_MESSAGES = {
  request_created: "Request notification sent",
  request_approved: "Approval notification sent",
  request_declined: "Decline notification sent",
  loan_returned: "Return notification sent",
} as const;

export const dispatchRequestEvent = internalAction({
  args: {
    loanId: v.id("loans"),
    event: v.union(
      v.literal("request_created"),
      v.literal("request_approved"),
      v.literal("request_declined"),
      v.literal("loan_returned")
    ),
  },
  handler: async (ctx, args) => {
    const payloadData = await ctx.runQuery(
      internal.notifications.getLoanEventPayloadInternal,
      { loanId: args.loanId }
    );
    if (!payloadData) {
      return;
    }

    const webhookUrl = process.env.N8N_REQUEST_WEBHOOK_URL?.trim();
    const webhookSecret = process.env.LENDLOOP_WEBHOOK_SECRET?.trim();

    if (!webhookUrl || !webhookSecret) {
      console.warn(
        `[LendLoop] Skipping n8n webhook dispatch for ${args.event}: N8N_REQUEST_WEBHOOK_URL or LENDLOOP_WEBHOOK_SECRET is unset.`
      );
      return;
    }

    const bodyObject = {
      event: args.event,
      loanId: payloadData.loanId,
      toolName: payloadData.toolName,
      category: payloadData.category,
      startDate: payloadData.startDate,
      endDate: payloadData.endDate,
      status: payloadData.status,
      ownerFirstName: payloadData.ownerFirstName,
      borrowerFirstName: payloadData.borrowerFirstName,
      emittedAt: new Date().toISOString(),
    };
    const rawBody = JSON.stringify(bodyObject);

    const maxAttempts = 3;
    let lastError = "Unknown error";

    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      try {
        const { timestamp, signature } = await signWebhookPayload({
          secret: webhookSecret,
          method: "POST",
          rawBody,
        });

        const response = await fetch(webhookUrl, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            [TIMESTAMP_HEADER]: timestamp,
            [SIGNATURE_HEADER]: signature,
          },
          body: rawBody,
        });

        if (response.ok) {
          await ctx.runMutation(internal.notifications.recordActivityInternal, {
            loanId: args.loanId,
            type:
              args.event === "request_created"
                ? "request_notification_sent"
                : "status_notification_sent",
            message: EVENT_MESSAGES[args.event],
            idempotencyKey: `${args.loanId}:${args.event}:${payloadData.status}`,
            status: `http_${response.status}`,
          });
          return;
        }

        lastError = `HTTP ${response.status}`;
      } catch (err) {
        lastError = err instanceof Error ? err.message : "Network error";
      }

      if (attempt < maxAttempts) {
        await new Promise((resolve) => setTimeout(resolve, attempt * 1000));
      }
    }

    console.error(
      `[LendLoop] Failed to deliver ${args.event} webhook after ${maxAttempts} attempts: ${lastError}`
    );
    await ctx.runMutation(internal.notifications.recordActivityInternal, {
      loanId: args.loanId,
      type: "notification_failed",
      message: `Notification delivery failed (${lastError})`,
      status: "failed",
    });
  },
});
