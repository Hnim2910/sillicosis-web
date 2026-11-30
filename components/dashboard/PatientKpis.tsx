import {
  Activity,
  ChevronDown,
  ChevronUp,
  ScanLine,
  ShieldCheck,
  TriangleAlert,
} from "lucide-react";
import type { ReactNode } from "react";
import type { Prediction } from "@/types/prediction";
import { predictionOutcome } from "@/services/predictionService";
import { formatDate } from "@/utils/format";
import { formatChance } from "@/utils/predictionDisplay";
import { KpiCards } from "./KpiCards";
import type { Kpi } from "./KpiCards";

const DAY = 24 * 60 * 60 * 1000;

const percentOf = (count: number, total: number) =>
  total ? `${Math.round((count / total) * 100)}%` : "0%";

/** The four numbers of the patient dashboard, as a 2 × 2 block. `predictions` is newest first. */
export function PatientKpis({ predictions, now }: { predictions: Prediction[]; now: number }) {
  const total = predictions.length;
  const recent = predictions.filter(
    (item) => now - new Date(item.createdAt).getTime() <= 30 * DAY,
  ).length;
  const atRisk = predictions.filter((item) => predictionOutcome(item) === "Co").length;
  const low = predictions.filter((item) => predictionOutcome(item) === "Khong").length;
  // Latest score compared with the previous scored screening, with or without an X-ray.
  const scored = predictions.filter((item) => item.status === "SUCCESS" && item.xacSuat !== null);
  const latest = scored[0];
  const previous = scored[1];

  // Nothing to compare with: a neutral placeholder.
  let trend: ReactNode = (
    <span className="kpi-trend">
      <ChevronUp size={16} strokeWidth={2.5} className="kpi-trend__none" aria-hidden="true" />
      <strong>__%</strong>
      <span>so với kì trước</span>
    </span>
  );
  if (latest && previous) {
    const points = Math.round(((latest.xacSuat ?? 0) - (previous.xacSuat ?? 0)) * 100);
    const Icon = points >= 0 ? ChevronUp : ChevronDown;
    trend = (
      <span className={`kpi-trend ${points >= 0 ? "up" : "down"}`}>
        <Icon size={16} strokeWidth={2.5} aria-label={points >= 0 ? "Tăng" : "Giảm"} />
        <strong>{Math.abs(points)}%</strong>
        <span>so với lần trước</span>
      </span>
    );
  }

  const items: Kpi[] = [
    {
      label: "Lượt chẩn đoán",
      value: String(total),
      unit: "lượt",
      caption: recent ? (
        <span className="kpi-trend new">
          <ChevronUp size={16} strokeWidth={2.5} aria-label="Thêm" />
          <strong>{recent}</strong>
          <span>lượt trong 30 ngày qua</span>
        </span>
      ) : (
        "Không có lượt mới trong 30 ngày qua"
      ),
      icon: ScanLine,
      tone: "teal",
    },
    {
      label: "Nguy cơ gần nhất",
      value: latest ? formatChance(latest.xacSuat ?? 0) : "—",
      detail: latest ? `Ngày khám ${formatDate(latest.examDate)}` : undefined,
      caption: trend,
      icon: Activity,
      tone: "blue",
    },
    {
      label: "Có nguy cơ",
      value: String(atRisk),
      unit: "lượt",
      caption: (
        <>
          <strong className="kpi-number">{percentOf(atRisk, total)}</strong> số lượt chẩn đoán
        </>
      ),
      icon: TriangleAlert,
      tone: "amber",
    },
    {
      label: "Nguy cơ thấp",
      value: String(low),
      unit: "lượt",
      caption: (
        <>
          <strong className="kpi-number">{percentOf(low, total)}</strong> số lượt chẩn đoán
        </>
      ),
      icon: ShieldCheck,
      tone: "green",
    },
  ];

  return <KpiCards items={items} />;
}
