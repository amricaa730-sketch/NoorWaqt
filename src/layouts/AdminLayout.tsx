import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAppSettings } from '../hooks/useAppSettings';
import { signOutAdmin } from '../services/authService';

export function AdminLayout({ children, displayName }: { children: ReactNode; displayName?: string }) {
  const { t } = useTranslation();
  const { toggleLanguage } = useAppSettings();
  const navigate = useNavigate();

  const handleSignOut = async () => {
    await signOutAdmin();
    navigate('/admin/login');
  };

  const navClass = ({ isActive }: { isActive: boolean }) =>
    `flex items-center gap-sm px-md py-sm min-h-[44px] rounded-md font-label text-label-lg transition-colors ${
      isActive
        ? 'bg-primary text-on-primary'
        : 'text-on-sanctuary-dark/80 hover:bg-primary/30 hover:text-on-sanctuary-dark'
    }`;

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-background text-on-background">
      {/* Desktop Dark Emerald Sidebar */}
      <aside className="hidden lg:flex lg:flex-col w-[260px] shrink-0 bg-sanctuary-dark text-on-sanctuary-dark p-lg gap-lg islamic-geo-pattern">
        <div className="flex items-center gap-sm">
          <span className="w-[40px] h-[40px] rounded-md bg-primary border border-gold-accent/40 text-on-primary flex items-center justify-center shrink-0">
            <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
              shield
            </span>
          </span>
          <div>
            <p className="font-title text-title-md text-on-sanctuary-dark">{t('admin.portalTitle')}</p>
            <p className="font-label text-label-sm text-gold-accent">{displayName ?? t('admin.portalSubtitle')}</p>
          </div>
        </div>

        <nav aria-label="Admin Navigation" className="flex flex-col gap-xs flex-1">
          <NavLink to="/admin" end className={navClass}>
            <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
              dashboard
            </span>
            <span>{t('admin.dashboard')}</span>
          </NavLink>
          <NavLink to="/admin/content" className={navClass}>
            <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
              fact_check
            </span>
            <span>{t('admin.contentReview')}</span>
          </NavLink>
          <Link
            to="/"
            className="flex items-center gap-sm px-md py-sm min-h-[44px] rounded-md font-label text-label-lg text-on-sanctuary-dark/80 hover:bg-primary/30 hover:text-on-sanctuary-dark transition-colors"
          >
            <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
              public
            </span>
            <span>{t('admin.publicSite')}</span>
          </Link>
        </nav>

        <div className="flex flex-col gap-sm pt-md border-t border-gold-accent/20">
          <button
            type="button"
            onClick={toggleLanguage}
            className="px-md py-sm min-h-[44px] rounded-md border border-gold-accent/40 text-on-sanctuary-dark font-label text-label-sm hover:bg-primary/30 transition-colors"
          >
            {t('langToggle')}
          </button>
          <button
            type="button"
            onClick={() => void handleSignOut()}
            className="flex items-center justify-center gap-xs px-md py-sm min-h-[44px] rounded-md bg-sanctuary-dark border border-outline/30 text-on-sanctuary-dark font-label text-label-lg hover:bg-error/80 transition-colors"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              logout
            </span>
            <span>{t('admin.signOut')}</span>
          </button>
        </div>
      </aside>

      {/* Mobile Dark Emerald Header */}
      <header className="lg:hidden sticky top-0 z-30 bg-sanctuary-dark text-on-sanctuary-dark px-md py-sm flex items-center justify-between gap-sm">
        <Link to="/admin" className="flex items-center gap-sm min-h-[44px]">
          <span className="w-[36px] h-[36px] rounded-md bg-primary border border-gold-accent/40 flex items-center justify-center">
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              shield
            </span>
          </span>
          <span className="font-title text-title-md">{t('admin.portalTitle')}</span>
        </Link>
        <div className="flex items-center gap-xs">
          <NavLink
            to="/admin/content"
            aria-label={t('admin.contentReview')}
            className="w-[40px] h-[40px] rounded-md bg-primary/40 flex items-center justify-center text-on-sanctuary-dark"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              fact_check
            </span>
          </NavLink>
          <button
            type="button"
            onClick={() => void handleSignOut()}
            aria-label={t('admin.signOut')}
            className="w-[40px] h-[40px] rounded-md border border-gold-accent/30 flex items-center justify-center text-on-sanctuary-dark"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              logout
            </span>
          </button>
        </div>
      </header>

      <main className="flex-1 p-md lg:p-xl max-w-7xl w-full mx-auto flex flex-col gap-lg">
        {children}
      </main>
    </div>
  );
}
