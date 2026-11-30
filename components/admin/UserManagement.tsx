"use client";
import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Plus } from "lucide-react";
import type { User } from "@/types/user";
import { userService } from "@/services/userService";
import { useAsync } from "@/hooks/useAsync";
import { useAuth } from "@/contexts/AuthContext";
import { errorMessage, searchText } from "@/utils/format";
import { PageHeader } from "@/components/common/PageHeader";
import { Card } from "@/components/common/Card";
import { Button } from "@/components/common/Button";
import { Modal } from "@/components/common/Modal";
import { ConfirmDialog } from "@/components/common/ConfirmDialog";
import { Loading } from "@/components/common/Loading";
import { EmptyState, ErrorState } from "@/components/common/Feedback";
import { Pagination } from "@/components/common/Pagination";
import { useToast } from "@/components/common/Toast";
import { NoMatchSkeleton } from "@/components/prediction/PredictionHistory/HistoryTable";
import { AccountForm } from "./AccountForm";
import { UserFilters } from "./UserFilters";
import { ACCOUNT_COLUMNS, UserTable, accountStatus } from "./UserTable";
import type { AccountAction } from "./UserTable";

const PAGE_SIZE = 10;

/** Dialog wording per action: title, "Bạn có chắc chắn muốn <action> <name>?", button, toast. */
const ACTIONS: Record<
  AccountAction,
  { title: string; action: string; button: string; done: string; destructive: boolean }
> = {
  lock: {
    title: "Khóa tài khoản",
    action: "khóa tài khoản",
    button: "Khóa",
    done: "Đã khóa tài khoản",
    destructive: true,
  },
  unlock: {
    title: "Mở khóa tài khoản",
    action: "mở khóa tài khoản",
    button: "Mở khóa",
    done: "Đã mở khóa tài khoản",
    destructive: false,
  },
  delete: {
    title: "Xóa tài khoản",
    action: "xóa tài khoản",
    button: "Xóa",
    done: "Đã xóa tài khoản",
    destructive: true,
  },
};

/**
 * Accounts, laid out like the patient's history page: filters, a table whose body alone scrolls, pagination.
 * `?focus=<id>` (from the dashboard) opens the page holding that account and highlights its row.
 */
export function UserManagement() {
  const { data, loading, error, reload } = useAsync(userService.list);
  const { user: currentUser } = useAuth();
  const toast = useToast();
  const focusId = useSearchParams().get("focus") ?? "";
  const [query, setQuery] = useState("");
  const [role, setRole] = useState("");
  const [status, setStatus] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  // null until the user picks a page: then the page holding ?focus= (or the first one).
  const [chosenPage, setPage] = useState<number | null>(null);
  const [creating, setCreating] = useState(false);
  const [confirm, setConfirm] = useState<{ user: User; action: AccountAction } | null>(null);
  const [busy, setBusy] = useState(false);
  const dateError = !!from && !!to && from > to;
  const users = (data || []).filter((user) => {
    const created = user.createdAt.slice(0, 10);
    return (
      searchText(`${user.name} ${user.email} ${user.phone}`).includes(searchText(query)) &&
      (!role || user.role === role) &&
      (!status || accountStatus(user) === status) &&
      (!from || (!!created && created >= from)) &&
      (!to || (!!created && created <= to))
    );
  });
  // Opened from the dashboard: start on the page holding the account (filters are empty at that point).
  const focusIndex = focusId && data ? data.findIndex((user) => user.id === focusId) : -1;
  const page = chosenPage ?? (focusIndex >= 0 ? Math.floor(focusIndex / PAGE_SIZE) + 1 : 1);
  const pages = Math.max(1, Math.ceil(users.length / PAGE_SIZE));
  const currentPage = Math.min(page, pages);
  const shown = dateError ? [] : users.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);
  const resetPage =
    <T,>(set: (value: T) => void) =>
    (value: T) => {
      set(value);
      setPage(1);
    };

  // ...and bring its row into view once it is rendered.
  useEffect(() => {
    if (focusIndex < 0) return;
    const frame = requestAnimationFrame(() =>
      document.getElementById(`account-${focusId}`)?.scrollIntoView({ block: "center" }),
    );
    return () => cancelAnimationFrame(frame);
  }, [focusIndex, focusId]);

  async function runAction() {
    if (!confirm) return;
    const { user, action } = confirm;
    setBusy(true);
    try {
      await userService.changeStatus(user.id, action);
      toast({ tone: "success", message: `${ACTIONS[action].done} ${user.name}.` });
      void reload();
    } catch (reason) {
      toast({
        tone: "error",
        message: `Chưa thể ${ACTIONS[action].action} ${user.name}. ${errorMessage(reason)}`,
      });
    } finally {
      setBusy(false);
      setConfirm(null);
    }
  }

  return (
    <div className="table-page">
      <PageHeader
        title="Quản lý tài khoản"
        action={
          <Button onClick={() => setCreating(true)}>
            <Plus size={17} />
            Thêm bệnh nhân
          </Button>
        }
      />
      <UserFilters
        query={query}
        role={role}
        status={status}
        from={from}
        to={to}
        onQuery={resetPage(setQuery)}
        onRole={resetPage(setRole)}
        onStatus={resetPage(setStatus)}
        onFrom={resetPage(setFrom)}
        onTo={resetPage(setTo)}
        onClear={() => {
          setQuery("");
          setRole("");
          setStatus("");
          setFrom("");
          setTo("");
          setPage(1);
        }}
        dateError={dateError}
      />
      <Card className="table-card">
        {loading ? (
          <Loading />
        ) : error ? (
          <ErrorState message={error} retry={reload} />
        ) : !shown.length ? (
          data?.length ? (
            <div className="table-card__body">
              <NoMatchSkeleton columns={ACCOUNT_COLUMNS} />
            </div>
          ) : (
            <EmptyState title="Chưa có tài khoản nào" />
          )
        ) : (
          <div className="table-card__body">
            <UserTable
              users={shown}
              offset={(currentPage - 1) * PAGE_SIZE}
              currentUserId={currentUser?.id || ""}
              focusId={focusId}
              onAction={(user, action) => setConfirm({ user, action })}
            />
          </div>
        )}
        <Pagination
          page={currentPage}
          pages={pages}
          total={dateError ? 0 : users.length}
          onPage={setPage}
        />
      </Card>
      <Modal
        open={creating}
        title="Thêm tài khoản bệnh nhân"
        className="modal-brand"
        onClose={() => setCreating(false)}
      >
        <AccountForm
          onCancel={() => setCreating(false)}
          onSaved={(name) => {
            setCreating(false);
            toast({ tone: "success", message: `Đã tạo tài khoản bệnh nhân ${name}.` });
            void reload();
          }}
        />
      </Modal>
      <ConfirmDialog
        open={!!confirm}
        title={confirm ? ACTIONS[confirm.action].title : ""}
        action={confirm ? ACTIONS[confirm.action].action : ""}
        target={confirm?.user.name ?? ""}
        confirmLabel={confirm ? ACTIONS[confirm.action].button : ""}
        destructive={confirm ? ACTIONS[confirm.action].destructive : true}
        irreversible={confirm?.action === "delete"}
        busy={busy}
        onConfirm={runAction}
        onClose={() => setConfirm(null)}
      />
    </div>
  );
}
