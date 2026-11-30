"use client";

import { useMutation } from "convex/react";
import { X } from "lucide-react";
import { type FormEvent, useState } from "react";
import { getTodayIsoDate } from "@/lib/constants";
import { api } from "../../../convex/_generated/api";
import type { Id } from "../../../convex/_generated/dataModel";

export interface BorrowTarget {
  _id: Id<"tools">;
  name: string;
  ownerName: string;
}

export function BorrowModal({
  tool,
  onClose,
}: {
  tool: BorrowTarget;
  onClose: () => void;
}) {
  const requestBorrow = useMutation(api.loans.requestBorrow);
  const today = getTodayIsoDate();

  const [startDate, setStartDate] = useState(today);
  const [endDate, setEndDate] = useState(today);
  const [note, setNote] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const dateOrderInvalid = Boolean(startDate && endDate && endDate < startDate);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (dateOrderInvalid) {
      setError("End date must be on or after start date.");
      return;
    }

    setError(null);
    setSubmitting(true);

    try {
      await requestBorrow({
        toolId: tool._id,
        startDate,
        endDate,
        note: note.trim() || undefined,
      });
      onClose();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not submit borrow request"
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-stone-950/50 p-4">
      <div className="w-full max-w-md rounded-xl border border-stone-200 bg-white p-6 shadow-lg">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-semibold text-stone-900">
              Request to Borrow
            </h2>
            <p className="text-xs text-stone-500">
              {tool.name} · Listed by {tool.ownerName}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-stone-400 hover:bg-stone-100 hover:text-stone-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-stone-900 cursor-pointer"
            aria-label="Close modal"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="borrow-start"
                className="block text-xs font-medium text-stone-700"
              >
                Start Date
              </label>
              <input
                id="borrow-start"
                type="date"
                required
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 font-mono text-xs text-stone-900 focus:border-stone-900 focus:outline-none focus:ring-1 focus:ring-stone-900"
              />
            </div>

            <div>
              <label
                htmlFor="borrow-end"
                className="block text-xs font-medium text-stone-700"
              >
                End Date
              </label>
              <input
                id="borrow-end"
                type="date"
                required
                min={startDate}
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 font-mono text-xs text-stone-900 focus:border-stone-900 focus:outline-none focus:ring-1 focus:ring-stone-900"
              />
            </div>
          </div>

          {dateOrderInvalid && (
            <p className="rounded-lg bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">
              End date must be on or after start date.
            </p>
          )}

          <div>
            <label
              htmlFor="borrow-note"
              className="block text-xs font-medium text-stone-700"
            >
              Note for Neighbor (optional)
            </label>
            <textarea
              id="borrow-note"
              maxLength={200}
              rows={2}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Picking up Saturday morning for a quick deck repair."
              className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm text-stone-900 focus:border-stone-900 focus:outline-none focus:ring-1 focus:ring-stone-900"
            />
          </div>

          {error && (
            <p className="rounded-lg bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">
              {error}
            </p>
          )}

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-stone-200 px-4 py-2 text-sm font-medium text-stone-700 hover:bg-stone-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-stone-900 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting || dateOrderInvalid}
              className="rounded-lg bg-stone-900 px-4 py-2 text-sm font-medium text-white hover:bg-stone-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-stone-900 focus-visible:ring-offset-2 disabled:opacity-50 cursor-pointer"
            >
              {submitting ? "Sending..." : "Send Request"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
