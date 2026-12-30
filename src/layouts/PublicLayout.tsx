import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { BrandLogo } from '../components/BrandLogo';
import { useAppSettings } from '../hooks/useAppSettings';
import { findNearestCity, searchCities } from '../lib/cities';
import { CALCULATION_METHOD_OPTIONS } from '../lib/prayer';
import type { CalculationMethodKey, FiqhType } from '../types/database';

const EXTRA_TOOL_ROUTES = [
  { to: '/ramadan', key: 'tools.ramadan', icon: 'dark_mode' },
  { to: '/qibla', key: 'tools.qibla', icon: 'explore' },
  { to: '/calendar', key: 'tools.calendar', icon: 'calendar_month' },
  { to: '/hadith', key: 'tools.hadith', icon: 'library_books' },
  { to: '/duas', key: 'tools.duas', icon: 'volunteer_activism' },
  { to: '/masail', key: 'tools.masail', icon: 'gavel' },
  { to: '/zakat', key: 'tools.zakat', icon: 'calculate' },
  { to: '/inheritance', key: 'tools.inheritance', icon: 'account_balance' },
  { to: '/hajj-umrah', key: 'tools.hajj', icon: 'mosque' },
  { to: '/tracker', key: 'tools.tracker', icon: 'check_circle' },
  { to: '/mosques', key: 'tools.mosques', icon: 'location_on' },
  { to: '/kids', key: 'tools.kids', icon: 'child_care' },
];

const FIQH_OPTIONS: FiqhType[] = [
  'hanafi',
  'shafii',
  'maliki',
  'hanbali',
  'jafari',
  'ahl_e_hadith',
];

