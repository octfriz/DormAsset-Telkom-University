"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { AlertTriangle, CheckCircle2, Info, X } from "lucide-react";

type ToastSeverity = "success" | "error" | "info";

interface ToastItem {
  id: string;
  message: string;
  severity: ToastSeverity;
}

interface AnnouncerContextValue {
  announce: (message: string, severity?: ToastSeverity) => void;
}

const AnnouncerContext = createContext<AnnouncerContextValue>({
  announce: () => {},
});

function inferSeverity(message: string): ToastSeverity {
  const lower = message.toLowerCase();
  if (
    lower.includes("gagal") ||
    lower.includes("ditolak") ||
    lower.includes("terkunci") ||
    lower.includes("error") ||
    lower.includes("tidak valid")
  ) {
    return "error";
  }
  if (
    lower.includes("berhasil") ||
    lower.includes("tersimpan") ||
    lower.includes("selesai") ||
    lower.includes("lolos") ||
    lower.includes("disetujui") ||
    lower.includes("aktif")
  ) {
    return "success";
  }
  return "info";
}

export function AnnouncerProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [liveMessage, setLiveMessage] = useState("");
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [paused, setPaused] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const regionRef = useRef<HTMLDivElement>(null);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const announce = useCallback(
    (nextMessage: string, explicitSeverity?: ToastSeverity) => {
      if (timerRef.current) clearTimeout(timerRef.current);
      setLiveMessage("");
      timerRef.current = setTimeout(() => {
        setLiveMessage(nextMessage);
      }, 80);

      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      const severity = explicitSeverity ?? inferSeverity(nextMessage);
      setToasts((prev) => [...prev.slice(-2), { id, message: nextMessage, severity }]);
    },
    []
  );

  // Manage popover="manual" top-layer visibility cleanly without overlapping open modals
  useEffect(() => {
    const el = regionRef.current as (HTMLDivElement & {
      showPopover?: () => void;
      hidePopover?: () => void;
    }) | null;
    if (!el || typeof el.showPopover !== "function") return;

    const modalOpen = Boolean(document.querySelector("dialog[open]"));
    if (toasts.length > 0 && !modalOpen) {
      try {
        if (!el.matches(":popover-open")) el.showPopover();
      } catch {
        // ignore if already open
      }
    } else if (toasts.length === 0) {
      try {
        if (el.matches(":popover-open")) el.hidePopover();
      } catch {
        // ignore
      }
    }
  }, [toasts]);

  // Auto-dismiss oldest toast unless hovered or focused inside toast region
  useEffect(() => {
    if (toasts.length === 0 || paused) return;
    const t = setTimeout(() => {
      setToasts((prev) => prev.slice(1));
    }, 4500);
    return () => clearTimeout(t);
  }, [toasts, paused]);

  return (
    <AnnouncerContext.Provider value={{ announce }}>
      {children}

      {/* Screen reader live region */}
      <div aria-live="polite" aria-atomic="true" className="visually-hidden">
        {liveMessage}
      </div>

      {/* Visible Top-Layer Non-Intrusive Toast Stack */}
      <div
        ref={regionRef}
        role="region"
        aria-label="Notifikasi aksi"
        {...({ popover: "manual" } as Record<string, string>)}
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => setPaused(false)}
        onFocus={() => setPaused(true)}
        onBlur={() => setPaused(false)}
        className="fixed bottom-20 md:bottom-5 right-4 left-4 md:left-auto md:w-96 z-50 m-0 p-0 bg-transparent border-0 pointer-events-none flex flex-col gap-2"
      >
        {toasts.map((toast) => {
          const styleMap =
            toast.severity === "success"
              ? "border-[#A7F3D0] border-l-4 border-l-[#059669] bg-white text-[#0F172A]"
              : toast.severity === "error"
              ? "border-[#FECACA] border-l-4 border-l-[#DC2626] bg-white text-[#0F172A]"
              : "border-[#CBD5E1] border-l-4 border-l-[#0F172A] bg-white text-[#0F172A]";

          return (
            <div
              key={toast.id}
              className={`toast-item pointer-events-auto rounded-xl border p-3.5 shadow-lg flex items-start justify-between gap-3 ${styleMap}`}
            >
              <div className="flex items-start gap-2.5 min-w-0">
                {toast.severity === "success" ? (
                  <CheckCircle2
                    className="w-4 h-4 text-[#059669] shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                ) : toast.severity === "error" ? (
                  <AlertTriangle
                    className="w-4 h-4 text-[#DC2626] shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                ) : (
                  <Info
                    className="w-4 h-4 text-[#2563EB] shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                )}
                <p className="text-xs sm:text-sm font-medium leading-snug">
                  {toast.message}
                </p>
              </div>
              <button
                type="button"
                onClick={() => dismissToast(toast.id)}
                aria-label="Tutup notifikasi"
                className="rounded-md p-1 text-[#64748B] hover:bg-[#F1F5F9] hover:text-[#0F172A] shrink-0"
              >
                <X className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>
          );
        })}
      </div>
    </AnnouncerContext.Provider>
  );
}

export function useAnnouncer() {
  return useContext(AnnouncerContext);
}
