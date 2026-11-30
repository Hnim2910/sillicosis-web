import Link from "next/link";
import { ArrowRight, ChevronRight, Menu } from "lucide-react";
import type { User } from "@/types/user";
import { formatDate } from "@/utils/format";
import { Card, CardHeader } from "@/components/common/Card";
import { EmptyState } from "@/components/common/Feedback";

/** The four newest accounts, laid out like "Các lượt chẩn đoán gần đây"; the arrow opens the row in account management. */
export function RecentAccounts({ users }: { users: User[] }) {
  return (
    <Card className="h-full">
      <CardHeader
        title="Tài khoản đăng ký gần đây"
        action={
          <Link href="/admin/users" className="text-link">
            Xem tất cả
            <ArrowRight size={14} />
          </Link>
        }
      />
      {users.length ? (
        <div className="recent-table">
          <table className="compact-table bordered-table recent-accounts">
            <colgroup>
              <col style={{ width: "22%" }} />
              <col />
              <col style={{ width: "108px" }} />
              <col style={{ width: "112px" }} />
              <col style={{ width: "52px" }} />
            </colgroup>
            <thead>
              <tr>
                <th>Họ tên</th>
                <th>Email</th>
                <th>Ngày tạo</th>
                <th>Đăng nhập gần nhất</th>
                <th className="action-col">
                  <Menu size={16} aria-label="Thao tác" />
                </th>
              </tr>
            </thead>
            <tbody>
              {users.slice(0, 4).map((user) => (
                <tr key={user.id}>
                  <td className="truncate-cell" title={user.name}>
                    {user.name}
                  </td>
                  <td className="truncate-cell" title={user.email}>
                    {user.email}
                  </td>
                  <td className="nowrap-cell">{user.createdAt ? formatDate(user.createdAt) : "-"}</td>
                  <td className="nowrap-cell">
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
                  <td className="action-col">
                    <Link
                      href={`/admin/users?focus=${encodeURIComponent(user.id)}`}
                      className="icon-link"
                      aria-label={`Xem tài khoản ${user.name} trong Quản lý tài khoản`}
                      title="Xem trong Quản lý tài khoản"
                    >
                      <ChevronRight size={18} />
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <EmptyState title="Chưa có tài khoản nào" />
      )}
    </Card>
  );
}
