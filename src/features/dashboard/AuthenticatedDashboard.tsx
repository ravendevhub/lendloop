"use client";

import { useMutation, useQuery } from "convex/react";
import { AlertCircle, X } from "lucide-react";
import { useEffect, useState } from "react";
import { AdminPanel } from "@/features/admin/AdminPanel";
import {
  DashboardHeader,
  type TabId,
} from "@/features/dashboard/DashboardHeader";
import { BorrowModal, type BorrowTarget } from "@/features/loans/BorrowModal";
import { IncomingRequestsTab } from "@/features/loans/IncomingRequestsTab";
import { MyRequestsTab } from "@/features/loans/MyRequestsTab";
import { AllToolsTab } from "@/features/tools/AllToolsTab";
import { MyListingsTab } from "@/features/tools/MyListingsTab";
import {
  type EditableTool,
  ToolFormModal,
} from "@/features/tools/ToolFormModal";
import type { ToolCategory } from "@/lib/constants";
import { api } from "../../../convex/_generated/api";
import type { Id } from "../../../convex/_generated/dataModel";

export function AuthenticatedDashboard() {
  const syncUser = useMutation(api.users.syncCurrentUser);
  const currentUser = useQuery(api.users.currentUser);
  const [syncError, setSyncError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    syncUser().catch((err) => {
      if (active) {
        setSyncError(
          err instanceof Error ? err.message : "Failed to sync user profile"
        );
      }
    });
    return () => {
      active = false;
    };
  }, [syncUser]);

  const ready = Boolean(currentUser);

  const [activeTab, setActiveTab] = useState<TabId>("all");
  const [selectedCategory, setSelectedCategory] = useState<
    ToolCategory | "all"
  >("all");
  const [onlyAvailable, setOnlyAvailable] = useState(false);

  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingTool, setEditingTool] = useState<EditableTool | null>(null);
  const [borrowTarget, setBorrowTarget] = useState<BorrowTarget | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const allTools = useQuery(
    api.tools.listAuthenticatedTools,
    ready
      ? {
          category: selectedCategory === "all" ? undefined : selectedCategory,
          onlyAvailable,
        }
      : "skip"
  );
  const myListings = useQuery(api.tools.listMyListings, ready ? {} : "skip");
  const myRequests = useQuery(api.loans.listMyRequests, ready ? {} : "skip");
  const incomingRequests = useQuery(
    api.loans.listIncomingRequests,
    ready ? {} : "skip"
  );

  const deleteTool = useMutation(api.tools.deleteTool);
  const respondToRequest = useMutation(api.loans.respondToRequest);
  const markReturned = useMutation(api.loans.markReturned);

  const pendingIncomingCount =
    incomingRequests?.filter((r) => r.status === "pending").length ?? 0;

  async function runAction(id: string, fn: () => Promise<unknown>) {
    setActionError(null);
    setBusyId(id);
    try {
      await fn();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "Action failed");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="min-h-screen bg-stone-50 text-stone-900">
      <DashboardHeader
        role={currentUser?.role}
        trustedLender={currentUser?.trustedLender}
        activeTab={activeTab}
        counts={{
          all: allTools?.length,
          listings: myListings?.length,
          requests: myRequests?.length,
          pendingIncoming: pendingIncomingCount,
        }}
        onSelectTab={setActiveTab}
        onOpenCreate={() => setShowCreateModal(true)}
      />

      <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6">
        {(syncError || actionError) && (
          <div className="mb-5 flex items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
            <div className="flex items-center gap-2">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{syncError ?? actionError}</span>
            </div>
            <button
              type="button"
              onClick={() => {
                setSyncError(null);
                setActionError(null);
              }}
              className="rounded p-1 hover:bg-rose-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-600 cursor-pointer"
              aria-label="Dismiss error"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        {!ready ? (
          <div className="rounded-xl border border-stone-200 bg-white p-10 text-center text-sm text-stone-500">
            Syncing your neighborhood profile...
          </div>
        ) : activeTab === "all" ? (
          <AllToolsTab
            tools={allTools}
            selectedCategory={selectedCategory}
            onlyAvailable={onlyAvailable}
            isAdmin={currentUser?.role === "admin"}
            busyId={busyId}
            onSelectCategory={setSelectedCategory}
            onToggleOnlyAvailable={setOnlyAvailable}
            onRequestBorrow={setBorrowTarget}
            onEditTool={setEditingTool}
            onDeleteTool={(toolId: Id<"tools">) =>
              runAction(toolId, () => deleteTool({ toolId }))
            }
          />
        ) : activeTab === "listings" ? (
          <MyListingsTab
            listings={myListings}
            busyId={busyId}
            onCreateTool={() => setShowCreateModal(true)}
            onEditTool={setEditingTool}
            onDeleteTool={(toolId: Id<"tools">) =>
              runAction(toolId, () => deleteTool({ toolId }))
            }
          />
        ) : activeTab === "requests" ? (
          <MyRequestsTab requests={myRequests} />
        ) : activeTab === "incoming" ? (
          <IncomingRequestsTab
            requests={incomingRequests}
            busyId={busyId}
            onRespond={(loanId, decision) =>
              runAction(loanId, () => respondToRequest({ loanId, decision }))
            }
            onMarkReturned={(loanId) =>
              runAction(loanId, () => markReturned({ loanId }))
            }
          />
        ) : (
          <AdminPanel onError={setActionError} />
        )}
      </main>

      {(showCreateModal || editingTool) && (
        <ToolFormModal
          initialTool={editingTool}
          onClose={() => {
            setShowCreateModal(false);
            setEditingTool(null);
          }}
        />
      )}

      {borrowTarget && (
        <BorrowModal
          tool={borrowTarget}
          onClose={() => setBorrowTarget(null)}
        />
      )}
    </div>
  );
}
