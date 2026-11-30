"use client";

import { useMutation } from "convex/react";
import { X } from "lucide-react";
import { type FormEvent, useState } from "react";
import {
  CATEGORY_LABELS,
  TOOL_CATEGORIES,
  TOOL_CONDITIONS,
  type ToolCategory,
  type ToolCondition,
} from "@/lib/constants";
import { api } from "../../../convex/_generated/api";
import type { Id } from "../../../convex/_generated/dataModel";

export interface EditableTool {
  _id: Id<"tools">;
  name: string;
  category: ToolCategory;
  condition: ToolCondition;
  shortDescription: string;
}

export function ToolFormModal({
  initialTool,
  onClose,
}: {
  initialTool?: EditableTool | null;
  onClose: () => void;
}) {
  const createTool = useMutation(api.tools.createTool);
  const updateTool = useMutation(api.tools.updateTool);

  const [name, setName] = useState(initialTool?.name ?? "");
  const [category, setCategory] = useState<ToolCategory>(
    initialTool?.category ?? "power tools"
  );
  const [condition, setCondition] = useState<ToolCondition>(
    initialTool?.condition ?? "Good"
  );
  const [shortDescription, setShortDescription] = useState(
    initialTool?.shortDescription ?? ""
  );
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isEditing = Boolean(initialTool);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const trimmedName = name.trim();
    const trimmedDesc = shortDescription.trim();
    if (trimmedName.length < 2 || trimmedName.length > 80) {
      setError("Tool name must be between 2 and 80 characters.");
      return;
    }
    if (trimmedDesc.length < 4 || trimmedDesc.length > 240) {
      setError("Short description must be between 4 and 240 characters.");
      return;
    }

    setError(null);
    setSubmitting(true);

    try {
      if (initialTool) {
        await updateTool({
          toolId: initialTool._id,
          name: trimmedName,
          category,
          condition,
          shortDescription: trimmedDesc,
        });
      } else {
        await createTool({
          name: trimmedName,
          category,
          condition,
          shortDescription: trimmedDesc,
        });
      }
      onClose();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not save tool listing"
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-stone-950/50 p-4">
      <div className="w-full max-w-md rounded-xl border border-stone-200 bg-white p-6 shadow-lg">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-stone-900">
            {isEditing ? "Edit Tool Listing" : "List a Tool"}
          </h2>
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
          <div>
            <label
              htmlFor="tool-name"
              className="block text-xs font-medium text-stone-700"
            >
              Tool Name
            </label>
            <input
              id="tool-name"
              type="text"
              required
              minLength={2}
              maxLength={80}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. DeWalt 20V Cordless Drill"
              className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm text-stone-900 focus:border-stone-900 focus:outline-none focus:ring-1 focus:ring-stone-900"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="tool-category"
                className="block text-xs font-medium text-stone-700"
              >
                Category
              </label>
              <select
                id="tool-category"
                value={category}
                onChange={(e) => setCategory(e.target.value as ToolCategory)}
                className="mt-1 w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900 focus:border-stone-900 focus:outline-none focus:ring-1 focus:ring-stone-900"
              >
                {TOOL_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {CATEGORY_LABELS[cat]}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="tool-condition"
                className="block text-xs font-medium text-stone-700"
              >
                Condition
              </label>
              <select
                id="tool-condition"
                value={condition}
                onChange={(e) => setCondition(e.target.value as ToolCondition)}
                className="mt-1 w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900 focus:border-stone-900 focus:outline-none focus:ring-1 focus:ring-stone-900"
              >
                {TOOL_CONDITIONS.map((cond) => (
                  <option key={cond} value={cond}>
                    {cond}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label
              htmlFor="tool-description"
              className="block text-xs font-medium text-stone-700"
            >
              Short Description
            </label>
            <textarea
              id="tool-description"
              required
              minLength={4}
              maxLength={240}
              rows={3}
              value={shortDescription}
              onChange={(e) => setShortDescription(e.target.value)}
              placeholder="Includes 2 batteries, charger, and carrying bag."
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
              disabled={submitting}
              className="rounded-lg bg-stone-900 px-4 py-2 text-sm font-medium text-white hover:bg-stone-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-stone-900 focus-visible:ring-offset-2 disabled:opacity-50 cursor-pointer"
            >
              {submitting
                ? "Saving..."
                : isEditing
                  ? "Save Changes"
                  : "Publish Listing"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
