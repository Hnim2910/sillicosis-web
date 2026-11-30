import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/utils/format";

export interface Kpi {
  label: string;
  value: string;
  unit?: string;
  /** 10px line right under the value. */
  detail?: string;
  caption: ReactNode;
  /** Shown on hover over the card (extra figures). */
  hint?: string;
  icon: LucideIcon;
  tone: "teal" | "blue" | "amber" | "green";
}

/** The dashboard's KPI cards (patient: a 2 × 2 block; admin: one row of four with `kpi-grid--row`). */
export function KpiCards({ items, className }: { items: Kpi[]; className?: string }) {
  return (
    <div className={cn("kpi-grid", className)}>
      {items.map((item) => (
        <div key={item.label} className={`kpi-card kpi-${item.tone}`} title={item.hint}>
          <div className="kpi-top">
            <span className="kpi-label">{item.label}</span>
            <span className="kpi-icon">
              <item.icon size={18} />
            </span>
          </div>
          <p className="kpi-value">
            {item.value}
            {item.unit && <small>{item.unit}</small>}
          </p>
          {item.detail && (
            <p>
              <span className="kpi-detail">{item.detail}</span>
            </p>
          )}
          <p className="kpi-caption">{item.caption}</p>
          <span className="kpi-decor" aria-hidden="true" />
        </div>
      ))}
    </div>
  );
}
