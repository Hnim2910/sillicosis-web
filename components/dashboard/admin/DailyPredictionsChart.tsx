"use client";
import { useState } from "react";
import type { AdminStats } from "@/services/adminStatsService";
import { Card, CardHeader } from "@/components/common/Card";
import { CHART_COLORS, niceTicks, pointerIn, tooltipStyle, useSize } from "./chartUtils";
import type { Pointer } from "./chartUtils";

/** The chart fills the card beside it (the recent accounts table), at least MIN_HEIGHT tall. */
const MIN_HEIGHT = 220;
const PAD = { top: 34, right: 12, bottom: 30, left: 38 };
const WEEKDAYS = ["CN", "T2", "T3", "T4", "T5", "T6", "T7"];
const WEEKDAY_NAMES = ["Chủ nhật", "Thứ Hai", "Thứ Ba", "Thứ Tư", "Thứ Năm", "Thứ Sáu", "Thứ Bảy"];

const SERIES = [
  { key: "succeeded", label: "Thành công", color: CHART_COLORS.success },
  { key: "failed", label: "Bị lỗi", color: CHART_COLORS.failed },
] as const;

function parts(date: string) {
  const [year, month, day] = date.split("-").map(Number);
  const weekday = new Date(year, month - 1, day).getDay();
  const dm = `${String(day).padStart(2, "0")}/${String(month).padStart(2, "0")}`;
  return { short: `${WEEKDAYS[weekday]} ${dm}`, full: `${WEEKDAY_NAMES[weekday]}, ${dm}/${year}` };
}

/**
 * Stacked columns of the last 7 days: successful screenings (green) with failed ones (red) on top. The tooltip
 * follows the cursor over a day's column.
 */
export function DailyPredictionsChart({ daily }: { daily: AdminStats["daily"] }) {
  const [box, size] = useSize<HTMLDivElement>();
  const [active, setActive] = useState<number | null>(null);
  const [pointer, setPointer] = useState<Pointer>(null);
  const width = size.width;
  const height = Math.max(MIN_HEIGHT, size.height);
  const totals = daily.map((day) => day.succeeded + day.failed);
  const ticks = niceTicks(Math.max(...totals, 0));
  const top = ticks[ticks.length - 1];
  const plotWidth = Math.max(0, width - PAD.left - PAD.right);
  const plotHeight = height - PAD.top - PAD.bottom;
  const slot = plotWidth / Math.max(daily.length, 1);
  const barWidth = Math.min(44, slot * 0.56);
  const y = (value: number) => PAD.top + plotHeight - (value / top) * plotHeight;
  const empty = totals.every((total) => total === 0);
  const current = active === null ? null : daily[active];
  const follow = (event: React.MouseEvent<SVGElement>) => setPointer(pointerIn(event, box.current));

  return (
    <Card className="h-full chart-card">
      <CardHeader
        title="Hiệu năng chẩn đoán theo ngày"
        description="7 ngày gần nhất, theo trạng thái xử lý"
      />
      <div className="chart-body">
        <div
          ref={box}
          className="bar-chart bar-chart--fill"
          onMouseLeave={() => {
            setActive(null);
            setPointer(null);
          }}
        >
          {width > 0 && (
            <svg
              width={width}
              height={height}
              role="img"
              aria-label={daily
                .map((day) => `${parts(day.date).full}: ${day.succeeded} thành công, ${day.failed} bị lỗi`)
                .join("; ")}
            >
              <text x={PAD.left - 8} y={PAD.top - 16} textAnchor="end" className="chart-axis-title">
                Lượt
              </text>
              {ticks.map((tick) => (
                <g key={tick}>
                  <line
                    x1={PAD.left}
                    x2={width - PAD.right}
                    y1={y(tick)}
                    y2={y(tick)}
                    stroke={CHART_COLORS.grid}
                    strokeDasharray={tick === 0 ? undefined : "4 4"}
                  />
                  <text x={PAD.left - 8} y={y(tick) + 4} textAnchor="end" className="chart-axis">
                    {tick}
                  </text>
                </g>
              ))}
              {daily.map((day, index) => {
                const center = PAD.left + slot * index + slot / 2;
                const x = center - barWidth / 2;
                const total = totals[index];
                return (
                  <g key={day.date}>
                    {active === index && (
                      <rect
                        x={PAD.left + slot * index + 2}
                        y={PAD.top - 6}
                        width={slot - 4}
                        height={plotHeight + 6}
                        rx={8}
                        className="chart-hover-band"
                      />
                    )}
                    {day.succeeded > 0 && (
                      <rect
                        x={x}
                        y={y(day.succeeded)}
                        width={barWidth}
                        height={y(0) - y(day.succeeded)}
                        rx={day.failed ? 0 : 4}
                        fill={CHART_COLORS.success}
                      />
                    )}
                    {day.failed > 0 && (
                      <rect
                        x={x}
                        y={y(total)}
                        width={barWidth}
                        height={y(day.succeeded) - y(total)}
                        rx={4}
                        fill={CHART_COLORS.failed}
                      />
                    )}
                    {total > 0 && (
                      <text x={center} y={y(total) - 6} textAnchor="middle" className="chart-value">
                        {total}
                      </text>
                    )}
                    <text x={center} y={height - 8} textAnchor="middle" className="chart-axis">
                      {index === daily.length - 1 ? "Hôm nay" : parts(day.date).short}
                    </text>
                    <rect
                      x={PAD.left + slot * index}
                      y={PAD.top}
                      width={slot}
                      height={plotHeight}
                      fill="transparent"
                      tabIndex={0}
                      aria-label={`${parts(day.date).full}: ${day.succeeded} thành công, ${day.failed} bị lỗi`}
                      onMouseEnter={(event) => {
                        setActive(index);
                        follow(event);
                      }}
                      onMouseMove={follow}
                      onFocus={() => {
                        setActive(index);
                        setPointer(null);
                      }}
                      onBlur={() => setActive(null)}
                      className="chart-hit"
                    />
                  </g>
                );
              })}
            </svg>
          )}
          {empty && width > 0 && (
            <p className="chart-empty">Chưa có lượt chẩn đoán nào trong 7 ngày qua</p>
          )}
          {current && active !== null && (
            <div
              className="chart-tooltip"
              role="status"
              style={tooltipStyle(
                pointer,
                { x: PAD.left + slot * active + slot / 2, y: y(totals[active]) },
                width,
                95,
              )}
            >
              <strong>{parts(current.date).full}</strong>
              {SERIES.map((series) => (
                <span key={series.key} className="chart-tooltip__row">
                  <span className="legend-dot" style={{ background: series.color }} />
                  {series.label}: <b>{current[series.key]}</b> lượt
                </span>
              ))}
              <span className="chart-tooltip__total">Tổng: {totals[active]} lượt</span>
            </div>
          )}
        </div>
        <ul className="chart-legend">
          {SERIES.map((series) => (
            <li key={series.key}>
              <span className="legend-dot" style={{ background: series.color }} />
              {series.label}
            </li>
          ))}
        </ul>
      </div>
    </Card>
  );
}
