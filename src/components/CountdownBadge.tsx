"use client";

import React, { useEffect, useState } from "react";
import { AlertTriangle, Clock } from "lucide-react";
import {
  computeCountdownSync,
  type CountdownSummary,
  getTemporal,
} from "@/lib/temporal";

export function CountdownBadge({
  dueTimeIso,
  pausedLabel,
}: {
  dueTimeIso: string;
  pausedLabel?: string;
}) {
  const [summary, setSummary] = useState<CountdownSummary | null>(null);

  useEffect(() => {
    if (pausedLabel) return;
    let active = true;
    let timer: ReturnType<typeof setInterval> | null = null;

    const update = async () => {
      const TemporalApi = await getTemporal();
      if (!active) return;
      setSummary(computeCountdownSync(TemporalApi, dueTimeIso));
    };

    void update();
    timer = setInterval(() => {
      void update();
    }, 30_000);

    return () => {
      active = false;
      if (timer) clearInterval(timer);
    };
  }, [dueTimeIso, pausedLabel]);

  if (pausedLabel) {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-md border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-1 text-xs font-medium text-[#475569]">
        <Clock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        <span>{pausedLabel}</span>
      </span>
    );
  }

  if (!summary) {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-md border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-1 text-xs font-medium text-[#475569]">
        <Clock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        <span>Menghitung sisa waktu...</span>
      </span>
    );
  }

  if (summary.isOverdue) {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-md border border-[#FECACA] bg-[#FEF2F2] px-2.5 py-1 text-xs font-semibold text-[#DC2626]">
        <AlertTriangle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        <span>
          Terlambat:{" "}
          <time dateTime={summary.isoDuration}>
            {summary.formattedRemaining}
          </time>
        </span>
      </span>
    );
  }

  if (summary.isUrgent) {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-md border border-[#FDE68A] bg-[#FFFBEB] px-2.5 py-1 text-xs font-semibold text-[#B45309]">
        <AlertTriangle className="w-3.5 h-3.5 shrink-0 text-[#DC2626]" aria-hidden="true" />
        <span>
          Segera Kembalikan:{" "}
          <time dateTime={summary.isoDuration}>
            {summary.formattedRemaining}
          </time>
        </span>
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1.5 rounded-md border border-[#BFDBFE] bg-[#EFF6FF] px-2.5 py-1 text-xs font-semibold text-[#2563EB]">
      <Clock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      <span>
        Sisa waktu:{" "}
        <time dateTime={summary.isoDuration}>{summary.formattedRemaining}</time>
      </span>
    </span>
  );
}
