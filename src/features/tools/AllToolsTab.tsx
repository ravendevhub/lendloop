"use client";

import {
  AvailabilityBadge,
  CategoryBadge,
  TrustedLenderBadge,
} from "@/components/Badges";
import { EmptyState, LoadingGrid } from "@/components/StateViews";
import type { BorrowTarget } from "@/features/loans/BorrowModal";
import type { EditableTool } from "@/features/tools/ToolFormModal";
import {
  CATEGORY_LABELS,
  TOOL_CATEGORIES,
  type ToolCategory,
  type ToolCondition,
} from "@/lib/constants";
import type { Id } from "../../../convex/_generated/dataModel";

export interface AuthenticatedToolItem {
  _id: Id<"tools">;
  name: string;
  category: ToolCategory;
  condition: ToolCondition;
  shortDescription: string;
  isAvailable: boolean;
  isMine: boolean;
  ownerName: string;
  ownerTrustedLender: boolean;
}

export function AllToolsTab({
  tools,
  selectedCategory,
  onlyAvailable,
  isAdmin,
  busyId,
  onSelectCategory,
  onToggleOnlyAvailable,
  onRequestBorrow,
  onEditTool,
  onDeleteTool,
}: {
  tools: AuthenticatedToolItem[] | undefined;
  selectedCategory: ToolCategory | "all";
  onlyAvailable: boolean;
  isAdmin: boolean;
  busyId: string | null;
  onSelectCategory: (cat: ToolCategory | "all") => void;
  onToggleOnlyAvailable: (checked: boolean) => void;
  onRequestBorrow: (target: BorrowTarget) => void;
  onEditTool: (tool: EditableTool) => void;
  onDeleteTool: (toolId: Id<"tools">) => void;
}) {
  return (
    <section>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => onSelectCategory("all")}
            className={`rounded-full px-3 py-1 text-xs font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-stone-900 cursor-pointer ${
              selectedCategory === "all"
                ? "bg-stone-900 text-white"
                : "bg-white text-stone-600 ring-1 ring-stone-200 hover:bg-stone-100"
            }`}
          >
            All Categories
          </button>
          {TOOL_CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => onSelectCategory(cat)}
              className={`rounded-full px-3 py-1 text-xs font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-stone-900 cursor-pointer ${
                selectedCategory === cat
                  ? "bg-stone-900 text-white"
                  : "bg-white text-stone-600 ring-1 ring-stone-200 hover:bg-stone-100"
              }`}
            >
              {CATEGORY_LABELS[cat]}
            </button>
          ))}
        </div>

        <label className="inline-flex items-center gap-2 text-xs font-medium text-stone-700 cursor-pointer">
          <input
            type="checkbox"
            checked={onlyAvailable}
            onChange={(e) => onToggleOnlyAvailable(e.target.checked)}
            className="h-4 w-4 rounded border-stone-300 text-stone-900 focus:ring-stone-900"
          />
          Available only
        </label>
      </div>

      {tools === undefined ? (
        <LoadingGrid />
      ) : tools.length === 0 ? (
        <EmptyState
          title="No matching tools"
          subtitle="Try clearing the category filter or list a tool for your neighbors."
        />
      ) : (
        <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {tools.map((tool) => (
            <article
              key={tool._id}
              className="flex flex-col justify-between rounded-xl border border-stone-200 bg-white p-5 transition hover:border-stone-300"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <h3 className="text-base font-semibold text-stone-900">
                    {tool.name}
                  </h3>
                  <AvailabilityBadge isAvailable={tool.isAvailable} />
                </div>

                <div className="mt-2 flex flex-wrap items-center gap-1.5">
                  <CategoryBadge category={tool.category} />
                  <span className="rounded-full bg-stone-100 px-2 py-0.5 text-xs text-stone-600">
                    {tool.condition}
                  </span>
                </div>

                <p className="mt-3 text-sm leading-relaxed text-stone-600">
                  {tool.shortDescription}
                </p>
              </div>

              <div className="mt-5 border-t border-stone-100 pt-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5 text-xs text-stone-500">
                    <span>
                      {tool.isMine ? "Listed by you" : `By ${tool.ownerName}`}
                    </span>
                    {tool.ownerTrustedLender && <TrustedLenderBadge />}
                  </div>

                  <div className="flex items-center gap-1.5">
                    {!tool.isMine && tool.isAvailable && (
                      <button
                        type="button"
                        onClick={() =>
                          onRequestBorrow({
                            _id: tool._id,
                            name: tool.name,
                            ownerName: tool.ownerName,
                          })
                        }
                        className="rounded-lg bg-stone-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-stone-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-stone-900 cursor-pointer"
                      >
                        Request Borrow
                      </button>
                    )}

                    {tool.isMine && (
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
                        className="rounded-lg border border-stone-200 px-2.5 py-1.5 text-xs font-medium text-stone-700 hover:bg-stone-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-stone-900 cursor-pointer"
                      >
                        Edit
                      </button>
                    )}

                    {(tool.isMine || isAdmin) && (
                      <button
                        type="button"
                        disabled={busyId === tool._id}
                        onClick={() => onDeleteTool(tool._id)}
                        className="rounded-lg border border-rose-200 px-2.5 py-1.5 text-xs font-medium text-rose-700 hover:bg-rose-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-600 disabled:opacity-50 cursor-pointer"
                      >
                        {tool.isMine ? "Delete" : "Admin Remove"}
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
