import { useTranslation } from 'react-i18next';

export function LoadingState({ rows = 3 }: { rows?: number }) {
  return (
    <div className="flex flex-col gap-md" aria-busy="true" aria-live="polite">
      {Array.from({ length: rows }).map((_, i) => (
        <div
          key={i}
          className="bg-surface rounded-lg border border-outline p-lg shadow-sm animate-pulse flex flex-col gap-sm"
        >
          <div className="h-4 w-1/3 rounded bg-surface-container" />
          <div className="h-3 w-4/5 rounded bg-surface-container" />
          <div className="h-3 w-2/3 rounded bg-surface-container" />
        </div>
      ))}
    </div>
  );
}

export function EmptyState({
  icon = 'menu_book',
  title,
  body,
  action,
}: {
  icon?: string;
  title: string;
  body: string;
  action?: React.ReactNode;
}) {
  return (
    <section className="bg-surface rounded-lg border border-outline p-xl shadow-sm flex flex-col items-center text-center gap-sm">
      <span className="w-[48px] h-[48px] rounded-full bg-surface-container text-muted flex items-center justify-center">
        <span className="material-symbols-outlined text-[24px]" aria-hidden="true">
          {icon}
        </span>
      </span>
      <h2 className="font-title text-title-md text-on-surface">{title}</h2>
      <p className="font-body text-body-md text-muted max-w-md">{body}</p>
      {action ? <div className="pt-sm">{action}</div> : null}
    </section>
  );
}

export function ErrorState({
  title,
  body,
  onRetry,
}: {
  title: string;
  body: string;
  onRetry?: () => void;
}) {
  const { t } = useTranslation();
  return (
    <section
      role="alert"
      className="bg-error-container text-on-error-container rounded-lg border border-error p-lg flex flex-col sm:flex-row sm:items-center justify-between gap-md"
    >
      <div className="flex items-start gap-sm">
        <span className="material-symbols-outlined text-[22px] shrink-0" aria-hidden="true">
          error
        </span>
        <div>
          <h2 className="font-title text-title-md">{title}</h2>
          <p className="font-body text-body-md mt-xs">{body}</p>
        </div>
      </div>
      {onRetry ? (
        <button
          type="button"
          onClick={onRetry}
          className="px-md py-sm min-h-[44px] rounded-md bg-error text-on-error font-label text-label-lg shrink-0 hover:opacity-90 transition-opacity"
        >
          {t('retry')}
        </button>
      ) : null}
    </section>
  );
}
