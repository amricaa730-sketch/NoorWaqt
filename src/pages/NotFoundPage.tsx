import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { PublicLayout } from '../layouts/PublicLayout';

export function NotFoundPage() {
  const { t } = useTranslation();
  return (
    <PublicLayout>
      <section className="bg-surface rounded-lg border border-outline p-xl shadow-sm flex flex-col items-center text-center gap-md my-xl">
        <span className="w-[56px] h-[56px] rounded-full bg-primary-container text-primary flex items-center justify-center">
          <span className="material-symbols-outlined text-[28px]" aria-hidden="true">
            explore_off
          </span>
        </span>
        <h1 className="font-headline text-headline-lg text-on-surface">{t('notFoundTitle')}</h1>
        <p className="font-body text-body-lg text-muted max-w-md">{t('notFoundBody')}</p>
        <Link
          to="/"
          className="inline-flex items-center px-lg py-sm min-h-[44px] rounded-md bg-primary text-on-primary font-label text-label-lg hover:bg-primary-hover transition-colors"
        >
          {t('goHome')}
        </Link>
      </section>
    </PublicLayout>
  );
}
