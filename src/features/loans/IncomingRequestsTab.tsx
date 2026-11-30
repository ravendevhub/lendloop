"use client";

import { Calendar, Check, RotateCcw, X } from "lucide-react";
import {
  AutomationActivityList,
  CategoryBadge,
  LoanStatusBadge,
} from "@/components/Badges";
import { EmptyState, LoadingGrid } from "@/components/StateViews";
import type { LoanSummaryItem } from "@/features/loans/MyRequestsTab";
import type { Id } from "../../../convex/_generated/dataModel";

export function IncomingRequestsTab({
  requests,
  busyId,
  onRespond,
  onMarkReturned,
}: {
  requests: LoanSummaryItem[] | undefined;
  busyId: string | null;
  onRespond: (loanId: Id<"loans">, decision: "approved" | "declined") => void;
  onMarkReturned: (loanId: Id<"loans">) => void;
}) {
  return (
    <section>
      <h2 className="text-lg font-semibold text-stone-900">
        Incoming Requests
      </h2>
      <p className="text-xs text-stone-500">
        Approve or decline requests for your tools, and mark active loans
        returned.
      </p>

      {requests === undefined ? (
        <LoadingGrid />
      ) : requests.length === 0 ? (
        <EmptyState
          title="No incoming borrow requests"
          subtitle="When neighbors request one of your tools, it will appear here."
        />
      ) : (
        <div className="mt-4 space-y-3">
          {requests.map((loan) => (
            <article
              key={loan._id}
              className="rounded-xl border border-stone-200 bg-white p-5"
            >
              <div className="flex flex-wrap items-start justify-between gap-4">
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
                    <span>
                      Requested by{" "}
                      <strong className="font-medium text-stone-900">
                        {loan.borrowerName}
                      </strong>
                    </span>
                    <span>·</span>
                    <span className="inline-flex items-center gap-1 font-mono">
                      <Calendar className="h-3.5 w-3.5 text-stone-400" />
                      {loan.startDate} to {loan.endDate}
                    </span>
                  </div>
                  {loan.note && (
                    <p className="mt-2 text-xs italic text-stone-500">
                      &ldquo;{loan.note}&rdquo;
                    </p>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  {loan.status === "pending" && (
                    <>
                      <button
                        type="button"
                        disabled={busyId === loan._id}
                        onClick={() => onRespond(loan._id, "approved")}
                        className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-emerald-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 disabled:opacity-50 cursor-pointer"
                      >
                        <Check className="h-3.5 w-3.5" />
                        Approve
                      </button>
                      <button
                        type="button"
                        disabled={busyId === loan._id}
                        onClick={() => onRespond(loan._id, "declined")}
                        className="inline-flex items-center gap-1 rounded-lg border border-stone-200 bg-white px-3 py-1.5 text-xs font-medium text-stone-700 hover:bg-stone-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-stone-900 disabled:opacity-50 cursor-pointer"
                      >
                        <X className="h-3.5 w-3.5" />
                        Decline
                      </button>
                    </>
                  )}

                  {loan.status === "approved" && (
                    <button
                      type="button"
                      disabled={busyId === loan._id}
                      onClick={() => onMarkReturned(loan._id)}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-stone-900 px-3.5 py-1.5 text-xs font-medium text-white hover:bg-stone-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-stone-900 disabled:opacity-50 cursor-pointer"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      Mark Returned
                    </button>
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
