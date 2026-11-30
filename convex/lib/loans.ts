import type { GenericQueryCtx } from "convex/server";
import type { DataModel, Doc, Id } from "../_generated/dataModel";
import { diffIsoDays, getTodayUtcIsoDate } from "./auth";

export function datesOverlap(
  aStart: string,
  aEnd: string,
  bStart: string,
  bEnd: string
): boolean {
  return aStart <= bEnd && bStart <= aEnd;
}

export async function hydrateLoans(
  ctx: GenericQueryCtx<DataModel>,
  loans: Doc<"loans">[]
) {
  const userIds = new Set<Id<"users">>();
  const toolIds = new Set<Id<"tools">>();
  for (const loan of loans) {
    userIds.add(loan.ownerId);
    userIds.add(loan.borrowerId);
    toolIds.add(loan.toolId);
  }

  const [users, tools, activitiesPerLoan] = await Promise.all([
    Promise.all(Array.from(userIds).map((id) => ctx.db.get(id))),
    Promise.all(Array.from(toolIds).map((id) => ctx.db.get(id))),
    Promise.all(
      loans.map((loan) =>
        ctx.db
          .query("automationActivities")
          .withIndex("by_loanId", (q) => q.eq("loanId", loan._id))
          .order("desc")
          .take(3)
      )
    ),
  ]);

  const userMap = new Map<Id<"users">, Doc<"users">>();
  for (const user of users) {
    if (user) userMap.set(user._id, user);
  }

  const toolMap = new Map<Id<"tools">, Doc<"tools">>();
  for (const tool of tools) {
    if (tool) toolMap.set(tool._id, tool);
  }

  const today = getTodayUtcIsoDate();

  return loans.map((loan, index) => {
    const owner = userMap.get(loan.ownerId);
    const borrower = userMap.get(loan.borrowerId);
    const tool = toolMap.get(loan.toolId);
    const activities = activitiesPerLoan[index] ?? [];
    const isOverdue = loan.status === "approved" && loan.endDate < today;

    return {
      _id: loan._id,
      toolId: loan.toolId,
      toolName: tool?.name ?? loan.toolNameSnapshot,
      toolCategory: tool?.category ?? loan.toolCategorySnapshot,
      toolDeleted: !tool,
      ownerName: owner?.name ?? "Neighbor",
      ownerTrustedLender: owner?.trustedLender ?? false,
      borrowerName: borrower?.name ?? "Neighbor",
      startDate: loan.startDate,
      endDate: loan.endDate,
      status: loan.status,
      note: loan.note,
      isOverdue,
      daysOverdue: isOverdue ? diffIsoDays(loan.endDate, today) : 0,
      lastReminderAt: loan.lastReminderAt,
      createdAt: loan.createdAt,
      updatedAt: loan.updatedAt,
      recentActivities: activities.map((act) => ({
        _id: act._id,
        type: act.type,
        message: act.message,
        createdAt: act.createdAt,
      })),
    };
  });
}
