import { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';

export function ConfirmDialog({
  open,
  title,
  body,
  confirmLabel,
  onConfirm,
  onCancel,
  destructive = true,
}: {
  open: boolean;
  title: string;
  body: string;
  confirmLabel?: string;
  onConfirm: () => void;
  onCancel: () => void;
  destructive?: boolean;
}) {
  const { t } = useTranslation();
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  return (
    <dialog
      ref={ref}
      onCancel={(e) => {
        e.preventDefault();
        onCancel();
      }}
      className="rounded-xl bg-surface text-on-surface border border-outline shadow-xl p-0 w-[92%] max-w-md m-auto"
    >
      <div className="p-lg flex flex-col gap-sm">
        <h2 className="font-title text-title-lg text-on-surface">{title}</h2>
        <p className="font-body text-body-md text-muted">{body}</p>
        <div className="flex items-center justify-end gap-sm pt-md border-t border-outline mt-sm">
          <button
            type="button"
            onClick={onCancel}
            className="px-md py-sm min-h-[44px] rounded-md border border-outline bg-surface text-on-surface font-label text-label-lg hover:bg-surface-container transition-colors"
          >
            {t('cancel')}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className={`px-md py-sm min-h-[44px] rounded-md font-label text-label-lg transition-colors ${
              destructive
                ? 'bg-error text-on-error hover:opacity-90'
                : 'bg-primary text-on-primary hover:bg-primary-hover'
            }`}
          >
            {confirmLabel ?? t('confirm')}
          </button>
        </div>
      </div>
    </dialog>
  );
}
