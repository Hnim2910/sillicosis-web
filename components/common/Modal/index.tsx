"use client";
import { useEffect, useId, useRef, useState } from "react";
import type { ReactNode } from "react";
import { X } from "lucide-react";
import { Button } from "@/components/common/Button";

export function Modal({
  open,
  onClose,
  title,
  description,
  children,
  footer,
  wide = false,
  drawer = false,
  className,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children: ReactNode;
  /** Action buttons, kept visible at the bottom while the body scrolls. */
  footer?: ReactNode;
  wide?: boolean;
  /** Full-height panel against the right edge instead of a centred box. */
  drawer?: boolean;
  /** Extra class on the dialog, e.g. "modal-confirm". */
  className?: string;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  /** A drawer being closed slides out to the right first, with its content still shown. */
  const [leaving, setLeaving] = useState(false);
  /** Cancels the end of a slide-out still running (the drawer reopened meanwhile). */
  const cancelLeave = useRef<(() => void) | null>(null);
  useEffect(() => {
    const element = dialog.current;
    if (!open || !element) return;
    cancelLeave.current?.();
    const focused = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    if (!element.open) element.showModal();
    const original = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = original;
      const finish = () => {
        cancel();
        setLeaving(false);
        element.close();
        focused?.focus();
      };
      // Only the drawer's own animation (not one inside it) ends the slide-out.
      const onEnd = (event: AnimationEvent) => {
        if (event.target === element) finish();
      };
      const timer = window.setTimeout(finish, 450); // in case the animation never runs
      const cancel = () => {
        window.clearTimeout(timer);
        element.removeEventListener("animationend", onEnd);
        cancelLeave.current = null;
        setLeaving(false);
      };
      const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (drawer && element.open && element.isConnected && !reduced) {
        cancelLeave.current = cancel;
        setLeaving(true);
        element.addEventListener("animationend", onEnd);
      } else {
        finish();
      }
    };
  }, [open, drawer]);
  const shown = open || leaving;
  return (
    <dialog
      ref={dialog}
      className={[
        drawer ? "modal modal-drawer" : wide ? "modal modal-wide" : "modal",
        leaving && "is-leaving",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => {
        if (event.target === dialog.current) onClose();
      }}
    >
      <div className="modal-header">
        <div>
          <h2 id={titleId}>{title}</h2>
          {description && <p className="modal-description">{description}</p>}
        </div>
        <Button variant="ghost" aria-label="Đóng hộp thoại" onClick={onClose}>
          <X size={20} />
        </Button>
      </div>
      {shown && <div className="modal-body">{children}</div>}
      {shown && footer && <div className="modal-footer">{footer}</div>}
    </dialog>
  );
}
