import { Activity, ArrowDown, ArrowUp, CalendarClock, ImageIcon, ScanLine } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import type { Prediction } from "@/types/prediction";
import { formatDate } from "@/utils/format";
import { formatChance, pointsBetween, previousSuccess } from "@/utils/predictionDisplay";

const DAY = 24 * 60 * 60 * 1000;

interface Kpi {
  label: string;
  value: string;
  unit?: string;
  /** 10px line right under the value. */
  detail?: string;
  caption: ReactNode;
  icon: LucideIcon;
  tone: "teal" | "blue" | "amber" | "green";
}

/** Whole days from an exam date ("YYYY-MM-DD", local day) to `now`; never negative. */
function daysSince(examDate: string, now: number) {
  const [y, m, d] = examDate.slice(0, 10).split("-").map(Number);
  const start = new Date(y, (m || 1) - 1, d || 1).getTime();
  const today = new Date(now);
  const end = new Date(today.getFullYear(), today.getMonth(), today.getDate()).getTime();
  return Math.max(0, Math.round((end - start) / DAY));
}

/** The four numbers of the patient dashboard, as a 2 × 2 block. `predictions` is newest first. */
export function PatientKpis({ predictions, now }: { predictions: Prediction[]; now: number }) {
  const total = predictions.length;
  const recent = predictions.filter(
    (item) => now - new Date(item.createdAt).getTime() <= 30 * DAY,
  ).length;

  const successes = predictions.filter(
    (item) => item.status === "SUCCESS" && item.xacSuat !== null,
  );
  const latest = successes.length
    ? successes.reduce((best, item) =>
        `${item.examDate}|${item.createdAt}` > `${best.examDate}|${best.createdAt}` ? item : best,
      )
    : null;
  const previous = latest ? previousSuccess(successes, latest) : null;

  let trend: ReactNode = latest ? "Chưa có lần khám trước để so sánh" : "Chưa có kết quả";
  if (latest && previous) {
    const points = pointsBetween(latest.xacSuat ?? 0, previous.xacSuat ?? 0);
    const Icon = points >= 0 ? ArrowUp : ArrowDown;
    trend =
      points === 0 ? (
        "Không đổi so với lần khám trước đó"
      ) : (
        <span className={`kpi-trend ${points > 0 ? "up" : "down"}`}>
          <Icon size={15} strokeWidth={2.5} aria-label={points > 0 ? "Tăng" : "Giảm"} />
          <strong>{Math.abs(points)} điểm %</strong>
          <span>so với lần khám trước đó</span>
        </span>
      );
  }

  const withImage = predictions.filter((item) => item.image).length;
  const newestVisit = predictions.reduce<string | null>(
    (best, item) => (!best || item.examDate > best ? item.examDate : best),
    null,
  );
  const days = newestVisit ? daysSince(newestVisit, now) : null;

  const items: Kpi[] = [
    {
      label: "Lượt chẩn đoán",
      value: String(total),
      unit: "lượt",
      caption: recent ? (
        <span className="kpi-trend new">
          <ArrowUp size={15} strokeWidth={2.5} aria-label="Thêm" />
          <strong>{recent}</strong>
          <span>trong 30 ngày qua</span>
        </span>
      ) : (
        "Không có lượt mới trong 30 ngày qua"
      ),
      icon: ScanLine,
      tone: "teal",
    },
    {
      label: "Khả năng gần nhất",
      value: latest ? formatChance(latest.xacSuat ?? 0) : "—",
      detail: latest ? `Ngày khám ${formatDate(latest.examDate)}` : undefined,
      caption: trend,
      icon: Activity,
      tone: "blue",
    },
    {
      label: "Lượt có phim X-quang",
      value: `${withImage}/${total}`,
      unit: "lượt",
      caption:
        total && withImage < total
          ? "Nên bổ sung phim X-quang ngực ở lần khám tới"
          : total
            ? "Mọi lượt đều có phim X-quang"
            : "Chưa có lượt chẩn đoán",
      icon: ImageIcon,
      tone: "amber",
    },
    {
      label: "Lần khám gần nhất",
      value: days === null ? "—" : days === 0 ? "Hôm nay" : String(days),
      unit: days ? "ngày trước" : undefined,
      detail: newestVisit ? `Ngày khám ${formatDate(newestVisit)}` : undefined,
      caption:
        days !== null && days > 365
          ? "Đã quá 12 tháng: nên khám sức khỏe nghề nghiệp lại"
          : "Nên khám định kỳ 6–12 tháng/lần",
      icon: CalendarClock,
      tone: "green",
    },
  ];

  return (
    <div className="kpi-grid">
      {items.map((item) => (
        <div key={item.label} className={`kpi-card kpi-${item.tone}`}>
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
