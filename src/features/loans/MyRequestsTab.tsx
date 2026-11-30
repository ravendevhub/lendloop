"use client";

import { Calendar } from "lucide-react";
import {
  type ActivityItem,
  AutomationActivityList,
  CategoryBadge,
  LoanStatusBadge,
  TrustedLenderBadge,
} from "@/components/Badges";
import { EmptyState, LoadingGrid } from "@/components/StateViews";
import type { ToolCategory } from "@/lib/constants";
import type { Id } from "../../../convex/_generated/dataModel";

export interface LoanSummaryItem {
  _id: Id<"loans">;
  toolName: string;
  toolCategory: ToolCategory;
  ownerName: string;
  ownerTrustedLender: boolean;
  borrowerName: string;
  startDate: string;
  endDate: string;
  status: "pending" | "approved" | "declined" | "returned";
  note?: string;
  isOverdue: boolean;
  daysOverdue: number;
  recentActivities: ActivityItem[];
}

export function MyRequestsTab({
  requests,
}: {
  requests: LoanSummaryItem[] | undefined;
}) {
  return (
    <section>
      <h2 className="text-lg font-semibold text-stone-900">My Requests</h2>
      <p className="text-xs text-stone-500">
        Track your borrow requests, return dates, and automated reminder
        activity.
      </p>

      {requests === undefined ? (
        <LoadingGrid />
      ) : requests.length === 0 ? (
        <EmptyState
          title="No borrow requests yet"
          subtitle="Browse All Tools to request something for your next project."
        />
      ) : (
        <div className="mt-4 space-y-3">
          {requests.map((loan) => (
            <article
              key={loan._id}
              className="rounded-xl border border-stone-200 bg-white p-5"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-base font-semibold text-stone-900">
                      {loan.toolName}
                    </h3>
                    <CategoryBadge category={loan.toolCategory} />
                    <LoanStatusBadge
                      status={loan.status}
                      isOverdue={loan.isOverdue}
                      daysOverdue={loan.daysOverdue}
                    />
                  </div>
                  <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs text-stone-600">
                    <span className="inline-flex items-center gap-1 font-mono">
                      <Calendar className="h-3.5 w-3.5 text-stone-400" />
                      {loan.startDate} to {loan.endDate}
                    </span>
                    <span>· Owner: {loan.ownerName}</span>
                    {loan.ownerTrustedLender && <TrustedLenderBadge />}
                  </div>
                  {loan.note && (
                    <p className="mt-2 text-xs italic text-stone-500">
                      &ldquo;{loan.note}&rdquo;
                    </p>
                  )}
                </div>
              </div>

              <AutomationActivityList activities={loan.recentActivities} />
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
