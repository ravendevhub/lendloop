import { v } from "convex/values";
import type { Doc, Id } from "./_generated/dataModel";
import { mutation, query } from "./_generated/server";
import { requireCurrentUser } from "./lib/auth";
import { toolCategoryValidator, toolConditionValidator } from "./schema";

function validateToolInput(name: string, shortDescription: string) {
  const cleanName = name.trim();
  const cleanDescription = shortDescription.trim();
  if (cleanName.length < 2 || cleanName.length > 80) {
    throw new Error("Tool name must be between 2 and 80 characters");
  }
  if (cleanDescription.length < 4 || cleanDescription.length > 240) {
    throw new Error("Short description must be between 4 and 240 characters");
  }
  return { cleanName, cleanDescription };
}

/**
 * Public unauthenticated listing query.
 * Strictly returns ONLY `_id`, `name`, and `category` for available tools — zero owner PII or details.
 */
export const listPublicTools = query({
  args: {},
  handler: async (ctx) => {
    const availableTools = await ctx.db
      .query("tools")
      .withIndex("by_isAvailable", (q) => q.eq("isAvailable", true))
      .order("desc")
      .collect();

    return availableTools.map((tool) => ({
      _id: tool._id,
      name: tool.name,
      category: tool.category,
    }));
  },
});

export const listAuthenticatedTools = query({
  args: {
    category: v.optional(toolCategoryValidator),
    onlyAvailable: v.optional(v.boolean()),
  },
  handler: async (ctx, args) => {
    const currentUser = await requireCurrentUser(ctx);

    const rawTools = args.category
      ? await ctx.db
          .query("tools")
          .withIndex("by_category", (q) => q.eq("category", args.category!))
          .order("desc")
          .collect()
      : await ctx.db.query("tools").order("desc").collect();

    const tools = args.onlyAvailable
      ? rawTools.filter((tool) => tool.isAvailable)
      : rawTools;

    const ownerIds = Array.from(new Set(tools.map((t) => t.ownerId)));
    const owners = await Promise.all(ownerIds.map((id) => ctx.db.get(id)));
    const ownerMap = new Map<Id<"users">, Doc<"users">>();
    for (const owner of owners) {
      if (owner) {
        ownerMap.set(owner._id, owner);
      }
    }

    return tools.map((tool) => {
      const owner = ownerMap.get(tool.ownerId);
      return {
        _id: tool._id,
        name: tool.name,
        category: tool.category,
        condition: tool.condition,
        shortDescription: tool.shortDescription,
        isAvailable: tool.isAvailable,
        createdAt: tool.createdAt,
        updatedAt: tool.updatedAt,
        isMine: tool.ownerId === currentUser._id,
        ownerName: owner?.name ?? "Neighbor",
        ownerTrustedLender: owner?.trustedLender ?? false,
      };
    });
  },
});

export const listMyListings = query({
  args: {},
  handler: async (ctx) => {
    const currentUser = await requireCurrentUser(ctx);

    const myTools = await ctx.db
      .query("tools")
      .withIndex("by_ownerId", (q) => q.eq("ownerId", currentUser._id))
      .order("desc")
      .collect();

    const myIncomingLoans = await ctx.db
      .query("loans")
      .withIndex("by_ownerId", (q) => q.eq("ownerId", currentUser._id))
      .collect();

    const pendingCounts = new Map<Id<"tools">, number>();
    for (const loan of myIncomingLoans) {
      if (loan.status === "pending") {
        pendingCounts.set(loan.toolId, (pendingCounts.get(loan.toolId) ?? 0) + 1);
      }
    }

    return myTools.map((tool) => ({
      _id: tool._id,
      name: tool.name,
      category: tool.category,
      condition: tool.condition,
      shortDescription: tool.shortDescription,
      isAvailable: tool.isAvailable,
      createdAt: tool.createdAt,
      updatedAt: tool.updatedAt,
      pendingRequestCount: pendingCounts.get(tool._id) ?? 0,
    }));
  },
});

export const createTool = mutation({
  args: {
    name: v.string(),
    category: toolCategoryValidator,
    condition: toolConditionValidator,
    shortDescription: v.string(),
  },
  handler: async (ctx, args) => {
    const currentUser = await requireCurrentUser(ctx);
    const { cleanName, cleanDescription } = validateToolInput(
      args.name,
      args.shortDescription
    );
    const now = Date.now();

    return await ctx.db.insert("tools", {
      ownerId: currentUser._id,
      name: cleanName,
      category: args.category,
      condition: args.condition,
      shortDescription: cleanDescription,
      isAvailable: true,
      createdAt: now,
      updatedAt: now,
    });
  },
});

export const updateTool = mutation({
  args: {
    toolId: v.id("tools"),
    name: v.string(),
    category: toolCategoryValidator,
    condition: toolConditionValidator,
    shortDescription: v.string(),
  },
  handler: async (ctx, args) => {
    const currentUser = await requireCurrentUser(ctx);
    const tool = await ctx.db.get(args.toolId);
    if (!tool) {
      throw new Error("Tool not found");
    }
    if (tool.ownerId !== currentUser._id) {
      throw new Error("Forbidden: you can only edit your own listings");
    }

    const { cleanName, cleanDescription } = validateToolInput(
      args.name,
      args.shortDescription
    );

    await ctx.db.patch(tool._id, {
      name: cleanName,
      category: args.category,
      condition: args.condition,
      shortDescription: cleanDescription,
      updatedAt: Date.now(),
    });

    return tool._id;
  },
});

export const deleteTool = mutation({
  args: {
    toolId: v.id("tools"),
  },
  handler: async (ctx, args) => {
    const currentUser = await requireCurrentUser(ctx);
    const tool = await ctx.db.get(args.toolId);
    if (!tool) {
      throw new Error("Tool not found");
    }

    const isOwner = tool.ownerId === currentUser._id;
    const isAdmin = currentUser.role === "admin";
    if (!isOwner && !isAdmin) {
      throw new Error("Forbidden: only the owner or an admin can remove this listing");
    }

    const toolLoans = await ctx.db
      .query("loans")
      .withIndex("by_toolId", (q) => q.eq("toolId", tool._id))
      .collect();

    const activeLoan = toolLoans.find((loan) => loan.status === "approved");
    if (activeLoan && !isAdmin) {
      throw new Error(
        "Cannot delete a tool while it has an active approved loan. Mark it returned first."
      );
    }

    const now = Date.now();
    for (const loan of toolLoans) {
      if (loan.status === "pending") {
        await ctx.db.patch(loan._id, { status: "declined", updatedAt: now });
      } else if (loan.status === "approved" && isAdmin) {
        await ctx.db.patch(loan._id, { status: "returned", updatedAt: now });
      }
    }

    await ctx.db.delete(tool._id);
    return { deletedId: tool._id };
  },
});
