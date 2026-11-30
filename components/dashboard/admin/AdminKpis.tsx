import { ChevronUp, CircleCheck, ScanLine, Timer, UsersRound } from "lucide-react";
import type { AdminStats } from "@/services/adminStatsService";
import { KpiCards } from "../KpiCards";
import type { Kpi } from "../KpiCards";

/** "14,2" for 14 200 ms; whole seconds from 100 s. */
export function formatSeconds(ms: number) {
  const seconds = ms / 1000;
  return seconds.toLocaleString("vi-VN", { maximumFractionDigits: seconds >= 100 ? 0 : 1 });
}

/** "^ 12 <unit> trong 30 ngày qua", or a plain line when there is nothing new. */
function newCaption(count: number, unit: string, days: number) {
  return count ? (
    <span className="kpi-trend new">
      <ChevronUp size={16} strokeWidth={2.5} aria-label="Thêm" />
      <strong>{count}</strong>
      <span>
        {unit} trong {days} ngày qua
      </span>
    </span>
  ) : (
    `Không có ${unit} trong ${days} ngày qua`
  );
}

/** The admin dashboard's four numbers, in one row: accounts, screenings, model time, success rate. */
export function AdminKpis({ stats }: { stats: AdminStats }) {
  const days = stats.windowDays;
  const { duration, success } = stats;
  const rate = success.total ? Math.round((success.succeeded / success.total) * 1000) / 10 : null;
  const byKind = [
    duration.medianWithImageMs !== null && `Có phim: ${formatSeconds(duration.medianWithImageMs)} giây`,
    duration.medianWithoutImageMs !== null &&
      `Chỉ lâm sàng: ${formatSeconds(duration.medianWithoutImageMs)} giây`,
  ].filter(Boolean);

  const items: Kpi[] = [
    {
      label: "Tổng tài khoản",
      value: String(stats.accounts.total),
      unit: "tài khoản",
      caption: newCaption(stats.accounts.recent, "mới", days),
      icon: UsersRound,
      tone: "teal",
    },
    {
      label: "Tổng lượt chẩn đoán",
      value: String(stats.predictions.total),
      unit: "lượt",
      caption: newCaption(stats.predictions.recent, "lượt", days),
      icon: ScanLine,
      tone: "blue",
    },
    {
      label: "Thời gian chẩn đoán",
      value: duration.medianMs === null ? "—" : formatSeconds(duration.medianMs),
      unit: duration.medianMs === null ? undefined : "giây",
      detail: `Trung vị trong ${days} ngày qua`,
      caption:
        duration.p95Ms === null ? (
          `Chưa có lượt nào được đo trong ${days} ngày qua`
        ) : (
          <>
            5% chậm nhất: <strong className="kpi-number">{formatSeconds(duration.p95Ms)} giây</strong>
          </>
        ),
      hint: byKind.length
        ? `Trung vị theo loại lượt — ${byKind.join(" · ")} (${duration.measured} lượt được đo)`
        : undefined,
      icon: Timer,
      tone: "teal",
    },
    {
      label: "Tỉ lệ chẩn đoán thành công",
      value: rate === null ? "—" : rate.toLocaleString("vi-VN"),
      unit: rate === null ? undefined : "%",
      detail: `Trong ${days} ngày qua`,
      caption: success.total ? (
        <>
          <strong className="kpi-number">{success.failed}</strong> lỗi trên {success.total} lượt
        </>
      ) : (
        `Chưa có lượt nào trong ${days} ngày qua`
      ),
      hint: success.total
        ? `${success.succeeded} lượt thành công, ${success.failed} lượt lỗi (quá thời gian chờ mô hình)`
        : undefined,
      icon: CircleCheck,
      tone: "green",
    },
  ];
  return <KpiCards items={items} className="kpi-grid--row" />;
}
