"use client";

import {
  Activity,
  AlertTriangle,
  Bell,
  CheckCircle2,
  Clock,
  ShieldCheck,
  Wrench,
} from "lucide-react";
import {
  CATEGORY_LABELS,
  type ToolCategory,
  formatRelativeTime,
} from "@/lib/constants";

export function CategoryBadge({ category }: { category: ToolCategory }) {
  return (
    <span className="inline-flex items-center rounded-full bg-stone-100 px-2.5 py-0.5 text-xs font-medium text-stone-700 ring-1 ring-inset ring-stone-200">
      {CATEGORY_LABELS[category]}
    </span>
  );
}

export function AvailabilityBadge({ isAvailable }: { isAvailable: boolean }) {
  if (isAvailable) {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-700 ring-1 ring-inset ring-emerald-200">
        <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
        Available
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-medium text-amber-800 ring-1 ring-inset ring-amber-200">
      <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
      Borrowed
    </span>
  );
}

export function TrustedLenderBadge() {
  return (
    <span
      title="Verified Trusted Lender"
      className="inline-flex items-center gap-1 rounded-full bg-sky-50 px-2 py-0.5 text-[11px] font-medium text-sky-700 ring-1 ring-inset ring-sky-200"
    >
      <ShieldCheck className="h-3 w-3" />
      Trusted Lender
    </span>
  );
}

const LOAN_STATUS_STYLES: Record<
  "pending" | "approved" | "declined" | "returned",
  string
> = {
  pending: "bg-amber-50 text-amber-800 ring-amber-200",
  approved: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  declined: "bg-stone-100 text-stone-600 ring-stone-200",
  returned: "bg-sky-50 text-sky-700 ring-sky-200",
};

export function LoanStatusBadge({
  status,
  isOverdue,
  daysOverdue,
}: {
  status: "pending" | "approved" | "declined" | "returned";
  isOverdue?: boolean;
  daysOverdue?: number;
}) {
  if (isOverdue) {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-2.5 py-0.5 text-xs font-semibold text-rose-700 ring-1 ring-inset ring-rose-200">
        <AlertTriangle className="h-3 w-3" />
        Overdue{daysOverdue ? ` (${daysOverdue}d)` : ""}
      </span>
    );
  }

  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium capitalize ring-1 ring-inset ${LOAN_STATUS_STYLES[status]}`}
    >
      {status}
    </span>
  );
}

export interface ActivityItem {
  _id: string;
  type:
    | "request_notification_sent"
    | "status_notification_sent"
    | "overdue_reminder_sent"
    | "notification_failed";
  message: string;
  createdAt: number;
}

export function AutomationActivityList({
  activities,
}: {
  activities: ActivityItem[];
}) {
  if (activities.length === 0) {
    return (
      <div className="mt-3 flex items-center gap-1.5 text-xs text-stone-400">
        <Clock className="h-3.5 w-3.5" />
        <span>No automation events yet</span>
      </div>
    );
  }

  return (
    <div className="mt-3 rounded-lg border border-stone-200 bg-stone-50 px-3 py-2">
      <p className="mb-1.5 flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wider text-stone-500">
        <Activity className="h-3 w-3 text-stone-600" />
        Recent Automation Activity
      </p>
      <ul className="space-y-1">
        {activities.map((activity) => (
          <li
            key={activity._id}
            className="flex items-center justify-between gap-2 text-xs text-stone-600"
          >
            <span className="flex items-center gap-1.5">
              {activity.type === "notification_failed" ? (
                <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-rose-600" />
              ) : activity.type === "overdue_reminder_sent" ? (
                <Bell className="h-3.5 w-3.5 shrink-0 text-amber-600" />
              ) : (
                <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
              )}
              <span>{activity.message}</span>
            </span>
            <span className="shrink-0 font-mono text-[11px] text-stone-400">
              {formatRelativeTime(activity.createdAt)}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function BrandMark() {
  return (
    <div className="flex items-center gap-2.5">
      <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-stone-900 text-stone-50">
        <Wrench className="h-4 w-4" />
      </div>
      <span className="text-lg font-semibold tracking-tight text-stone-900">
        LendLoop
      </span>
    </div>
  );
}
