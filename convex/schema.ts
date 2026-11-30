import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export const toolCategories = [
  "power tools",
  "garden",
  "kitchen",
  "camping",
  "other",
] as const;

export const toolCategoryValidator = v.union(
  v.literal("power tools"),
  v.literal("garden"),
  v.literal("kitchen"),
  v.literal("camping"),
  v.literal("other")
);

export const toolConditionValidator = v.union(
  v.literal("New"),
  v.literal("Good"),
  v.literal("Fair"),
  v.literal("Well-used")
);

export const loanStatusValidator = v.union(
  v.literal("pending"),
  v.literal("approved"),
  v.literal("declined"),
  v.literal("returned")
);

export const activityTypeValidator = v.union(
  v.literal("request_notification_sent"),
  v.literal("status_notification_sent"),
  v.literal("overdue_reminder_sent"),
  v.literal("notification_failed")
);

export default defineSchema({
  users: defineTable({
    clerkId: v.string(),
    tokenIdentifier: v.string(),
    name: v.string(),
    email: v.optional(v.string()),
    role: v.union(v.literal("admin"), v.literal("user")),
    trustedLender: v.boolean(),
    createdAt: v.number(),
  })
    .index("by_clerkId", ["clerkId"])
    .index("by_tokenIdentifier", ["tokenIdentifier"]),

  tools: defineTable({
    ownerId: v.id("users"),
    name: v.string(),
    category: toolCategoryValidator,
    condition: toolConditionValidator,
    shortDescription: v.string(),
    isAvailable: v.boolean(),
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_ownerId", ["ownerId"])
    .index("by_category", ["category"])
    .index("by_isAvailable", ["isAvailable"]),

  loans: defineTable({
    toolId: v.id("tools"),
    toolNameSnapshot: v.string(),
    toolCategorySnapshot: toolCategoryValidator,
    ownerId: v.id("users"),
    borrowerId: v.id("users"),
    startDate: v.string(),
    endDate: v.string(),
    status: loanStatusValidator,
    note: v.optional(v.string()),
    lastReminderAt: v.optional(v.number()),
    lastReminderDate: v.optional(v.string()),
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_toolId", ["toolId"])
    .index("by_ownerId", ["ownerId"])
    .index("by_borrowerId", ["borrowerId"])
    .index("by_status", ["status"]),

  automationActivities: defineTable({
    loanId: v.id("loans"),
    type: activityTypeValidator,
    message: v.string(),
    idempotencyKey: v.optional(v.string()),
    metadata: v.optional(
      v.object({
        channel: v.optional(v.string()),
        workflowExecutionId: v.optional(v.string()),
        status: v.optional(v.string()),
      })
    ),
    createdAt: v.number(),
  })
    .index("by_loanId", ["loanId"])
    .index("by_idempotencyKey", ["idempotencyKey"]),
});
