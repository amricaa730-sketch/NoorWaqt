import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';

export function BrandLogo({ dark = false }: { dark?: boolean }) {
  const { t } = useTranslation();
  return (
    <Link to="/" className="flex items-center gap-sm min-h-[44px] shrink-0">
      <span
        className={`w-[40px] h-[40px] rounded-md flex items-center justify-center shrink-0 ${
          dark ? 'bg-primary text-on-primary border border-gold-accent/40' : 'bg-primary text-on-primary'
        }`}
      >
        <svg
          width="20"
          height="20"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.6"
          aria-hidden="true"
        >
          <path d="M12 2L14.8 9.2L22 12L14.8 14.8L12 22L9.2 14.8L2 12L9.2 9.2Z" />
          <circle cx="12" cy="12" r="2.5" />
        </svg>
      </span>
      <span
        className={`font-headline text-title-lg ${
          dark ? 'text-on-sanctuary-dark' : 'text-on-surface'
        }`}
      >
        {t('brand')}
      </span>
    </Link>
  );
}
