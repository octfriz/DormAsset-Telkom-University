import React from "react";

export function BrandMark({ size = "md" }: { size?: "sm" | "md" }) {
  const dim = size === "sm" ? "w-8 h-8" : "w-10 h-10";
  const iconDim = size === "sm" ? "w-4 h-4" : "w-5 h-5";

  return (
    <div
      className={`${dim} rounded-xl bg-gradient-to-br from-[#F4252E] to-[#B9112B] flex items-center justify-center text-white shadow-sm ring-1 ring-inset ring-white/20 shrink-0 transition-transform duration-200 motion-reduce:transform-none group-hover:scale-105`}
      aria-hidden="true"
    >
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        className={iconDim}
      >
        <path d="M3 10.5 12 3l9 7.5" />
        <path d="M5 9.5V19a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V9.5" />
        <path d="M9 14h6" />
        <path d="M9 17h4" />
      </svg>
    </div>
  );
}
