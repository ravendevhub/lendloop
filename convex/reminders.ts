import { v } from "convex/values";
import { internalMutation, internalQuery } from "./_generated/server";
import { diffIsoDays, getTodayUtcIsoDate, isValidIsoDate } from "./lib/auth";

export const getOverdueLoansInternal = internalQuery({
  args: {
    todayDate: v.string(),
  },
  handler: async (ctx, args) => {
    const approvedLoans = await ctx.db
      .query("loans")
      .withIndex("by_status", (q) => q.eq("status", "approved"))
      .collect();

    const overdue = approvedLoans.filter(
      (loan) =>
        loan.endDate < args.todayDate &&
        loan.lastReminderDate !== args.todayDate
    );

    const results = [];
    for (const loan of overdue) {
      const idempotencyKey = `${loan._id}:${args.todayDate}`;
      const existingAck = await ctx.db
        .query("automationActivities")
        .withIndex("by_idempotencyKey", (q) =>
          q.eq("idempotencyKey", idempotencyKey)
        )
        .unique();

      if (existingAck) {
        continue;
      }

      const [borrower, tool] = await Promise.all([
        ctx.db.get(loan.borrowerId),
        ctx.db.get(loan.toolId),
      ]);

      results.push({
        loanId: loan._id,
        toolName: tool?.name ?? loan.toolNameSnapshot,
        endDate: loan.endDate,
        daysOverdue: diffIsoDays(loan.endDate, args.todayDate),
        borrowerFirstName: (borrower?.name ?? "Neighbor").split(" ")[0],
        idempotencyKey,
      });
    }

    return results;
  },
});

export const ackOverdueReminderInternal = internalMutation({
  args: {
    loanId: v.string(),
    idempotencyKey: v.string(),
    sentAt: v.optional(v.number()),
    channel: v.optional(v.string()),
    status: v.optional(v.string()),
    workflowExecutionId: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const existing = await ctx.db
      .query("automationActivities")
      .withIndex("by_idempotencyKey", (q) =>
        q.eq("idempotencyKey", args.idempotencyKey)
      )
      .unique();

    if (existing) {
      return {
        ok: true as const,
        deduplicated: true,
        activityId: existing._id,
      };
    }

    const normalizedLoanId = ctx.db.normalizeId("loans", args.loanId);
    if (!normalizedLoanId) {
      return {
        ok: false as const,
        error: "Invalid loanId",
      };
    }

    const loan = await ctx.db.get(normalizedLoanId);
    if (!loan) {
      return {
        ok: false as const,
        error: "Loan not found",
      };
    }

    const timestamp = args.sentAt ?? Date.now();
    const keyParts = args.idempotencyKey.split(":");
    const reminderDate =
      keyParts.length >= 2 && isValidIsoDate(keyParts[1])
        ? keyParts[1]
        : getTodayUtcIsoDate(timestamp);

    const activityId = await ctx.db.insert("automationActivities", {
      loanId: loan._id,
      type: "overdue_reminder_sent",
      message: "Overdue reminder sent",
      idempotencyKey: args.idempotencyKey,
      metadata: {
        channel: args.channel,
        workflowExecutionId: args.workflowExecutionId,
        status: args.status ?? "sent",
      },
      createdAt: timestamp,
    });

    await ctx.db.patch(loan._id, {
      lastReminderAt: timestamp,
      lastReminderDate: reminderDate,
      updatedAt: Date.now(),
    });

    return {
      ok: true as const,
      deduplicated: false,
      activityId,
    };
  },
});
