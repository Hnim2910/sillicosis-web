"use client";
import { useState } from "react";
import { Search, X } from "lucide-react";
import { ROLE_LABELS } from "@/constants/app";
import { Dropdown } from "@/components/common/Dropdown";
import { DatePicker } from "@/components/common/DatePicker";

export const ACCOUNT_STATUS_LABELS = {
  active: "Hoạt động",
  locked: "Đã khóa",
  temporary: "Khóa tạm",
} as const;
export type AccountStatus = keyof typeof ACCOUNT_STATUS_LABELS;

/** Filter bar above the accounts table, laid out like the history page: role, status, creation date range, search. */
export function UserFilters({
  query,
  role,
  status,
  from,
  to,
  onQuery,
  onRole,
  onStatus,
  onFrom,
  onTo,
  onClear,
  dateError,
}: {
  query: string;
  role: string;
  status: string;
  from: string;
  to: string;
  onQuery: (value: string) => void;
  onRole: (value: string) => void;
  onStatus: (value: string) => void;
  onFrom: (value: string) => void;
  onTo: (value: string) => void;
  onClear: () => void;
  dateError: boolean;
}) {
  const [text, setText] = useState(query);
  const active = !!role || !!status || !!from || !!to || !!query;
  return (
    <div className="filter-bar filter-bar--accounts" role="search">
      <div className="filter-bar__item filter-bar__label">
        <Dropdown
          ariaLabel="Lọc theo vai trò"
          value={role}
          placeholder="-- Chọn vai trò --"
          options={Object.entries(ROLE_LABELS).map(([value, label]) => ({ value, label }))}
          onChange={onRole}
        />
      </div>
      <div className="filter-bar__item filter-bar__label">
        <Dropdown
          ariaLabel="Lọc theo trạng thái"
          value={status}
          placeholder="-- Trạng thái --"
          options={Object.entries(ACCOUNT_STATUS_LABELS).map(([value, label]) => ({ value, label }))}
          onChange={onStatus}
        />
      </div>
      <div className="filter-bar__range" aria-label="Khoảng ngày tạo">
        <span className="filter-bar__caption">Ngày tạo</span>
        <div className="filter-bar__item filter-bar__date">
          <DatePicker ariaLabel="Ngày tạo từ" value={from} invalid={dateError} onChange={onFrom} />
        </div>
        <span className="filter-bar__dash" aria-hidden="true">
          –
        </span>
        <div className="filter-bar__item filter-bar__date">
          <DatePicker ariaLabel="Ngày tạo đến" value={to} invalid={dateError} onChange={onTo} />
        </div>
      </div>
      <form
        className="filter-bar__search"
        onSubmit={(event) => {
          event.preventDefault();
          onQuery(text);
        }}
      >
        <input
          aria-label="Tìm theo họ tên, email hoặc số điện thoại"
          placeholder="Họ tên, email hoặc số điện thoại"
          value={text}
          onChange={(event) => {
            setText(event.target.value);
            if (!event.target.value) onQuery("");
          }}
        />
        <button type="submit" aria-label="Tìm kiếm">
          <Search size={17} />
        </button>
      </form>
      {active && (
        <button
          type="button"
          className="filter-bar__clear"
          onClick={() => {
            setText("");
            onClear();
          }}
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
