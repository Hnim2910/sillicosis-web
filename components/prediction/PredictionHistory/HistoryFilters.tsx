"use client";
import { X } from "lucide-react";
import { OUTCOME_LABELS } from "@/constants/app";
import { FILM_LABELS } from "@/utils/predictionDisplay";
import { Dropdown } from "@/components/common/Dropdown";
import { DatePicker } from "@/components/common/DatePicker";

/** Filter bar above the table: risk label, with / without X-ray and visit date range. */
export function HistoryFilters({
  label,
  film,
  from,
  to,
  onLabel,
  onFilm,
  onFrom,
  onTo,
  onClear,
  dateError,
}: {
  label: string;
  film: string;
  from: string;
  to: string;
  onLabel: (value: string) => void;
  onFilm: (value: string) => void;
  onFrom: (value: string) => void;
  onTo: (value: string) => void;
  onClear: () => void;
  dateError: boolean;
}) {
  const active = !!label || !!film || !!from || !!to;
  return (
    <div className="filter-bar" role="search">
      <div className="filter-bar__item filter-bar__label">
        <Dropdown
          ariaLabel="Lọc theo nhãn rủi ro"
          value={label}
          placeholder="-- Chọn nhãn rủi ro --"
          options={Object.entries(OUTCOME_LABELS).map(([value, text]) => ({ value, label: text }))}
          onChange={onLabel}
        />
      </div>
      <div className="filter-bar__item filter-bar__label">
        <Dropdown
          ariaLabel="Lọc theo phim X-quang"
          value={film}
          placeholder="-- Phim X-quang --"
          options={Object.entries(FILM_LABELS).map(([value, text]) => ({ value, label: text }))}
          onChange={onFilm}
        />
      </div>
      <div className="filter-bar__range" aria-label="Khoảng ngày khám">
        <span className="filter-bar__caption">Ngày khám</span>
        <div className="filter-bar__item filter-bar__date">
          <DatePicker ariaLabel="Ngày khám từ" value={from} invalid={dateError} onChange={onFrom} />
        </div>
        <span className="filter-bar__dash" aria-hidden="true">
          –
        </span>
        <div className="filter-bar__item filter-bar__date">
          <DatePicker ariaLabel="Ngày khám đến" value={to} invalid={dateError} onChange={onTo} />
        </div>
      </div>
      {active && (
        <button
          type="button"
          className="filter-bar__clear"
          onClick={onClear}
        >
          <X size={15} />
          Xoá bộ lọc
        </button>
      )}
      {dateError && (
        <p className="filter-bar__error" role="alert">
          Ngày bắt đầu phải trước hoặc bằng ngày kết thúc.
        </p>
      )}
    </div>
  );
}
