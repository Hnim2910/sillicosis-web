"use client";
import { Button } from "@/components/common/Button";
import { Modal } from "@/components/common/Modal";

/**
 * The system's confirmation dialog. Title: the function ("Xóa tài khoản"); text: "Bạn có chắc chắn muốn <action>
 * <target in bold>?"; deletions add "Lưu ý: Xóa xong không thể khôi phục lại được". Buttons: "Hủy bỏ" and the action
 * ("Xóa", "Khóa"…), red for destructive actions.
 */
export function ConfirmDialog({
  open,
  title,
  action,
  target,
  confirmLabel,
  destructive = true,
  irreversible = false,
  busy = false,
  onConfirm,
  onClose,
}: {
  open: boolean;
  /** The function, e.g. "Xóa tài khoản". */
  title: string;
  /** What will be done, lower case, e.g. "xóa tài khoản". */
  action: string;
  /** The object, shown in bold, e.g. the account's name. */
  target: string;
  /** The confirm button, e.g. "Xóa". */
  confirmLabel: string;
  /** Red confirm button (delete, lock); false for harmless actions (unlock). */
  destructive?: boolean;
  /** Shows the "cannot be undone" note (deletions). */
  irreversible?: boolean;
  busy?: boolean;
  onConfirm: () => void;
  onClose: () => void;
}) {
  return (
    <Modal open={open} title={title} className="modal-confirm" onClose={() => !busy && onClose()}>
      <div className="confirm-dialog">
        <p>
          Bạn có chắc chắn muốn {action} <strong>{target}</strong>?
        </p>
        {irreversible && (
          <p>
            <strong>Lưu ý:</strong> Xóa xong không thể khôi phục lại được
          </p>
        )}
        <div className="confirm-dialog__actions">
          <Button variant="secondary" disabled={busy} onClick={onClose}>
            Hủy bỏ
          </Button>
          <Button
            className={destructive ? "btn-solid-danger" : undefined}
            busy={busy}
            onClick={onConfirm}
          >
            {confirmLabel}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
