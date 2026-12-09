"use client";

import React, { useEffect, useId, useRef } from "react";
import { X } from "lucide-react";

interface ModalDialogProps {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  maxWidthClass?: string;
  disableLightDismiss?: boolean;
}

export function ModalDialog({
  open,
  onClose,
  title,
  subtitle,
  children,
  maxWidthClass = "max-w-xl",
  disableLightDismiss = false,
}: ModalDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  // Fallback for light-dismiss where <dialog closedby> is not yet natively supported
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog || disableLightDismiss) return;
    if ("closedBy" in HTMLDialogElement.prototype) return;

    const isOutside = (e: PointerEvent) => {
      const r = dialog.getBoundingClientRect();
      return (
        e.clientX < r.left ||
        e.clientX > r.right ||
        e.clientY < r.top ||
        e.clientY > r.bottom
      );
    };

    let pressedOutside = false;
    const onPointerDown = (e: PointerEvent) => {
      pressedOutside = isOutside(e);
    };
    const onPointerUp = (e: PointerEvent) => {
      if (pressedOutside && isOutside(e)) {
        dialog.close();
      }
      pressedOutside = false;
    };

    dialog.addEventListener("pointerdown", onPointerDown);
    dialog.addEventListener("pointerup", onPointerUp);
    return () => {
      dialog.removeEventListener("pointerdown", onPointerDown);
      dialog.removeEventListener("pointerup", onPointerUp);
    };
  }, [disableLightDismiss]);

  const handleClose = () => {
    const dialog = dialogRef.current;
    if (dialog) {
      dialog.returnValue = "";
    }
    onClose();
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onClose={handleClose}
      {...({ closedby: disableLightDismiss ? "closerequest" : "any" } as Record<
        string,
        string
      >)}
      className={`${maxWidthClass} w-full bg-white text-[#0F172A] border border-[#E2E8F0] rounded-t-2xl sm:rounded-xl shadow-xl`}
    >
      <div className="flex flex-col max-h-[90dvh] sm:max-h-[calc(100dvh-2rem)]">
        <div
          aria-hidden="true"
          className="sm:hidden mx-auto mt-2.5 mb-0.5 h-1.5 w-11 rounded-full bg-[#CBD5E1] shrink-0"
        />
        <div className="flex items-start justify-between gap-4 border-b border-[#E2E8F0] px-4 sm:px-5 py-3.5 sm:py-4 bg-white sticky top-0 z-10 rounded-t-2xl sm:rounded-t-xl">
          <div className="min-w-0">
            <h1 id={titleId} className="text-base sm:text-lg font-bold text-[#0F172A] leading-snug">
              {title}
            </h1>
            {subtitle ? (
              <p className="text-xs sm:text-sm text-[#475569] mt-0.5">{subtitle}</p>
            ) : null}
          </div>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Tutup dialog"
            className="btn-tactile inline-flex items-center justify-center rounded-lg border border-[#E2E8F0] bg-white min-w-[40px] min-h-[40px] sm:min-w-[36px] sm:min-h-[36px] p-2 text-[#475569] hover:bg-[#F1F5F9] hover:text-[#0F172A] shrink-0"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
        <div className="modal-scroll-body overflow-y-auto px-4 sm:px-5 py-4">{children}</div>
      </div>
    </dialog>
  );
}
