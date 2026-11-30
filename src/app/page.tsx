"use client";

import { Show } from "@clerk/nextjs";
import { AuthLoading, Authenticated, Unauthenticated } from "convex/react";
import { AuthenticatedDashboard } from "@/features/dashboard/AuthenticatedDashboard";
import { PublicBoard } from "@/components/PublicBoard";

export default function HomePage() {
  return (
    <>
      <Show when="signed-out">
        <PublicBoard />
      </Show>

      <Show when="signed-in">
        <AuthLoading>
          <div className="flex min-h-screen items-center justify-center bg-stone-50 text-sm text-stone-500">
            Loading LendLoop...
          </div>
        </AuthLoading>
        <Unauthenticated>
          <PublicBoard />
        </Unauthenticated>
        <Authenticated>
          <AuthenticatedDashboard />
        </Authenticated>
      </Show>
    </>
  );
}
