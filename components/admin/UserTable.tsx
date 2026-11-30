import { LockKeyhole, LockKeyholeOpen, Trash2 } from "lucide-react";
import type { User } from "@/types/user";
import { ROLE_LABELS } from "@/constants/app";
import { formatDate } from "@/utils/format";
import { Badge } from "@/components/common/Badge";
import { ACCOUNT_STATUS_LABELS } from "./UserFilters";
import type { AccountStatus } from "./UserFilters";

export type AccountAction = "lock" | "unlock" | "delete";

export const ACCOUNT_COLUMNS = [
  "STT",
  "Tài khoản",
  "Số điện thoại",
  "Vai trò",
  "Trạng thái",
  "Ngày tạo",
  "Đăng nhập gần nhất",
  "Hành động",
];

const STATUS_TONES = { active: "success", locked: "danger", temporary: "warning" } as const;

/** Disabled by an admin, temporarily locked after wrong passwords, or active. */
export function accountStatus(user: User, now = Date.now()): AccountStatus {
  if (!user.active) return "locked";
  if (user.lockedUntil && new Date(user.lockedUntil).getTime() > now) return "temporary";
  return "active";
}

/**
 * Accounts table, styled like the history table: STT, account (name over e-mail), phone, role, status, dates,
 * actions; fixed column widths so it never scrolls sideways. Admin rows cannot be locked or deleted: their buttons
 * are faded and disabled. `focusId` highlights the row opened from the dashboard; `offset`: rows before this page.
 */
export function UserTable({
  users,
  offset,
  currentUserId,
  focusId,
  onAction,
}: {
  users: User[];
  offset: number;
  currentUserId: string;
  focusId: string;
  onAction: (user: User, action: AccountAction) => void;
}) {
  return (
    <table className="data-table is-fixed">
      <caption className="sr-only">Danh sách tài khoản</caption>
      <colgroup>
        <col className="col-stt" />
        <col />
        <col style={{ width: "13%" }} />
        <col style={{ width: "12%" }} />
        <col style={{ width: "12%" }} />
        <col style={{ width: "11%" }} />
        <col style={{ width: "13%" }} />
        <col style={{ width: "112px" }} />
      </colgroup>
      <thead>
        <tr>
          <th className="center">STT</th>
          {ACCOUNT_COLUMNS.slice(1, -1).map((name) => (
            <th key={name}>{name}</th>
          ))}
          <th className="center action">Hành động</th>
        </tr>
      </thead>
      <tbody>
        {users.map((user, index) => {
          const status = accountStatus(user);
          const protectedRow = user.role === "admin";
          const blocked = protectedRow
            ? "Không thể khóa hoặc xóa tài khoản quản trị viên"
            : undefined;
          return (
            <tr
              key={user.id}
              id={`account-${user.id}`}
              className={user.id === focusId ? "is-focused" : undefined}
            >
              <td className="center">{offset + index + 1}</td>
              <td>
                <div className="cell-account">
                  <strong title={user.name}>
                    {user.name}
                    {user.id === currentUserId && " (Bạn)"}
                  </strong>
                  <small title={user.email}>{user.email}</small>
                </div>
              </td>
              <td>{user.phone || "-"}</td>
              <td>{ROLE_LABELS[user.role]}</td>
              <td>
                <Badge tone={STATUS_TONES[status]}>{ACCOUNT_STATUS_LABELS[status]}</Badge>
              </td>
              <td>{user.createdAt ? formatDate(user.createdAt) : "-"}</td>
              <td>
                {user.lastLoginAt ? (
                  <>
                    {formatDate(user.lastLoginAt)}
                    <small className="cell-time">
                      {new Date(user.lastLoginAt).toLocaleTimeString("vi-VN", {
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </small>
                  </>
                ) : (
                  "-"
                )}
              </td>
              <td className="center action">
                <div className="row-actions">
                  <button
                    type="button"
                    className="icon-action"
                    disabled={protectedRow}
                    title={blocked ?? (user.active ? "Khóa" : "Mở khóa")}
                    aria-label={`${user.active ? "Khóa" : "Mở khóa"} tài khoản ${user.name}`}
                    onClick={() => onAction(user, user.active ? "lock" : "unlock")}
                  >
                    {user.active ? <LockKeyhole size={17} /> : <LockKeyholeOpen size={17} />}
                  </button>
                  <button
                    type="button"
                    className="icon-action is-danger"
                    disabled={protectedRow}
                    title={blocked ?? "Xóa"}
                    aria-label={`Xóa tài khoản ${user.name}`}
                    onClick={() => onAction(user, "delete")}
                  >
                    <Trash2 size={17} />
                  </button>
                </div>
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}
