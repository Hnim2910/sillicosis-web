"use client";
import { useEffect, useRef, useState } from "react";
import type { Prediction } from "@/types/prediction";
import { formatDate } from "@/utils/format";
import { formatChance } from "@/utils/predictionDisplay";
import { Card, CardHeader } from "@/components/common/Card";
import { EmptyState } from "@/components/common/Feedback";

const LINE = "#087f77";
const GRID = "#e6ecef";
const SURFACE = "#ffffff";
const HEIGHT = 230;
const PAD = { top: 14, right: 18, bottom: 30, left: 44 };

interface Point {
  id: string;
  date: string;
  time: number;
  value: number;
  withImage: boolean;
  /** Exam date then creation time, for sorting. */
  order: string;
}

function toTime(date: string) {
  const [y, m, d] = date.slice(0, 10).split("-").map(Number);
  return new Date(y, (m || 1) - 1, d || 1).getTime();
}

/** Smallest of 25% / 50% / 100% that holds every value, so low numbers are not flattened at the bottom. */
function axisMax(values: number[]) {
  const top = Math.max(...values);
  return top <= 0.25 ? 0.25 : top <= 0.5 ? 0.5 : 1;
}

/** Estimated chance (%) of every successful screening over exam dates; filled dot = with X-ray, hollow = without. */
export function ChanceTrend({ predictions }: { predictions: Prediction[] }) {
  const box = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  const [active, setActive] = useState<number | null>(null);

  useEffect(() => {
    const element = box.current;
    if (!element) return;
    const observer = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width));
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const points: Point[] = predictions
    .filter((item) => item.status === "SUCCESS" && item.xacSuat !== null)
    .map((item) => ({
      id: item.id,
      date: item.examDate,
      time: toTime(item.examDate),
      value: item.xacSuat ?? 0,
      withImage: !!item.coAnh,
      order: `${item.examDate}|${item.createdAt}`,
    }))
    .sort((a, b) => (a.order < b.order ? -1 : a.order > b.order ? 1 : 0));

  const plotW = Math.max(0, width - PAD.left - PAD.right);
  const plotH = HEIGHT - PAD.top - PAD.bottom;
  const max = points.length ? axisMax(points.map((point) => point.value)) : 1;
  const first = points[0]?.time ?? 0;
  const last = points[points.length - 1]?.time ?? 0;
  const span = last - first;
  // Same-day screenings are spread evenly; otherwise x follows the calendar.
  const x = (point: Point, index: number) =>
    PAD.left +
    (points.length === 1
      ? plotW / 2
      : span > 0
        ? ((point.time - first) / span) * plotW
        : (index / (points.length - 1)) * plotW);
  const y = (value: number) => PAD.top + plotH - (Math.min(value, max) / max) * plotH;
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((share) => share * max);
  const coords = points.map((point, index) => ({ point, cx: x(point, index), cy: y(point.value) }));
  const path = coords.map(({ cx, cy }, index) => `${index ? "L" : "M"}${cx},${cy}`).join(" ");

  const nearest = (clientX: number, svg: SVGSVGElement) => {
    const left = svg.getBoundingClientRect().left;
    let best = 0;
    coords.forEach(({ cx }, index) => {
      if (Math.abs(cx - (clientX - left)) < Math.abs(coords[best].cx - (clientX - left)))
        best = index;
    });
    return best;
  };

  const shown = active !== null ? coords[active] : null;

  return (
    <Card className="h-full">
      <CardHeader
        title="Khả năng qua các lần khám"
        description="Khả năng mắc bụi phổi silic (%) theo ngày khám"
      />
      {!points.length ? (
        <EmptyState description="Biểu đồ xuất hiện sau lần chẩn đoán đầu tiên có kết quả." />
      ) : (
        <div className="trend">
          <ul className="trend-legend">
            <li>
              <svg width="14" height="14" aria-hidden="true">
                <circle cx="7" cy="7" r="5" fill={LINE} />
              </svg>
              Có phim X-quang
            </li>
            <li>
              <svg width="14" height="14" aria-hidden="true">
                <circle cx="7" cy="7" r="4.5" fill={SURFACE} stroke={LINE} strokeWidth="2" />
              </svg>
              Không phim
            </li>
          </ul>
          <div className="trend-chart" ref={box}>
            {width > 0 && (
              <svg
                width={width}
                height={HEIGHT}
                role="img"
                aria-label={`Khả năng mắc bụi phổi silic qua ${points.length} lượt khám. Chi tiết ở bảng bên dưới.`}
                tabIndex={0}
                onMouseMove={(event) => setActive(nearest(event.clientX, event.currentTarget))}
                onMouseLeave={() => setActive(null)}
                onFocus={() => setActive((current) => current ?? points.length - 1)}
                onBlur={() => setActive(null)}
                onKeyDown={(event) => {
                  if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
                  event.preventDefault();
                  const step = event.key === "ArrowLeft" ? -1 : 1;
                  setActive((current) =>
                    Math.min(points.length - 1, Math.max(0, (current ?? points.length - 1) + step)),
                  );
                }}
              >
                {ticks.map((tick) => (
                  <g key={tick}>
                    <line
                      x1={PAD.left}
                      x2={PAD.left + plotW}
                      y1={y(tick)}
                      y2={y(tick)}
                      stroke={GRID}
                      strokeWidth="1"
                    />
                    <text
                      x={PAD.left - 8}
                      y={y(tick)}
                      dy="0.32em"
                      textAnchor="end"
                      className="trend-axis"
                    >
                      {Math.round(tick * 100)}%
                    </text>
                  </g>
                ))}
                <text
                  x={coords[0].cx}
                  y={HEIGHT - 8}
                  textAnchor={points.length === 1 ? "middle" : "start"}
                  className="trend-axis"
                >
                  {formatDate(points[0].date)}
                </text>
                {points.length > 1 && (
                  <text
                    x={coords[coords.length - 1].cx}
                    y={HEIGHT - 8}
                    textAnchor="end"
                    className="trend-axis"
                  >
                    {formatDate(points[points.length - 1].date)}
                  </text>
                )}
                {shown && (
                  <line
                    x1={shown.cx}
                    x2={shown.cx}
                    y1={PAD.top}
                    y2={PAD.top + plotH}
                    stroke="#9fb1bb"
                    strokeWidth="1"
                  />
                )}
                {points.length > 1 && (
                  <path
                    d={path}
                    fill="none"
                    stroke={LINE}
                    strokeWidth="2"
                    strokeLinejoin="round"
                    strokeLinecap="round"
                  />
                )}
                {coords.map(({ point, cx, cy }, index) => {
                  const big = index === active;
                  return point.withImage ? (
                    <circle
                      key={point.id}
                      cx={cx}
                      cy={cy}
                      r={big ? 6.5 : 5}
                      fill={LINE}
                      stroke={SURFACE}
                      strokeWidth="2"
                    />
                  ) : (
                    <circle
                      key={point.id}
                      cx={cx}
                      cy={cy}
                      r={big ? 6 : 4.5}
                      fill={SURFACE}
                      stroke={LINE}
                      strokeWidth="2"
                    />
                  );
                })}
                <text
                  x={coords[coords.length - 1].cx}
                  y={coords[coords.length - 1].cy - 12}
                  textAnchor={points.length === 1 ? "middle" : "end"}
                  className="trend-value"
                >
                  {formatChance(points[points.length - 1].value)}
                </text>
              </svg>
            )}
            {shown && (
              <div
                className="trend-tooltip"
                role="status"
                style={{
                  left: Math.min(Math.max(shown.cx, 80), width - 80),
                  top: Math.max(shown.cy - 12, 0),
                }}
              >
                <strong>{formatChance(shown.point.value)}</strong>
                <span>Ngày khám {formatDate(shown.point.date)}</span>
                <span>{shown.point.withImage ? "Có phim X-quang" : "Không phim"}</span>
              </div>
            )}
          </div>
          {points.length === 1 && (
            <p className="trend-note">Cần ít nhất 2 lần khám có kết quả để thấy xu hướng.</p>
          )}
          <table className="sr-only">
            <caption>Khả năng mắc bụi phổi silic theo ngày khám</caption>
            <thead>
              <tr>
                <th>Ngày khám</th>
                <th>Khả năng</th>
                <th>X-quang</th>
              </tr>
            </thead>
            <tbody>
              {points.map((point) => (
                <tr key={point.id}>
                  <td>{formatDate(point.date)}</td>
                  <td>{formatChance(point.value)}</td>
                  <td>{point.withImage ? "Có phim" : "Không phim"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Card>
  );
}
