import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { requireAdminUser } from "./lib/auth";
import { hydrateLoans } from "./lib/loans";

export const listAllLoans = query({
  args: {},
  handler: async (ctx) => {
    await requireAdminUser(ctx);
    const loans = await ctx.db.query("loans").order("desc").collect();
    return await hydrateLoans(ctx, loans);
  },
});

export const listUsers = query({
  args: {},
  handler: async (ctx) => {
    await requireAdminUser(ctx);
    const users = await ctx.db.query("users").order("desc").collect();
    return users.map((u) => ({
      _id: u._id,
      name: u.name,
      role: u.role,
      trustedLender: u.trustedLender,
      createdAt: u.createdAt,
    }));
  },
});

export const toggleTrustedLender = mutation({
  args: {
    userId: v.id("users"),
  },
  handler: async (ctx, args) => {
    await requireAdminUser(ctx);
    const targetUser = await ctx.db.get(args.userId);
    if (!targetUser) {
      throw new Error("User not found");
    }

    const nextValue = !targetUser.trustedLender;
    await ctx.db.patch(targetUser._id, {
      trustedLender: nextValue,
    });

    return {
      userId: targetUser._id,
      trustedLender: nextValue,
    };
  },
});
