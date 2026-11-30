"use client";
import { useId, useState } from "react";
import type { AdminStats } from "@/services/adminStatsService";
import { Card, CardHeader } from "@/components/common/Card";
import { CHART_COLORS, formatNumber, niceTicks, pointerIn, tooltipStyle, useSize } from "./chartUtils";
import type { Pointer } from "./chartUtils";

const HEIGHT = 280;
const PAD = { top: 34, right: 44, bottom: 30, left: 44 };

const hourRange = (hour: number) =>
  `${String(hour).padStart(2, "0")}:00 – ${String(hour).padStart(2, "0")}:59`;

/**
 * User activity around the clock: columns = distinct users signed in / active in the hour (left axis), line with a
 * light fill down to the x-axis = screenings created in the hour (right axis); both are averages per day over the
 * last 30 days. The tooltip follows the cursor over an hour.
 */
export function HourlyActivityChart({
  hourly,
  days,
}: {
  hourly: AdminStats["hourly"];
  days: number;
}) {
  const [box, { width }] = useSize<HTMLDivElement>();
  const [active, setActive] = useState<number | null>(null);
  const [pointer, setPointer] = useState<Pointer>(null);
  const fillId = useId();
  const userTicks = niceTicks(Math.max(...hourly.map((item) => item.activeUsers), 0));
  const predictionTicks = niceTicks(Math.max(...hourly.map((item) => item.predictions), 0));
  const userTop = userTicks[userTicks.length - 1];
  const predictionTop = predictionTicks[predictionTicks.length - 1];
  const plotWidth = Math.max(0, width - PAD.left - PAD.right);
  const plotHeight = HEIGHT - PAD.top - PAD.bottom;
  const slot = plotWidth / 24;
  const barWidth = Math.min(26, slot * 0.6);
  const yUsers = (value: number) => PAD.top + plotHeight - (value / userTop) * plotHeight;
  const yPredictions = (value: number) =>
    PAD.top + plotHeight - (value / predictionTop) * plotHeight;
  const center = (hour: number) => PAD.left + slot * hour + slot / 2;
  const points = hourly.map((item) => `${center(item.hour)},${yPredictions(item.predictions)}`);
  const line = `M${points.join(" L")}`;
  const area = `${line} L${center(23)},${yPredictions(0)} L${center(0)},${yPredictions(0)} Z`;
  const empty = hourly.every((item) => item.activeUsers === 0 && item.predictions === 0);
  const current = active === null ? null : hourly[active];
  const follow = (event: React.MouseEvent<SVGElement>) => setPointer(pointerIn(event, box.current));

  return (
    <Card className="chart-card">
      <CardHeader
        title="Xu hướng hoạt động của người dùng theo từng mốc giờ trong ngày"
        description={`Trung bình mỗi ngày trong ${days} ngày qua`}
        action={
          <ul className="chart-legend chart-legend--inline">
            <li>
              <span className="legend-dot" style={{ background: CHART_COLORS.success }} />
              Người dùng hoạt động
            </li>
            <li>
              <span className="legend-line" style={{ background: CHART_COLORS.line }} />
              Lượt chẩn đoán
            </li>
          </ul>
        }
      />
      <div className="chart-body">
        <div
          ref={box}
          className="bar-chart"
          onMouseLeave={() => {
            setActive(null);
            setPointer(null);
          }}
        >
          {width > 0 && (
            <svg
              width={width}
              height={HEIGHT}
              role="img"
              aria-label={`Hoạt động theo giờ, trung bình mỗi ngày trong ${days} ngày qua. ${hourly
                .filter((item) => item.activeUsers || item.predictions)
                .map(
                  (item) =>
                    `${item.hour} giờ: ${formatNumber(item.activeUsers)} người, ${formatNumber(item.predictions)} lượt`,
                )
                .join("; ")}`}
            >
              <defs>
                <linearGradient id={fillId} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={CHART_COLORS.line} stopOpacity={0.28} />
                  <stop offset="100%" stopColor={CHART_COLORS.line} stopOpacity={0.04} />
                </linearGradient>
              </defs>
              {userTicks.map((tick, index) => (
                <g key={tick}>
                  <line
                    x1={PAD.left}
                    x2={width - PAD.right}
                    y1={yUsers(tick)}
                    y2={yUsers(tick)}
                    stroke={CHART_COLORS.grid}
                    strokeDasharray={tick === 0 ? undefined : "4 4"}
                  />
                  <text x={PAD.left - 8} y={yUsers(tick) + 4} textAnchor="end" className="chart-axis">
                    {formatNumber(tick)}
                  </text>
                  <text
                    x={width - PAD.right + 8}
                    y={yUsers(tick) + 4}
                    textAnchor="start"
                    className="chart-axis"
                  >
                    {formatNumber(predictionTicks[index])}
                  </text>
                </g>
              ))}
              <text x={PAD.left - 8} y={PAD.top - 16} textAnchor="end" className="chart-axis-title">
                Người
              </text>
              <text
                x={width - PAD.right + 8}
                y={PAD.top - 16}
                textAnchor="start"
                className="chart-axis-title"
              >
                Lượt
              </text>
              {hourly.map((item) => (
                <g key={item.hour}>
                  {active === item.hour && (
                    <rect
                      x={PAD.left + slot * item.hour + 1}
                      y={PAD.top - 4}
                      width={slot - 2}
                      height={plotHeight + 4}
                      rx={6}
                      className="chart-hover-band"
                    />
                  )}
                  {item.activeUsers > 0 && (
                    <rect
                      x={center(item.hour) - barWidth / 2}
                      y={yUsers(item.activeUsers)}
                      width={barWidth}
                      height={yUsers(0) - yUsers(item.activeUsers)}
                      rx={4}
                      fill={CHART_COLORS.success}
                    />
                  )}
                  <text x={center(item.hour)} y={HEIGHT - 8} textAnchor="middle" className="chart-axis">
                    {item.hour}
                  </text>
                </g>
              ))}
              <path d={area} fill={`url(#${fillId})`} />
              <path d={line} fill="none" stroke={CHART_COLORS.line} strokeWidth={2.25} />
              {hourly.map((item) => (
                <circle
                  key={item.hour}
                  cx={center(item.hour)}
                  cy={yPredictions(item.predictions)}
                  r={active === item.hour ? 5 : 3.5}
                  fill="#fff"
                  stroke={CHART_COLORS.line}
                  strokeWidth={2}
                />
              ))}
              {hourly.map((item) => (
                <rect
                  key={item.hour}
                  x={PAD.left + slot * item.hour}
                  y={PAD.top}
                  width={slot}
                  height={plotHeight}
                  fill="transparent"
                  tabIndex={0}
                  aria-label={`${hourRange(item.hour)}: ${formatNumber(item.activeUsers)} người dùng, ${formatNumber(item.predictions)} lượt chẩn đoán mỗi ngày`}
                  onMouseEnter={(event) => {
                    setActive(item.hour);
                    follow(event);
                  }}
                  onMouseMove={follow}
                  onFocus={() => {
                    setActive(item.hour);
                    setPointer(null);
                  }}
                  onBlur={() => setActive(null)}
                  className="chart-hit"
                />
              ))}
            </svg>
          )}
          {empty && width > 0 && (
            <p className="chart-empty">Chưa có hoạt động nào trong {days} ngày qua</p>
          )}
          {current && active !== null && (
            <div
              className="chart-tooltip"
              role="status"
              style={tooltipStyle(
                pointer,
                {
                  x: center(active),
                  y: Math.min(yUsers(current.activeUsers), yPredictions(current.predictions)),
                },
                width,
                140,
              )}
            >
              <strong>Khung giờ {hourRange(active)}</strong>
              <span className="chart-tooltip__row">
                <span className="legend-dot" style={{ background: CHART_COLORS.success }} />
                Người dùng hoạt động: <b>{formatNumber(current.activeUsers)}</b> người/ngày
              </span>
              <span className="chart-tooltip__row">
                <span className="legend-line" style={{ background: CHART_COLORS.line }} />
                Lượt chẩn đoán: <b>{formatNumber(current.predictions)}</b> lượt/ngày
              </span>
              <span className="chart-tooltip__total">Trung bình {days} ngày qua</span>
            </div>
          )}
        </div>
      </div>
    </Card>
  );
}