export function PublicLayout({
  children,
  hideMobileHeader = false,
  customMobileHeader,
}: {
  children: ReactNode;
  hideMobileHeader?: boolean;
  customMobileHeader?: ReactNode;
}) {
  const { t } = useTranslation();
  const location = useLocation();
  const {
    preferences,
    effectiveHijriOffset,
    toggleLanguage,
    setCity,
    setFiqh,
    setMethod,
    setNotificationsEnabled,
    setHijriOffsetOverride,
    settingsModalOpen,
    setSettingsModalOpen,
  } = useAppSettings();

  const [toolsOpen, setToolsOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const [cityQuery, setCityQuery] = useState('');
  const [locationMsg, setLocationMsg] = useState<string | null>(null);
  const [notifMsg, setNotifMsg] = useState<string | null>(null);

  const settingsRef = useRef<HTMLDialogElement>(null);
  const moreRef = useRef<HTMLDialogElement>(null);
  const toolsRef = useRef<HTMLDivElement>(null);

  const isToolRoute = EXTRA_TOOL_ROUTES.some((r) => location.pathname === r.to && r.to !== '/masail');

  useEffect(() => {
    const dialog = settingsRef.current;
    if (!dialog) return;
    if (settingsModalOpen && !dialog.open) {
      setCityQuery('');
      setLocationMsg(null);
      setNotifMsg(null);
      dialog.showModal();
    } else if (!settingsModalOpen && dialog.open) {
      dialog.close();
    }
  }, [settingsModalOpen]);

  useEffect(() => {
    const dialog = moreRef.current;
    if (!dialog) return;
    if (moreOpen && !dialog.open) {
      dialog.showModal();
    } else if (!moreOpen && dialog.open) {
      dialog.close();
    }
  }, [moreOpen]);

  useEffect(() => {
    setToolsOpen(false);
    setMoreOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (toolsRef.current && !toolsRef.current.contains(e.target as Node)) {
        setToolsOpen(false);
      }
    }
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const filteredCities = searchCities(cityQuery).slice(0, 8);

  const handleUseMyLocation = () => {
    setLocationMsg(null);
    if (!('geolocation' in navigator)) {
      setLocationMsg(t('preferences.locationUnavailable'));
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const nearest = findNearestCity(pos.coords.latitude, pos.coords.longitude);
        setCity({
          ...nearest,
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
        });
        setLocationMsg(null);
      },
      () => {
        setLocationMsg(t('preferences.permissionDenied'));
      },
      { timeout: 10000 }
    );
  };

  const handleNotificationToggle = async (checked: boolean) => {
    setNotifMsg(null);
    if (!checked) {
      setNotificationsEnabled(false);
      return;
    }
    if (typeof window === 'undefined' || !('Notification' in window)) {
      setNotifMsg(t('preferences.notificationsUnsupported'));
      return;
    }
    if (Notification.permission === 'granted') {
      setNotificationsEnabled(true);
      return;
    }
    if (Notification.permission === 'denied') {
      setNotifMsg(t('preferences.notificationsBlocked'));
      return;
    }
    const perm = await Notification.requestPermission();
    if (perm === 'granted') {
      setNotificationsEnabled(true);
    } else {
      setNotifMsg(t('preferences.notificationsBlocked'));
    }
  };

  const desktopLinkClass = ({ isActive }: { isActive: boolean }) =>
    `px-md py-sm rounded-md font-label text-label-lg transition-colors duration-150 ${
      isActive
        ? 'bg-primary-container text-primary'
        : 'text-on-surface hover:text-primary hover:bg-primary-container/50'
    }`;

  const mobileTabClass = ({ isActive }: { isActive: boolean }) =>
    `flex flex-col items-center justify-center gap-xs py-xs min-h-[44px] rounded-md transition-colors ${
      isActive ? 'text-primary bg-primary-container/60' : 'text-muted hover:text-primary'
    }`;

  return (
    <div className="min-h-screen flex flex-col bg-background text-on-background pb-[76px] lg:pb-0">
      {/* Desktop Top Navigation Bar */}
      <header className="hidden lg:block sticky top-0 z-30 bg-surface border-b border-outline">
        <div className="max-w-7xl mx-auto px-xl h-[72px] flex items-center justify-between gap-lg">
          <BrandLogo />
          <nav aria-label="Primary Navigation" className="flex items-center gap-xs">
            <NavLink to="/" end className={desktopLinkClass}>
              {t('nav.home')}
            </NavLink>
            <NavLink to="/prayer-times" className={desktopLinkClass}>
              {t('nav.prayer')}
            </NavLink>
            <NavLink to="/quran" className={desktopLinkClass}>
              {t('nav.quran')}
            </NavLink>
            <NavLink to="/masail" className={desktopLinkClass}>
              {t('nav.masail')}
            </NavLink>
            <div className="relative" ref={toolsRef}>
              <button
                type="button"
                aria-expanded={toolsOpen}
                onClick={() => setToolsOpen((v) => !v)}
                className={`px-md py-sm rounded-md font-label text-label-lg flex items-center gap-xs transition-colors duration-150 ${
                  isToolRoute || toolsOpen
                    ? 'bg-primary-container text-primary'
                    : 'text-on-surface hover:text-primary hover:bg-primary-container/50'
                }`}
              >
                <span>{t('nav.tools')}</span>
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                  {toolsOpen ? 'expand_less' : 'expand_more'}
                </span>
              </button>
              {toolsOpen ? (
                <div className="absolute top-full mt-xs start-0 w-[340px] bg-surface rounded-lg border border-outline shadow-lg p-sm grid grid-cols-2 gap-xs z-40">
                  {EXTRA_TOOL_ROUTES.filter((item) => item.to !== '/masail').map((item) => (
                    <Link
                      key={item.to}
                      to={item.to}
                      className={`flex items-center gap-sm px-sm py-sm rounded-md text-body-md transition-colors ${
                        location.pathname === item.to
                          ? 'bg-primary-container text-primary font-semibold'
                          : 'text-on-surface hover:bg-surface-container'
                      }`}
                    >
                      <span className="material-symbols-outlined text-[18px] text-primary" aria-hidden="true">
                        {item.icon}
                      </span>
                      <span className="truncate">{t(item.key)}</span>
                    </Link>
                  ))}
                </div>
              ) : null}
            </div>
            <NavLink to="/assistant" className={desktopLinkClass}>
              {t('nav.ai')}
            </NavLink>
          </nav>

          <div className="flex items-center gap-sm">
            <button
              type="button"
              onClick={toggleLanguage}
              className="px-md py-sm min-h-[40px] rounded-md border border-outline bg-surface-container text-on-surface font-label text-label-sm hover:border-gold-accent transition-colors"
            >
              {t('langToggle')}
            </button>
            <button
              type="button"
              onClick={() => setSettingsModalOpen(true)}
              className="inline-flex items-center gap-xs px-md py-sm min-h-[40px] rounded-md border border-outline bg-surface text-on-surface font-label text-label-lg hover:bg-primary-container hover:text-primary transition-colors"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                settings
              </span>
              <span>{t('settings')}</span>
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Header */}
      {customMobileHeader ? (
        <div className="lg:hidden sticky top-0 z-30">{customMobileHeader}</div>
      ) : !hideMobileHeader ? (
        <header className="lg:hidden sticky top-0 z-30 bg-surface border-b border-outline px-md py-sm flex items-center justify-between gap-sm">
          <BrandLogo />
          <div className="flex items-center gap-xs">
            <button
              type="button"
              onClick={toggleLanguage}
              className="px-sm py-xs min-h-[44px] rounded-md border border-outline bg-surface-container text-on-surface font-label text-label-sm hover:border-gold-accent transition-colors"
            >
              {t('langToggle')}
            </button>
            <button
              type="button"
              onClick={() => setSettingsModalOpen(true)}
              aria-label={t('settings')}
              className="inline-flex items-center justify-center w-[44px] h-[44px] rounded-md border border-outline bg-surface text-on-surface hover:bg-primary-container hover:text-primary transition-colors"
            >
              <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                settings
              </span>
            </button>
          </div>
        </header>
      ) : null}

      {/* Main Content */}
      <main className="flex-1 w-full max-w-7xl mx-auto px-md lg:px-xl py-md lg:py-lg flex flex-col gap-md lg:gap-lg">
        {children}
      </main>

      {/* Mobile Bottom Navigation Bar */}
      <nav
        aria-label="Mobile Navigation"
        className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-surface border-t border-outline px-sm py-xs grid grid-cols-5 gap-xs"
      >
        <NavLink to="/" end className={mobileTabClass}>
          {({ isActive }) => (
            <>
              <span
                className={`material-symbols-outlined text-[22px] ${isActive ? 'icon-filled' : ''}`}
                aria-hidden="true"
              >
                home
              </span>
              <span className="font-label text-label-sm">{t('nav.home')}</span>
            </>
          )}
        </NavLink>
        <NavLink to="/prayer-times" className={mobileTabClass}>
          {({ isActive }) => (
            <>
              <span
                className={`material-symbols-outlined text-[22px] ${isActive ? 'icon-filled' : ''}`}
                aria-hidden="true"
              >
                schedule
              </span>
              <span className="font-label text-label-sm">{t('nav.prayer')}</span>
            </>
          )}
        </NavLink>
        <NavLink to="/quran" className={mobileTabClass}>
          {({ isActive }) => (
            <>
              <span
                className={`material-symbols-outlined text-[22px] ${isActive ? 'icon-filled' : ''}`}
                aria-hidden="true"
              >
                auto_stories
              </span>
              <span className="font-label text-label-sm">{t('nav.quran')}</span>
            </>
          )}
        </NavLink>
        <NavLink to="/assistant" className={mobileTabClass}>
          {({ isActive }) => (
            <>
              <span
                className={`material-symbols-outlined text-[22px] ${isActive ? 'icon-filled' : ''}`}
                aria-hidden="true"
              >
                forum
              </span>
              <span className="font-label text-label-sm">{t('nav.aiShort')}</span>
            </>
          )}
        </NavLink>
        <button
          type="button"
          onClick={() => setMoreOpen(true)}
          className={`flex flex-col items-center justify-center gap-xs py-xs min-h-[44px] rounded-md transition-colors ${
            isToolRoute || moreOpen
              ? 'text-primary bg-primary-container/60'
              : 'text-muted hover:text-primary'
          }`}
        >
          <span
            className={`material-symbols-outlined text-[22px] ${isToolRoute || moreOpen ? 'icon-filled' : ''}`}
            aria-hidden="true"
          >
            apps
          </span>
          <span className="font-label text-label-sm">{t('nav.more')}</span>
        </button>
      </nav>

      {/* Settings Dialog */}
      <dialog
        ref={settingsRef}
        aria-labelledby="settings-dialog-title"
        onCancel={(e) => {
          e.preventDefault();
          setSettingsModalOpen(false);
        }}
        className="rounded-xl bg-surface text-on-surface border border-outline shadow-xl p-0 w-[92%] max-w-md m-auto"
      >
        <header className="flex items-start justify-between gap-md p-lg border-b border-outline">
          <div>
            <h2 id="settings-dialog-title" className="font-title text-title-lg text-on-surface">
              {t('preferences.title')}
            </h2>
            <p className="font-body text-body-md text-muted">{t('preferences.subtitle')}</p>
          </div>
          <button
            type="button"
            onClick={() => setSettingsModalOpen(false)}
            aria-label={t('close')}
            className="inline-flex items-center justify-center w-[44px] h-[44px] rounded-md text-muted hover:bg-surface-container"
          >
            <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
              close
            </span>
          </button>
        </header>

        <div className="p-lg flex flex-col gap-md max-h-[75vh] overflow-y-auto">
          <div className="flex flex-col gap-xs">
            <div className="flex items-center justify-between gap-sm">
              <label htmlFor="pref-city-search" className="font-label text-label-lg text-on-surface">
                {t('preferences.city')}
              </label>
              <button
                type="button"
                onClick={handleUseMyLocation}
                className="font-label text-label-sm text-primary underline min-h-[32px]"
              >
                {t('useMyLocation')}
              </button>
            </div>
            <p className="font-body text-body-md text-muted">
              {preferences.language === 'ur'
                ? `${preferences.city.nameUr}، ${preferences.city.countryUr}`
                : `${preferences.city.name}, ${preferences.city.country}`}
            </p>
            <input
              id="pref-city-search"
              type="search"
              value={cityQuery}
              onChange={(e) => setCityQuery(e.target.value)}
              placeholder={t('preferences.citySearchPlaceholder')}
              className="w-full min-h-[44px] rounded-md border border-outline-strong bg-surface px-md py-sm text-body-md text-on-surface"
            />
            {cityQuery.trim().length > 0 ? (
              <div className="border border-outline rounded-md divide-y divide-outline max-h-40 overflow-y-auto">
                {filteredCities.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => {
                      setCity(c);
                      setCityQuery('');
                      setLocationMsg(null);
                    }}
                    className="w-full text-start px-md py-sm min-h-[44px] text-body-md hover:bg-primary-container/50 flex items-center justify-between"
                  >
                    <span>
                      {preferences.language === 'ur' ? `${c.nameUr}، ${c.countryUr}` : `${c.name}, ${c.country}`}
                    </span>
                    <span className="font-label text-label-sm text-muted tabular-nums">
                      {c.lat.toFixed(1)}, {c.lng.toFixed(1)}
                    </span>
                  </button>
                ))}
              </div>
            ) : null}
            {locationMsg ? (
              <p role="alert" className="font-label text-label-sm text-error">
                {locationMsg}
              </p>
            ) : null}
          </div>

          <label className="flex flex-col gap-xs">
            <span className="font-label text-label-lg text-on-surface">{t('preferences.fiqh')}</span>
            <select
              value={preferences.fiqh}
              onChange={(e) => setFiqh(e.target.value as FiqhType)}
              className="w-full min-h-[44px] rounded-md border border-outline-strong bg-surface px-md py-sm text-body-md text-on-surface"
            >
              {FIQH_OPTIONS.map((f) => (
                <option key={f} value={f}>
                  {t(`fiqh.${f}`)}
                </option>
              ))}
            </select>
          </label>

          <label className="flex flex-col gap-xs">
            <span className="font-label text-label-lg text-on-surface">{t('preferences.method')}</span>
            <select
              value={preferences.method}
              onChange={(e) => setMethod(e.target.value as CalculationMethodKey)}
              className="w-full min-h-[44px] rounded-md border border-outline-strong bg-surface px-md py-sm text-body-md text-on-surface"
            >
              {CALCULATION_METHOD_OPTIONS.map((opt) => (
                <option key={opt.key} value={opt.key}>
                  {preferences.language === 'ur' ? opt.labelUr : opt.labelEn}
                </option>
              ))}
            </select>
          </label>

          <label className="flex flex-col gap-xs">
            <span className="font-label text-label-lg text-on-surface">{t('preferences.hijriOffset')}</span>
            <select
              value={effectiveHijriOffset}
              onChange={(e) => setHijriOffsetOverride(Number(e.target.value))}
              className="w-full min-h-[44px] rounded-md border border-outline-strong bg-surface px-md py-sm text-body-md text-on-surface tabular-nums"
            >
              {[-2, -1, 0, 1, 2].map((val) => (
                <option key={val} value={val}>
                  {val > 0 ? `+${val}` : `${val}`} {t('preferences.days')}
                </option>
              ))}
            </select>
            <span className="font-label text-label-sm text-muted">{t('preferences.hijriOffsetHint')}</span>
          </label>

          <div className="flex items-center justify-between gap-md py-xs">
            <div>
              <p className="font-label text-label-lg text-on-surface">{t('preferences.notifications')}</p>
              <p className="font-label text-label-sm text-muted">{t('preferences.notificationsHint')}</p>
            </div>
            <input
              type="checkbox"
              aria-label={t('preferences.notifications')}
              checked={preferences.notificationsEnabled}
              onChange={(e) => void handleNotificationToggle(e.target.checked)}
              className="h-5 w-5 rounded border-outline-strong text-primary focus:ring-primary"
            />
          </div>
          {notifMsg ? (
            <p role="alert" className="font-label text-label-sm text-error">
              {notifMsg}
            </p>
          ) : null}

          <footer className="flex items-center justify-end gap-sm pt-md border-t border-outline">
            <button
              type="button"
              onClick={() => setSettingsModalOpen(false)}
              className="px-lg py-sm min-h-[44px] rounded-md bg-primary text-on-primary font-label text-label-lg hover:bg-primary-hover transition-colors"
            >
              {t('save')}
            </button>
          </footer>
        </div>
      </dialog>

      {/* Mobile More Tools Sheet */}
      <dialog
        ref={moreRef}
        aria-labelledby="more-tools-title"
        onCancel={(e) => {
          e.preventDefault();
          setMoreOpen(false);
        }}
        className="rounded-xl bg-surface text-on-surface border border-outline shadow-xl p-0 w-[92%] max-w-md m-auto"
      >
        <header className="flex items-center justify-between p-lg border-b border-outline">
          <h2 id="more-tools-title" className="font-title text-title-lg text-on-surface">
            {t('nav.moreToolsTitle')}
          </h2>
          <button
            type="button"
            onClick={() => setMoreOpen(false)}
            aria-label={t('close')}
            className="w-[44px] h-[44px] rounded-md text-muted flex items-center justify-center hover:bg-surface-container"
          >
            <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
              close
            </span>
          </button>
        </header>
        <div className="p-lg grid grid-cols-2 gap-sm">
          {EXTRA_TOOL_ROUTES.map((item) => {
            const active = location.pathname === item.to;
            return (
              <Link
                key={item.to}
                to={item.to}
                className={`p-md min-h-[52px] rounded-md border flex items-center gap-xs text-body-md font-semibold transition-colors ${
                  active
                    ? 'border-primary bg-primary-container/50 text-primary'
                    : 'border-outline text-on-surface hover:border-gold-accent'
                }`}
              >
                <span className="material-symbols-outlined text-[18px] text-primary shrink-0" aria-hidden="true">
                  {item.icon}
                </span>
                <span className="truncate">{t(item.key)}</span>
              </Link>
            );
          })}
        </div>
      </dialog>
    </div>
  );
}
