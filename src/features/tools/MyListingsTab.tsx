"use client";

import { Pencil, Plus, Trash2 } from "lucide-react";
import { AvailabilityBadge, CategoryBadge } from "@/components/Badges";
import { EmptyState, LoadingGrid } from "@/components/StateViews";
import type { EditableTool } from "@/features/tools/ToolFormModal";
import type { ToolCategory, ToolCondition } from "@/lib/constants";
import type { Id } from "../../../convex/_generated/dataModel";

export interface MyListingItem {
  _id: Id<"tools">;
  name: string;
  category: ToolCategory;
  condition: ToolCondition;
  shortDescription: string;
  isAvailable: boolean;
  pendingRequestCount: number;
}

export function MyListingsTab({
  listings,
  busyId,
  onCreateTool,
  onEditTool,
  onDeleteTool,
}: {
  listings: MyListingItem[] | undefined;
  busyId: string | null;
  onCreateTool: () => void;
  onEditTool: (tool: EditableTool) => void;
  onDeleteTool: (toolId: Id<"tools">) => void;
}) {
  return (
    <section>
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-semibold text-stone-900">My Listings</h2>
          <p className="text-xs text-stone-500">
            Manage tools you share with the neighborhood.
          </p>
        </div>
        <button
          type="button"
          onClick={onCreateTool}
          className="inline-flex items-center gap-1.5 rounded-lg bg-stone-900 px-3.5 py-2 text-xs font-medium text-white hover:bg-stone-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-stone-900 cursor-pointer"
        >
          <Plus className="h-3.5 w-3.5" />
          Add Tool
        </button>
      </div>

      {listings === undefined ? (
        <LoadingGrid />
      ) : listings.length === 0 ? (
        <EmptyState
          title="No tools listed yet"
          subtitle="Click 'List a Tool' to share something useful with neighbors."
        />
      ) : (
        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {listings.map((tool) => (
            <article
              key={tool._id}
              className="flex flex-col justify-between rounded-xl border border-stone-200 bg-white p-5"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <h3 className="text-base font-semibold text-stone-900">
                    {tool.name}
                  </h3>
                  <AvailabilityBadge isAvailable={tool.isAvailable} />
                </div>
                <div className="mt-2 flex items-center gap-1.5">
                  <CategoryBadge category={tool.category} />
                  <span className="rounded-full bg-stone-100 px-2 py-0.5 text-xs text-stone-600">
                    {tool.condition}
                  </span>
                </div>
                <p className="mt-3 text-sm text-stone-600">
                  {tool.shortDescription}
                </p>
              </div>

              <div className="mt-5 flex items-center justify-between border-t border-stone-100 pt-3">
                <span className="text-xs text-stone-500">
                  {tool.pendingRequestCount > 0
                    ? `${tool.pendingRequestCount} pending request${tool.pendingRequestCount > 1 ? "s" : ""}`
                    : "No pending requests"}
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() =>
                      onEditTool({
                        _id: tool._id,
                        name: tool.name,
                        category: tool.category,
                        condition: tool.condition,
                        shortDescription: tool.shortDescription,
                      })
                    }
                    className="inline-flex items-center gap-1 rounded-lg border border-stone-200 px-2.5 py-1.5 text-xs font-medium text-stone-700 hover:bg-stone-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-stone-900 cursor-pointer"
                  >
                    <Pencil className="h-3 w-3" />
                    Edit
                  </button>
                  <button
                    type="button"
                    disabled={busyId === tool._id}
                    onClick={() => onDeleteTool(tool._id)}
                    className="inline-flex items-center gap-1 rounded-lg border border-rose-200 px-2.5 py-1.5 text-xs font-medium text-rose-700 hover:bg-rose-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-600 disabled:opacity-50 cursor-pointer"
                  >
                    <Trash2 className="h-3 w-3" />
                    Delete
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
