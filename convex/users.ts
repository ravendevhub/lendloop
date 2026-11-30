import { v } from "convex/values";
import { internalMutation, mutation, query } from "./_generated/server";
import { getOptionalCurrentUser, requireAuthIdentity } from "./lib/auth";

function parseConfiguredAdminIds(): Set<string> {
  const raw = process.env.ADMIN_CLERK_IDS ?? "";
  return new Set(
    raw
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean)
  );
}

export const syncCurrentUser = mutation({
  args: {},
  handler: async (ctx) => {
    const identity = await requireAuthIdentity(ctx);
    const adminIds = parseConfiguredAdminIds();
    const isConfiguredAdmin = adminIds.has(identity.subject);

    const displayName =
      identity.name?.trim() ||
      identity.nickname?.trim() ||
      identity.preferredUsername?.trim() ||
      identity.email?.split("@")[0] ||
      "Neighbor";

    const existing = await ctx.db
      .query("users")
      .withIndex("by_clerkId", (q) => q.eq("clerkId", identity.subject))
      .unique();

    if (existing) {
      await ctx.db.patch(existing._id, {
        name: displayName,
        email: identity.email ?? existing.email,
        tokenIdentifier: identity.tokenIdentifier,
        role: isConfiguredAdmin ? "admin" : existing.role,
      });
      return existing._id;
    }

    return await ctx.db.insert("users", {
      clerkId: identity.subject,
      tokenIdentifier: identity.tokenIdentifier,
      name: displayName,
      email: identity.email,
      role: isConfiguredAdmin ? "admin" : "user",
      trustedLender: false,
      createdAt: Date.now(),
    });
  },
});

export const currentUser = query({
  args: {},
  handler: async (ctx) => {
    const user = await getOptionalCurrentUser(ctx);
    if (!user) {
      return null;
    }
    return {
      _id: user._id,
      name: user.name,
      role: user.role,
      trustedLender: user.trustedLender,
    };
  },
});

/**
 * Administrative role management via Convex CLI (`npx convex run users:setRoleInternal`).
 * Intentionally internal-only so clients can never escalate privileges.
 */
export const setRoleInternal = internalMutation({
  args: {
    clerkId: v.string(),
    role: v.union(v.literal("admin"), v.literal("user")),
  },
  handler: async (ctx, args) => {
    const user = await ctx.db
      .query("users")
      .withIndex("by_clerkId", (q) => q.eq("clerkId", args.clerkId))
      .unique();

    if (!user) {
      throw new Error(`No user found with clerkId: ${args.clerkId}`);
    }

    await ctx.db.patch(user._id, { role: args.role });
    return { userId: user._id, role: args.role };
  },
});
