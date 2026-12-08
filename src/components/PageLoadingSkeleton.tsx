import React from "react";
import { BrandMark } from "./BrandMark";

export function PageLoadingSkeleton({ title }: { title?: string }) {
  return (
    <div
      className="min-h-dvh flex bg-[#F8FAFC] text-[#0F172A]"
      aria-busy="true"
      aria-label={title ? `Memuat ${title}` : "Memuat halaman"}
    >
      {/* Top crimson loading progress indicator */}
      <div
        aria-hidden="true"
        className="fixed top-0 inset-x-0 z-50 h-0.5 bg-[#FEE2E2] overflow-hidden"
      >
        <div className="h-full w-1/2 bg-[#ED1B24] motion-safe:animate-pulse" />
      </div>

      {/* Desktop Left Sidebar Placeholder */}
      <aside
        aria-hidden="true"
        className="hidden lg:flex lg:flex-col lg:w-64 lg:shrink-0 border-r border-[#E2E8F0] bg-white"
      >
        <div className="px-5 py-4 border-b border-[#E2E8F0] flex items-center gap-3">
          <BrandMark />
          <div className="min-w-0">
            <p className="font-bold text-base text-[#0F172A] leading-tight">
              Dorm Asset
            </p>
            <p className="text-xs text-[#64748B]">Asrama Telkom University</p>
          </div>
        </div>

        <div className="flex-1 p-3 space-y-2">
          {[1, 2, 3, 4, 5].map((i) => (
            <div
              key={i}
              className="h-10 rounded-lg bg-[#F1F5F9] motion-safe:animate-pulse"
            />
          ))}
        </div>

        <div className="p-4 border-t border-[#E2E8F0] bg-[#F8FAFC]">
          <div className="h-28 rounded-xl border border-[#E2E8F0] bg-white motion-safe:animate-pulse" />
        </div>
      </aside>

      {/* Main Content Area Skeleton */}
      <div className="flex-1 min-w-0 flex flex-col pb-20 lg:pb-0">
        <header
          aria-hidden="true"
          className="sticky top-0 z-20 border-b border-[#E2E8F0] bg-white/95 backdrop-blur px-4 sm:px-6 h-16 flex items-center justify-between gap-4"
        >
          <div className="space-y-1.5">
            {title ? (
              <p className="text-sm sm:text-base font-bold text-[#0F172A]">
                {title}
              </p>
            ) : (
              <div className="h-5 w-44 rounded bg-[#E2E8F0] motion-safe:animate-pulse" />
            )}
            <div className="h-3 w-56 rounded bg-[#F1F5F9] motion-safe:animate-pulse hidden sm:block" />
          </div>
          <div className="flex items-center gap-2">
            <div className="h-9 w-9 rounded-lg bg-[#F1F5F9] motion-safe:animate-pulse" />
            <div className="h-9 w-36 rounded-lg bg-[#F1F5F9] motion-safe:animate-pulse hidden sm:block" />
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 max-w-7xl w-full mx-auto space-y-5">
          <span className="sr-only">
            {title ? `Sedang memuat ${title}...` : "Sedang memuat data..."}
          </span>

          <div aria-hidden="true" className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {[1, 2, 3].map((i) => (
              <div
                key={i}
                className="h-24 rounded-xl border border-[#E2E8F0] bg-white p-4 space-y-3"
              >
                <div className="h-3.5 w-28 rounded bg-[#E2E8F0] motion-safe:animate-pulse" />
                <div className="h-6 w-20 rounded bg-[#F1F5F9] motion-safe:animate-pulse" />
              </div>
            ))}
          </div>

          <div
            aria-hidden="true"
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4"
          >
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <div
                key={i}
                className="rounded-xl border border-[#E2E8F0] bg-white overflow-hidden"
              >
                <div className="aspect-[16/10] bg-[#F1F5F9] motion-safe:animate-pulse" />
                <div className="p-4 space-y-2.5">
                  <div className="h-4 w-3/4 rounded bg-[#E2E8F0] motion-safe:animate-pulse" />
                  <div className="h-3 w-1/2 rounded bg-[#F1F5F9] motion-safe:animate-pulse" />
                  <div className="h-9 w-full rounded-lg bg-[#F1F5F9] motion-safe:animate-pulse pt-2" />
                </div>
              </div>
            ))}
          </div>
        </main>
      </div>
    </div>
  );
}
