import { useTranslation } from 'react-i18next';
import { isScholarReviewed } from '../lib/contentWorkflow';
import type { ReviewColumns } from '../types/database';

export function ScholarBadge({
  record,
}: {
  record: Pick<ReviewColumns, 'status' | 'reviewed_by' | 'reviewed_at'>;
}) {
  const { t } = useTranslation();
  if (!isScholarReviewed(record)) return null;

  return (
    <span className="inline-flex items-center gap-xs px-sm py-xs rounded-full bg-primary-container text-primary font-label text-label-sm">
      <span className="material-symbols-outlined text-[14px] icon-filled" aria-hidden="true">
        verified
      </span>
      <span>{t('scholarBadge')}</span>
    </span>
  );
}
