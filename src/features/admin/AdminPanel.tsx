"use client";

import { useMutation, useQuery } from "convex/react";
import { Shield, ShieldCheck, ShieldOff } from "lucide-react";
import { useState } from "react";
import {
  AutomationActivityList,
  CategoryBadge,
  LoanStatusBadge,
  TrustedLenderBadge,
} from "@/components/Badges";
import { api } from "../../../convex/_generated/api";
import type { Id } from "../../../convex/_generated/dataModel";

export function AdminPanel({
  onError,
}: {
  onError: (message: string) => void;
}) {
  const allLoans = useQuery(api.admin.listAllLoans);
  const users = useQuery(api.admin.listUsers);
  const toggleTrustedLender = useMutation(api.admin.toggleTrustedLender);
  const [togglingId, setTogglingId] = useState<Id<"users"> | null>(null);

  async function handleToggleTrusted(userId: Id<"users">) {
    setTogglingId(userId);
    try {
      await toggleTrustedLender({ userId });
    } catch (err) {
      onError(
        err instanceof Error
          ? err.message
          : "Failed to toggle Trusted Lender badge"
      );
    } finally {
      setTogglingId(null);
    }
  }

  return (
    <div className="space-y-8">
      <section className="rounded-xl border border-stone-200 bg-white p-6">
        <div className="flex items-center gap-2">
          <Shield className="h-4 w-4 text-stone-700" />
          <h2 className="text-base font-semibold text-stone-900">
            Trusted Lender Badges
          </h2>
        </div>
        <p className="mt-1 text-xs text-stone-500">
          Server-enforced admin control to verify neighborhood lenders.
        </p>

        {users === undefined ? (
          <div className="mt-4 h-24 animate-pulse rounded-xl bg-stone-100" />
        ) : (
          <div className="mt-4 divide-y divide-stone-100 rounded-xl border border-stone-200">
            {users.map((user) => (
              <div
                key={user._id}
                className="flex flex-wrap items-center justify-between gap-3 px-4 py-3"
              >
                <div className="flex items-center gap-2.5">
                  <span className="text-sm font-medium text-stone-900">
                    {user.name}
                  </span>
                  <span className="rounded-full bg-stone-100 px-2 py-0.5 font-mono text-[11px] font-medium uppercase text-stone-600">
                    {user.role}
                  </span>
                  {user.trustedLender && <TrustedLenderBadge />}
                </div>
                <button
                  type="button"
                  disabled={togglingId === user._id}
                  onClick={() => handleToggleTrusted(user._id)}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-stone-900 cursor-pointer disabled:opacity-50 ${
                    user.trustedLender
                      ? "border border-stone-200 bg-white text-stone-700 hover:bg-stone-50"
                      : "bg-sky-600 text-white hover:bg-sky-700"
                  }`}
                >
                  {user.trustedLender ? (
                    <>
                      <ShieldOff className="h-3.5 w-3.5" />
                      Revoke Badge
                    </>
                  ) : (
                    <>
                      <ShieldCheck className="h-3.5 w-3.5" />
                      Grant Trusted Lender
                    </>
                  )}
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="rounded-xl border border-stone-200 bg-white p-6">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-base font-semibold text-stone-900">
              All Neighborhood Loans
            </h2>
            <p className="mt-0.5 text-xs text-stone-500">
              Cross-user visibility for moderation and overdue monitoring.
            </p>
          </div>
          {allLoans && (
            <span className="rounded-full bg-stone-100 px-3 py-1 font-mono text-xs font-medium text-stone-700">
              {allLoans.length} total
            </span>
          )}
        </div>

        {allLoans === undefined ? (
          <div className="mt-4 h-32 animate-pulse rounded-xl bg-stone-100" />
        ) : allLoans.length === 0 ? (
          <p className="mt-4 text-sm text-stone-500">
            No borrow requests or loans recorded yet.
          </p>
        ) : (
          <div className="mt-4 space-y-3">
            {allLoans.map((loan) => (
              <div
                key={loan._id}
                className="rounded-xl border border-stone-200 p-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-sm font-semibold text-stone-900">
                        {loan.toolName}
                      </h3>
                      <CategoryBadge category={loan.toolCategory} />
                      <LoanStatusBadge
                        status={loan.status}
                        isOverdue={loan.isOverdue}
                        daysOverdue={loan.daysOverdue}
                      />
                    </div>
                    <p className="mt-1 text-xs text-stone-600">
                      Owner: <span className="font-medium">{loan.ownerName}</span>{" "}
                      · Borrower:{" "}
                      <span className="font-medium">{loan.borrowerName}</span> ·{" "}
                      <span className="font-mono">
                        {loan.startDate} to {loan.endDate}
                      </span>
                    </p>
                  </div>
                </div>
                <AutomationActivityList activities={loan.recentActivities} />
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
