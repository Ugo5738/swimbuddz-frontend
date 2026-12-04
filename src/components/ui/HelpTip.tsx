"use client";

import { Info, X } from "lucide-react";
import {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { createPortal } from "react-dom";

export interface HelpTipProps {
  /** Short heading shown at the top of the popover. */
  title: string;
  /** Plain-English explanation of what this control, concept, or section does. */
  description: string;
  /** Optional concrete example shown in a muted callout. */
  example?: string;
  /** Optional practical tip or guardrail shown in a subtle cyan callout. */
  tip?: string;
  /** Visual size of the trigger icon button. Defaults to "sm". */
  size?: "xs" | "sm";
  /** Optional custom aria-label for the trigger button. */
  ariaLabel?: string;
  /** Optional wrapper className (useful for spacing or contextual color overrides). */
  className?: string;
}

const POPOVER_MAX_WIDTH = 320;
const VIEWPORT_MARGIN = 12;
const VERTICAL_GAP = 8;
const HOVER_CLOSE_DELAY_MS = 140;

interface PopoverCoords {
  top: number;
  left: number;
  placement: "top" | "bottom";
}

export function HelpTip({
  title,
  description,
  example,
  tip,
  size = "sm",
  ariaLabel,
  className = "",
}: HelpTipProps) {
  const popoverId = useId();
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const popoverRef = useRef<HTMLDivElement | null>(null);
  const closeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const suppressNextFocusRef = useRef(false);

  const [open, setOpen] = useState(false);
  const [pinned, setPinned] = useState(false);
  const [coords, setCoords] = useState<PopoverCoords | null>(null);

  const clearCloseTimer = useCallback(() => {
    if (closeTimerRef.current) {
      clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  }, []);

  const closeAll = useCallback(() => {
    clearCloseTimer();
    setOpen(false);
    setPinned(false);
  }, [clearCloseTimer]);

  const scheduleHoverClose = useCallback(() => {
    if (pinned) return;
    clearCloseTimer();
    closeTimerRef.current = setTimeout(() => {
      setOpen(false);
    }, HOVER_CLOSE_DELAY_MS);
  }, [pinned, clearCloseTimer]);

  const updatePosition = useCallback(() => {
    const trigger = triggerRef.current;
    if (!trigger || typeof window === "undefined") return;

    const rect = trigger.getBoundingClientRect();
    const popoverHeight = popoverRef.current?.offsetHeight ?? 160;
    const popoverWidth = Math.min(
      POPOVER_MAX_WIDTH,
      window.innerWidth - VIEWPORT_MARGIN * 2,
    );

    const spaceBelow = window.innerHeight - rect.bottom;
    const spaceAbove = rect.top;
    const placeAbove =
      spaceBelow < popoverHeight + VERTICAL_GAP + VIEWPORT_MARGIN &&
      spaceAbove > spaceBelow;

    const top = placeAbove
      ? Math.max(VIEWPORT_MARGIN, rect.top - popoverHeight - VERTICAL_GAP)
      : Math.min(
          window.innerHeight - popoverHeight - VIEWPORT_MARGIN,
          rect.bottom + VERTICAL_GAP,
        );

    const idealLeft = rect.left + rect.width / 2 - popoverWidth / 2;
    const left = Math.max(
      VIEWPORT_MARGIN,
      Math.min(window.innerWidth - popoverWidth - VIEWPORT_MARGIN, idealLeft),
    );

    setCoords({
      top,
      left,
      placement: placeAbove ? "top" : "bottom",
    });
  }, []);

  useLayoutEffect(() => {
    if (!open) return;
    updatePosition();
    const raf = window.requestAnimationFrame(updatePosition);
    return () => window.cancelAnimationFrame(raf);
  }, [open, updatePosition]);

  useEffect(() => {
    if (!open) return;
    const onScrollOrResize = () => updatePosition();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        closeAll();
        suppressNextFocusRef.current = true;
        triggerRef.current?.focus();
      }
    };
    const onPointerDown = (event: MouseEvent | TouchEvent) => {
      const target = event.target as Node | null;
      if (!target) return;
      if (triggerRef.current?.contains(target)) return;
      if (popoverRef.current?.contains(target)) return;
      closeAll();
    };

    window.addEventListener("scroll", onScrollOrResize, true);
    window.addEventListener("resize", onScrollOrResize);
    document.addEventListener("keydown", onKeyDown);
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("touchstart", onPointerDown);

    return () => {
      window.removeEventListener("scroll", onScrollOrResize, true);
      window.removeEventListener("resize", onScrollOrResize);
      document.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("touchstart", onPointerDown);
    };
  }, [open, updatePosition, closeAll]);

  useEffect(() => clearCloseTimer, [clearCloseTimer]);

  const iconSize = size === "xs" ? "h-3.5 w-3.5" : "h-4 w-4";
  const buttonSize = size === "xs" ? "h-5 w-5" : "h-6 w-6";

  const popover =
    open && typeof document !== "undefined"
      ? createPortal(
          <div
            ref={popoverRef}
            id={popoverId}
            role="dialog"
            aria-label={title}
            onMouseEnter={clearCloseTimer}
            onMouseLeave={scheduleHoverClose}
            style={
              coords
                ? {
                    position: "fixed",
                    top: coords.top,
                    left: coords.left,
                    width: Math.min(
                      POPOVER_MAX_WIDTH,
                      typeof window !== "undefined"
                        ? window.innerWidth - VIEWPORT_MARGIN * 2
                        : POPOVER_MAX_WIDTH,
                    ),
                  }
                : { position: "fixed", top: -9999, left: -9999 }
            }
            className="z-[80] rounded-xl border border-slate-200/90 bg-white p-3.5 text-left text-slate-800 shadow-xl ring-1 ring-slate-900/5"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-cyan-50 text-cyan-700">
                  <Info className="h-3.5 w-3.5" aria-hidden="true" />
                </span>
                <p className="text-xs font-bold leading-snug text-slate-900">
                  {title}
                </p>
              </div>
              <button
                type="button"
                aria-label="Close help popover"
                onClick={(event) => {
                  event.stopPropagation();
                  closeAll();
                }}
                className="rounded p-0.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-slate-600">
              {description}
            </p>
            {example ? (
              <div className="mt-2 rounded-lg bg-slate-50 px-2.5 py-1.5 text-[11px] leading-relaxed text-slate-700">
                <span className="font-semibold text-slate-800">Example: </span>
                {example}
              </div>
            ) : null}
            {tip ? (
              <div className="mt-2 rounded-lg border border-cyan-100 bg-cyan-50/70 px-2.5 py-1.5 text-[11px] leading-relaxed text-cyan-950">
                <span className="font-semibold text-cyan-900">Tip: </span>
                {tip}
              </div>
            ) : null}
          </div>,
          document.body,
        )
      : null;

  return (
    <span className={`inline-flex items-center align-middle ${className}`}>
      <button
        ref={triggerRef}
        type="button"
        aria-label={ariaLabel ?? `Learn about ${title}`}
        aria-expanded={open}
        aria-controls={open ? popoverId : undefined}
        onMouseEnter={() => {
          clearCloseTimer();
          setOpen(true);
        }}
        onMouseLeave={scheduleHoverClose}
        onFocus={() => {
          if (suppressNextFocusRef.current) {
            suppressNextFocusRef.current = false;
            return;
          }
          clearCloseTimer();
          setOpen(true);
        }}
        onBlur={(event) => {
          if (pinned) return;
          const next = event.relatedTarget as Node | null;
          if (next && popoverRef.current?.contains(next)) return;
          scheduleHoverClose();
        }}
        onClick={(event) => {
          event.stopPropagation();
          clearCloseTimer();
          if (pinned && open) {
            closeAll();
          } else {
            setPinned(true);
            setOpen(true);
          }
        }}
        className={`inline-flex ${buttonSize} items-center justify-center rounded-full text-slate-400 transition hover:bg-cyan-50 hover:text-cyan-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 ${
          open ? "bg-cyan-50 text-cyan-700" : ""
        }`}
      >
        <Info className={iconSize} aria-hidden="true" />
      </button>
      {popover}
    </span>
  );
}
