"use client";

import { UserButton } from "@clerk/nextjs";
import { Inbox, Plus, Send, Shield, Wrench } from "lucide-react";
import type { ReactNode } from "react";
import { BrandMark, TrustedLenderBadge } from "@/components/Badges";

export type TabId = "all" | "listings" | "requests" | "incoming" | "admin";

export function DashboardHeader({
  role,
  trustedLender,
  activeTab,
  counts,
  onSelectTab,
  onOpenCreate,
}: {
  role?: "admin" | "user";
  trustedLender?: boolean;
  activeTab: TabId;
  counts: {
    all?: number;
    listings?: number;
    requests?: number;
    pendingIncoming: number;
  };
  onSelectTab: (tab: TabId) => void;
  onOpenCreate: () => void;
}) {
  return (
    <header className="sticky top-0 z-30 border-b border-stone-200 bg-white">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-6">
        <div className="flex flex-wrap items-center gap-2 sm:gap-3">
          <BrandMark />
          <span className="hidden text-xs text-stone-500 sm:inline">
            Borrow what you need. Lend what you don&apos;t.
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2 sm:gap-3">
          {role === "admin" && (
            <span className="inline-flex items-center gap-1 rounded-full bg-stone-900 px-2.5 py-0.5 text-xs font-medium text-stone-100">
              <Shield className="h-3 w-3" />
              Admin
            </span>
          )}
          {trustedLender && <TrustedLenderBadge />}

          <button
            type="button"
            onClick={onOpenCreate}
            className="inline-flex items-center gap-1.5 rounded-lg bg-stone-900 px-3.5 py-2 text-xs font-medium text-white transition hover:bg-stone-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-stone-900 focus-visible:ring-offset-2 cursor-pointer sm:text-sm"
          >
            <Plus className="h-4 w-4" />
            List a Tool
          </button>
          <UserButton />
        </div>
      </div>

      <nav className="mx-auto flex max-w-6xl flex-wrap gap-1 px-4 pb-2 sm:px-6">
        <TabButton
          active={activeTab === "all"}
          onClick={() => onSelectTab("all")}
          icon={<Wrench className="h-3.5 w-3.5" />}
          label="All Tools"
          count={counts.all}
        />
        <TabButton
          active={activeTab === "listings"}
          onClick={() => onSelectTab("listings")}
          icon={<Plus className="h-3.5 w-3.5" />}
          label="My Listings"
          count={counts.listings}
        />
        <TabButton
          active={activeTab === "requests"}
          onClick={() => onSelectTab("requests")}
          icon={<Send className="h-3.5 w-3.5" />}
          label="My Requests"
          count={counts.requests}
        />
        <TabButton
          active={activeTab === "incoming"}
          onClick={() => onSelectTab("incoming")}
          icon={<Inbox className="h-3.5 w-3.5" />}
          label="Incoming Requests"
          count={
            counts.pendingIncoming > 0 ? counts.pendingIncoming : undefined
          }
          highlight={counts.pendingIncoming > 0}
        />
        {role === "admin" && (
          <TabButton
            active={activeTab === "admin"}
            onClick={() => onSelectTab("admin")}
            icon={<Shield className="h-3.5 w-3.5" />}
            label="Admin"
          />
        )}
      </nav>
    </header>
  );
}

function TabButton({
  active,
  onClick,
  icon,
  label,
  count,
  highlight,
}: {
  active: boolean;
  onClick: () => void;
  icon: ReactNode;
  label: string;
  count?: number;
  highlight?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-stone-900 cursor-pointer ${
        active
          ? "bg-stone-900 text-white"
          : "text-stone-600 hover:bg-stone-100 hover:text-stone-900"
      }`}
    >
      {icon}
      <span>{label}</span>
      {count !== undefined && (
        <span
          className={`rounded-full px-1.5 py-0.5 font-mono text-[11px] ${
            active
              ? "bg-white/20 text-white"
              : highlight
                ? "bg-amber-100 text-amber-800"
                : "bg-stone-200/80 text-stone-700"
          }`}
        >
          {count}
        </span>
      )}
    </button>
  );
}
