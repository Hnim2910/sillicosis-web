import Link from "next/link";
import { Eye, SearchX, Trash2 } from "lucide-react";
import type { Prediction } from "@/types/prediction";
import { predictionOutcome } from "@/services/predictionService";
import { CHANCE_LABEL } from "@/constants/app";
import { Badge } from "@/components/common/Badge";
import { formatDate } from "@/utils/format";
import { FILM_LABELS, filmKey, shortResult } from "@/utils/predictionDisplay";

/**
 * Screenings table: Ngày khám, Khả năng mắc bệnh ("Lỗi" for a failed screening), Phim X-quang, Thời gian tạo,
 * Hành động (plus the patient first in admin lists). The header stays visible while the body scrolls inside its container.
 */
export function HistoryTable({
  records,
  showPatient,
  onDelete,
}: {
  records: Prediction[];
  showPatient: boolean;
  onDelete?: (record: Prediction) => void;
}) {
  return (
    <table className="data-table">
      <caption className="sr-only">Lịch sử chẩn đoán</caption>
      <thead>
        <tr>
          {showPatient && <th>Bệnh nhân</th>}
          <th>Ngày khám</th>
          <th className="num">{CHANCE_LABEL}</th>
          <th className="center">Phim X-quang</th>
          <th>Thời gian tạo</th>
          <th className="center action">Hành động</th>
        </tr>
      </thead>
      <tbody>
        {records.map((prediction) => {
          const failed = predictionOutcome(prediction) === "FAILED";
          const day = formatDate(prediction.examDate);
          return (
            <tr key={prediction.id}>
              {showPatient && (
                <td>
                  <div className="cell-person">
                    <div>
                      <strong>{prediction.user?.fullName}</strong>
                      <small>{prediction.user?.code}</small>
                    </div>
                  </div>
                </td>
              )}
              <td>{day}</td>
              <td className="num">
                {failed ? (
                  <Badge tone="danger">{shortResult(prediction)}</Badge>
                ) : (
                  <strong>{shortResult(prediction)}</strong>
                )}
              </td>
              <td className="center">{FILM_LABELS[filmKey(prediction)]}</td>
              <td>{formatDate(prediction.createdAt, true)}</td>
              <td className="center action">
                <div className="row-actions">
                  <Link
                    href={`/history/${prediction.id}`}
                    className="icon-action"
                    aria-label={`Xem lượt chẩn đoán ngày ${day}`}
                    title="Xem chi tiết"
                  >
                    <Eye size={17} />
                  </Link>
                  {onDelete && (
                    <button
                      type="button"
                      className="icon-action is-danger"
                      aria-label={`Xoá lượt chẩn đoán ngày ${day}`}
                      title="Xoá"
                      onClick={() => onDelete(prediction)}
                    >
                      <Trash2 size={17} />
                    </button>
                  )}
                </div>
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

const COLUMNS = ["Ngày khám", CHANCE_LABEL, "Phim X-quang", "Thời gian tạo", "Hành động"];

/** No record matches the filters: the table outline with placeholder rows and the message over them. */
export function NoMatchSkeleton({ showPatient }: { showPatient: boolean }) {
  const columns = [...(showPatient ? ["Bệnh nhân"] : []), ...COLUMNS];
  return (
    <div className="no-match">
      <table className="data-table" aria-hidden="true">
        <thead>
          <tr>
            {columns.map((name) => (
              <th key={name}>{name}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {Array.from({ length: 6 }, (_, row) => (
            <tr key={row}>
              {columns.map((name, column) => (
                <td key={name}>
                  <span
                    className="skeleton-bar"
                    style={{ width: `${45 + ((row * 3 + column * 7) % 5) * 10}%` }}
                  />
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      <div className="no-match__message" role="status">
        <SearchX size={28} />
        <strong>Không tìm thấy kết quả tìm kiếm</strong>
        <span>Thử thay đổi điều kiện lọc hoặc bấm “Xoá bộ lọc”.</span>
      </div>
    </div>
  );
}
