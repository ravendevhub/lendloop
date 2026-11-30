"use client";

import { useAuth } from "@clerk/nextjs";
import { ConvexReactClient } from "convex/react";
import { ConvexProviderWithClerk } from "convex/react-clerk";
import { type ReactNode, useMemo } from "react";

const FALLBACK_CONVEX_URL = "https://placeholder-deployment.convex.cloud";

export function ConvexClientProvider({ children }: { children: ReactNode }) {
  const convexUrl = process.env.NEXT_PUBLIC_CONVEX_URL || FALLBACK_CONVEX_URL;
  const isConfigured = Boolean(process.env.NEXT_PUBLIC_CONVEX_URL);

  const client = useMemo(() => new ConvexReactClient(convexUrl), [convexUrl]);

  return (
    <ConvexProviderWithClerk client={client} useAuth={useAuth}>
      {!isConfigured && (
        <div className="border-b border-amber-300 bg-amber-50 px-4 py-2 text-center text-xs font-medium text-amber-900">
          Convex is not connected yet. Set{" "}
          <code className="rounded bg-amber-100 px-1 py-0.5 font-mono">
            NEXT_PUBLIC_CONVEX_URL
          </code>{" "}
          in <code className="rounded bg-amber-100 px-1 py-0.5 font-mono">.env.local</code>{" "}
          and run <code className="rounded bg-amber-100 px-1 py-0.5 font-mono">npx convex dev</code>.
        </div>
      )}
      {children}
    </ConvexProviderWithClerk>
  );
}
