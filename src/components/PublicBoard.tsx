"use client";

import { SignInButton } from "@clerk/nextjs";
import { useQuery } from "convex/react";
import { ArrowRight, Lock, Wrench } from "lucide-react";
import { BrandMark, CategoryBadge } from "@/components/Badges";
import { api } from "../../convex/_generated/api";

export function PublicBoard() {
  const publicTools = useQuery(api.tools.listPublicTools);

  return (
    <div className="min-h-screen bg-stone-50 text-stone-900">
      <header className="border-b border-stone-200 bg-white">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-2 px-4 py-4 sm:px-6">
          <BrandMark />
          <SignInButton mode="modal">
            <button
              type="button"
              className="inline-flex items-center gap-2 rounded-lg bg-stone-900 px-4 py-2 text-sm font-medium text-white transition hover:bg-stone-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-stone-900 focus-visible:ring-offset-2 cursor-pointer"
            >
              Sign in to lend or borrow
              <ArrowRight className="h-4 w-4" />
            </button>
          </SignInButton>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
        <section className="rounded-xl border border-stone-200 bg-white p-6 sm:p-8">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-widest text-stone-500">
              Neighborhood Tool-Lending Board
            </p>
            <h1 className="mt-2 text-2xl font-semibold tracking-tight text-stone-900 sm:text-3xl">
              Borrow what you need. Lend what you don&apos;t.
            </h1>
            <p className="mt-2.5 text-sm leading-relaxed text-stone-600 sm:text-base">
              Browse available tools shared by neighbors nearby. Sign in to view
              condition notes, request borrow dates, or list tools from your own
              shed or kitchen.
            </p>
            <div className="mt-5 flex flex-wrap items-center gap-3">
              <SignInButton mode="modal">
                <button
                  type="button"
                  className="inline-flex items-center gap-2 rounded-lg bg-stone-900 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-stone-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-stone-900 focus-visible:ring-offset-2 cursor-pointer"
                >
                  Sign in to lend or borrow
                  <ArrowRight className="h-4 w-4" />
                </button>
              </SignInButton>
              <span className="inline-flex items-center gap-1.5 text-xs text-stone-500">
                <Lock className="h-3.5 w-3.5" />
                Owner details hidden until sign-in
              </span>
            </div>
          </div>
        </section>

        <section className="mt-8">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold text-stone-900">
                Available Tools
              </h2>
              <p className="text-xs text-stone-500">
                Public read-only view (name and category only)
              </p>
            </div>
            {publicTools && (
              <span className="rounded-full bg-stone-200/80 px-3 py-1 font-mono text-xs font-medium text-stone-700">
                {publicTools.length} available
              </span>
            )}
          </div>

          {publicTools === undefined ? (
            <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {[1, 2, 3].map((item) => (
                <div
                  key={item}
                  className="h-20 animate-pulse rounded-xl border border-stone-200 bg-white p-4"
                />
              ))}
            </div>
          ) : publicTools.length === 0 ? (
            <div className="mt-4 rounded-xl border border-dashed border-stone-300 bg-white p-10 text-center">
              <Wrench className="mx-auto h-6 w-6 text-stone-400" />
              <p className="mt-2 text-sm font-medium text-stone-700">
                No available tools listed yet
              </p>
              <p className="mt-1 text-xs text-stone-500">
                Sign in to list the first tool for your neighborhood.
              </p>
            </div>
          ) : (
            <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {publicTools.map((tool) => (
                <article
                  key={tool._id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-stone-200 bg-white p-4"
                >
                  <h3 className="font-medium text-stone-900">{tool.name}</h3>
                  <CategoryBadge category={tool.category} />
                </article>
              ))}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
