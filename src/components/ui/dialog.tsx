"use client";
import { AnimatePresence, motion } from "framer-motion";
import { X } from "lucide-react";
import { useEffect, useId, useRef, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { cn } from "@/lib/format";
import { Button } from "./button";

export function Dialog({
  open,
  onClose,
  title,
  description,
  children,
  footer,
  size = "md",
}: {
  open: boolean;
  onClose: () => void;
  title: ReactNode;
  description?: ReactNode;
  children?: ReactNode;
  footer?: ReactNode;
  size?: "sm" | "md" | "lg" | "xl";
}) {
  const id = useId();
  const panel = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const prev = document.activeElement as HTMLElement | null;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    const t = setTimeout(() => {
      const el = panel.current?.querySelector<HTMLElement>("[data-autofocus], input, select, textarea, button:not([data-close])");
      el?.focus();
    }, 50);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
      clearTimeout(t);
      prev?.focus?.();
    };
  }, [open, onClose]);

  if (typeof document === "undefined") return null;
  const widths = { sm: "max-w-sm", md: "max-w-lg", lg: "max-w-2xl", xl: "max-w-4xl" };

  return createPortal(
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[90] flex items-end justify-center p-0 sm:items-center sm:p-6" role="dialog" aria-modal="true" aria-labelledby={id}>
          <motion.div
            className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={onClose}
          />
          <motion.div
            ref={panel}
            className={cn("glass-strong relative flex max-h-[92vh] w-full flex-col rounded-t-3xl sm:rounded-3xl", widths[size])}
            initial={{ opacity: 0, y: 24, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.98 }}
            transition={{ type: "spring", stiffness: 420, damping: 36 }}
          >
            <div className="flex items-start justify-between gap-4 px-6 pt-6">
              <div>
                <h2 id={id} className="display text-lg font-semibold text-paper">
                  {title}
                </h2>
                {description && <p className="mt-1 text-[13px] leading-relaxed text-silver-dim">{description}</p>}
              </div>
              <button data-close onClick={onClose} className="-mr-2 -mt-1 rounded-full p-2 text-silver-dim transition hover:bg-white/5 hover:text-paper" aria-label="Close">
                <X className="size-4" />
              </button>
            </div>
            <div className="overflow-y-auto px-6 py-5">{children}</div>
            {footer && <div className="flex flex-wrap justify-end gap-2 border-t border-white/[0.06] px-6 py-4">{footer}</div>}
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body,
  );
}

export function ConfirmDialog({
  open,
  onClose,
  onConfirm,
  title,
  body,
  confirmLabel = "Delete",
  loading,
  requireText,
}: {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  body: ReactNode;
  confirmLabel?: string;
  loading?: boolean;
  requireText?: string;
}) {
  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={title}
      size="sm"
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <ConfirmButton requireText={requireText} onConfirm={onConfirm} loading={loading} label={confirmLabel} />
        </>
      }
    >
      <div className="text-sm leading-relaxed text-silver">{body}</div>
      {requireText && (
        <p className="mt-3 text-[12px] text-silver-dim">
          Type <span className="font-mono text-paper">{requireText}</span> to confirm.
        </p>
      )}
      {requireText && <input id="confirm-text" className="field mt-2" autoComplete="off" data-autofocus />}
    </Dialog>
  );
}

function ConfirmButton({ requireText, onConfirm, loading, label }: { requireText?: string; onConfirm: () => void; loading?: boolean; label: string }) {
  return (
    <Button
      variant="danger"
      loading={loading}
      onClick={() => {
        if (requireText) {
          const v = (document.getElementById("confirm-text") as HTMLInputElement | null)?.value;
          if (v !== requireText) {
            (document.getElementById("confirm-text") as HTMLInputElement | null)?.focus();
            return;
          }
        }
        onConfirm();
      }}
    >
      {label}
    </Button>
  );
}
