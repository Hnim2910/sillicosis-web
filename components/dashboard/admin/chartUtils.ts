"use client";
import { useLayoutEffect, useRef, useState } from "react";
import type { CSSProperties, MouseEvent } from "react";

/** Size of an element, kept up to date, so SVG charts draw at real pixels (crisp text, no stretching). */
export function useSize<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [size, setSize] = useState({ width: 0, height: 0 });
  useLayoutEffect(() => {
    const element = ref.current;
    if (!element) return;
    const update = () => setSize({ width: element.clientWidth, height: element.clientHeight });
    update();
    const observer = new ResizeObserver(update);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  return [ref, size] as const;
}

/** Axis top and ticks: 4 even steps of 1, 2, 2.5 or 5 × 10ⁿ covering `max` (at least 1). */
export function niceTicks(max: number, steps = 4) {
  const target = Math.max(max, 1) / steps;
  const power = 10 ** Math.floor(Math.log10(target));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * power).find((s) => s >= target) ?? 10 * power;
  return Array.from({ length: steps + 1 }, (_, i) => Math.round(i * step * 1000) / 1000);
}

const number = new Intl.NumberFormat("vi-VN", { maximumFractionDigits: 2 });
export const formatNumber = (value: number) => number.format(value);

/** Chart colours, matching the dashboard (primary green for success, the "Bị lỗi" red, the amber accent). */
export const CHART_COLORS = {
  success: "#16806f",
  failed: "#b04a4a",
  line: "#a8630b",
  grid: "#c4d1d6",
};

export type Pointer = { x: number; y: number } | null;

/** Cursor position inside the chart box (the element holding the SVG and the tooltip). */
export function pointerIn(event: MouseEvent<SVGElement>, box: HTMLElement | null): Pointer {
  if (!box) return null;
  const rect = box.getBoundingClientRect();
  return { x: event.clientX - rect.left, y: event.clientY - rect.top };
}

/**
 * Tooltip placement: above the cursor (below it near the top of the chart), kept inside the chart horizontally.
 * Without a cursor (keyboard focus) it sits above `fallback`.
 */
export function tooltipStyle(
  pointer: Pointer,
  fallback: { x: number; y: number },
  width: number,
  halfWidth: number,
): CSSProperties {
  const at = pointer ?? fallback;
  const left = Math.min(Math.max(at.x, halfWidth), Math.max(width - halfWidth, halfWidth));
  const below = at.y < 120;
  return {
    left,
    top: at.y,
    transform: below ? "translate(-50%, 18px)" : "translate(-50%, calc(-100% - 14px))",
  };
}
