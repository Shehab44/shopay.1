"use client";

import { useEffect } from "react";
import { AlertTriangle, Loader2, X } from "lucide-react";

export interface ConfirmDialogProps {
  isOpen: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  variant?: "default" | "danger";
  isLoading?: boolean;
  onConfirm: () => void | Promise<void>;
  onCancel: () => void;
}

export default function ConfirmDialog({
  isOpen,
  title,
  message,
  confirmLabel = "تأكيد",
  cancelLabel = "إلغاء",
  variant = "default",
  isLoading = false,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  useEffect(() => {
    if (!isOpen) return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !isLoading) {
        onCancel();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, isLoading, onCancel]);

  if (!isOpen) return null;

  const isDanger = variant === "danger";

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-dialog-title"
      aria-describedby="confirm-dialog-message"
      dir="rtl"
      className="fixed inset-0 z-[130] flex items-center justify-center p-4 bg-[#1C1917]/55 backdrop-blur-[2px]"
      onClick={() => {
        if (!isLoading) onCancel();
      }}
    >
      <div
        className="w-full max-w-md rounded-2xl bg-white border border-[#EAE4DC] shadow-2xl overflow-hidden text-right"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3 px-5 py-4 bg-[#FAF6F2] border-b border-[#EAE4DC]">
          <div className="flex items-center gap-2.5 min-w-0">
            <span
              className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 border ${
                isDanger
                  ? "bg-red-50 text-red-600 border-red-200"
                  : "bg-white text-[#B87333] border-[#EAE4DC]"
              }`}
            >
              <AlertTriangle className="w-4 h-4" />
            </span>
            <h3
              id="confirm-dialog-title"
              className="text-sm sm:text-base font-extrabold text-[#1C1917] leading-snug"
            >
              {title}
            </h3>
          </div>

          <button
            type="button"
            disabled={isLoading}
            onClick={onCancel}
            aria-label="إغلاق"
            className="p-1.5 rounded-lg text-[#57534E] hover:text-[#1C1917] hover:bg-white disabled:opacity-40 transition-colors cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="px-5 py-4 bg-white">
          <p
            id="confirm-dialog-message"
            className="text-xs sm:text-sm text-[#57534E] leading-relaxed"
          >
            {message}
          </p>
        </div>

        {/* Actions */}
        <div className="flex items-center justify-end gap-2.5 px-5 py-3.5 bg-[#FAF6F2]/70 border-t border-[#EAE4DC]">
          <button
            type="button"
            disabled={isLoading}
            onClick={onCancel}
            className="px-4 py-2 rounded-xl border border-[#EAE4DC] bg-white hover:bg-[#FAF6F2] text-xs sm:text-sm font-bold text-[#5C4033] disabled:opacity-50 transition-colors cursor-pointer"
          >
            {cancelLabel}
          </button>

          <button
            type="button"
            disabled={isLoading}
            onClick={() => void onConfirm()}
            className={`inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl text-xs sm:text-sm font-bold text-white disabled:opacity-60 transition-colors cursor-pointer ${
              isDanger
                ? "bg-red-600 hover:bg-red-700"
                : "bg-[#5C4033] hover:bg-[#463026]"
            }`}
          >
            {isLoading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
            <span>{confirmLabel}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
