import { v } from "convex/values";
import { internal } from "./_generated/api";
import { mutation, query } from "./_generated/server";
import { isValidIsoDate, requireCurrentUser } from "./lib/auth";
import { datesOverlap, hydrateLoans } from "./lib/loans";

export const requestBorrow = mutation({
  args: {
    toolId: v.id("tools"),
    startDate: v.string(),
    endDate: v.string(),
    note: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const borrower = await requireCurrentUser(ctx);

    if (!isValidIsoDate(args.startDate) || !isValidIsoDate(args.endDate)) {
      throw new Error("Dates must be valid YYYY-MM-DD strings");
    }
    if (args.startDate > args.endDate) {
      throw new Error("End date must be on or after start date");
    }

    const cleanNote = args.note?.trim();
    if (cleanNote && cleanNote.length > 200) {
      throw new Error("Request note must be 200 characters or fewer");
    }

    const tool = await ctx.db.get(args.toolId);
    if (!tool) {
      throw new Error("Tool not found");
    }
    if (tool.ownerId === borrower._id) {
      throw new Error("You cannot request to borrow your own tool");
    }
    if (!tool.isAvailable) {
      throw new Error("This tool is currently borrowed and unavailable");
    }

    const existingLoans = await ctx.db
      .query("loans")
      .withIndex("by_toolId", (q) => q.eq("toolId", tool._id))
      .collect();

    const duplicatePending = existingLoans.some(
      (loan) =>
        loan.borrowerId === borrower._id && loan.status === "pending"
    );
    if (duplicatePending) {
      throw new Error("You already have a pending borrow request for this tool");
    }

    const hasOverlappingApproved = existingLoans.some(
      (loan) =>
        loan.status === "approved" &&
        datesOverlap(loan.startDate, loan.endDate, args.startDate, args.endDate)
    );
    if (hasOverlappingApproved) {
      throw new Error("Tool already has an approved loan during these dates");
    }

    const now = Date.now();
    const loanId = await ctx.db.insert("loans", {
      toolId: tool._id,
      toolNameSnapshot: tool.name,
      toolCategorySnapshot: tool.category,
      ownerId: tool.ownerId,
      borrowerId: borrower._id,
      startDate: args.startDate,
      endDate: args.endDate,
      status: "pending",
      note: cleanNote || undefined,
      createdAt: now,
      updatedAt: now,
    });

    await ctx.scheduler.runAfter(
      0,
      internal.notifications.dispatchRequestEvent,
      {
        loanId,
        event: "request_created",
      }
    );

    return loanId;
  },
});

export const respondToRequest = mutation({
  args: {
    loanId: v.id("loans"),
    decision: v.union(v.literal("approved"), v.literal("declined")),
  },
  handler: async (ctx, args) => {
    const currentUser = await requireCurrentUser(ctx);
    const loan = await ctx.db.get(args.loanId);
    if (!loan) {
      throw new Error("Borrow request not found");
    }
    if (loan.ownerId !== currentUser._id) {
      throw new Error(
        "Forbidden: only the tool owner can approve or decline requests"
      );
    }
    if (loan.status !== "pending") {
      throw new Error("Only pending requests can be approved or declined");
    }

    const now = Date.now();
    if (args.decision === "approved") {
      const tool = await ctx.db.get(loan.toolId);
      if (!tool) {
        throw new Error("Tool no longer exists");
      }
      if (!tool.isAvailable) {
        throw new Error(
          "Tool is already marked borrowed. Mark the active loan returned first."
        );
      }
      await ctx.db.patch(tool._id, {
        isAvailable: false,
        updatedAt: now,
      });
    }

    await ctx.db.patch(loan._id, {
      status: args.decision,
      updatedAt: now,
    });

    await ctx.scheduler.runAfter(
      0,
      internal.notifications.dispatchRequestEvent,
      {
        loanId: loan._id,
        event:
          args.decision === "approved"
            ? "request_approved"
            : "request_declined",
      }
    );

    return loan._id;
  },
});

export const markReturned = mutation({
  args: {
    loanId: v.id("loans"),
  },
  handler: async (ctx, args) => {
    const currentUser = await requireCurrentUser(ctx);
    const loan = await ctx.db.get(args.loanId);
    if (!loan) {
      throw new Error("Loan not found");
    }
    if (loan.ownerId !== currentUser._id) {
      throw new Error("Forbidden: only the tool owner can mark a loan returned");
    }
    if (loan.status !== "approved") {
      throw new Error("Only approved loans can be marked returned");
    }

    const now = Date.now();
    await ctx.db.patch(loan._id, {
      status: "returned",
      updatedAt: now,
    });

    const tool = await ctx.db.get(loan.toolId);
    if (tool) {
      await ctx.db.patch(tool._id, {
        isAvailable: true,
        updatedAt: now,
      });
    }

    await ctx.scheduler.runAfter(
      0,
      internal.notifications.dispatchRequestEvent,
      {
        loanId: loan._id,
        event: "loan_returned",
      }
    );

    return loan._id;
  },
});

export const listMyRequests = query({
  args: {},
  handler: async (ctx) => {
    const currentUser = await requireCurrentUser(ctx);
    const loans = await ctx.db
      .query("loans")
      .withIndex("by_borrowerId", (q) => q.eq("borrowerId", currentUser._id))
      .order("desc")
      .collect();

    return await hydrateLoans(ctx, loans);
  },
});

export const listIncomingRequests = query({
  args: {},
  handler: async (ctx) => {
    const currentUser = await requireCurrentUser(ctx);
    const loans = await ctx.db
      .query("loans")
      .withIndex("by_ownerId", (q) => q.eq("ownerId", currentUser._id))
      .order("desc")
      .collect();

    return await hydrateLoans(ctx, loans);
  },
});
