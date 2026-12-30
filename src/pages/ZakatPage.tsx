import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { PublicLayout } from '../layouts/PublicLayout';
import { calculateZakat, GOLD_NISAB_GRAMS, SILVER_NISAB_GRAMS } from '../lib/zakat';

export function ZakatPage() {
  const { t } = useTranslation();
  const [currency, setCurrency] = useState('PKR');
  const [standard, setStandard] = useState<'silver' | 'gold'>('silver');
  const [nisab, setNisab] = useState('');
  const [cash, setCash] = useState('');
  const [gold, setGold] = useState('');
  const [silver, setSilver] = useState('');
  const [business, setBusiness] = useState('');
  const [debts, setDebts] = useState('');

  const result = calculateZakat({ cash, gold, silver, business, debts, nisab });

  const handleReset = () => {
    setCash('');
    setGold('');
    setSilver('');
    setBusiness('');
    setDebts('');
  };

  const formatMoney = (val: number) =>
    `${currency} ${val.toLocaleString(undefined, { maximumFractionDigits: 2 })}`;

  return (
    <PublicLayout>
      {/* Desktop Header */}
      <div className="hidden lg:flex items-end justify-between gap-md">
        <div>
          <p className="font-label text-label-sm text-gold-text">{t('zakatPage.subtitle')}</p>
          <h1 className="font-headline text-headline-lg text-on-surface">{t('zakatPage.title')}</h1>
        </div>
        <div className="flex items-center gap-sm">
          <Link
            to="/inheritance"
            className="px-md py-sm min-h-[40px] rounded-md border border-outline bg-surface text-on-surface font-label text-label-lg hover:border-gold-accent inline-flex items-center"
          >
            {t('tools.inheritance')}
          </Link>
          <Link
            to="/tracker"
            className="px-md py-sm min-h-[40px] rounded-md border border-outline bg-surface text-on-surface font-label text-label-lg hover:border-gold-accent inline-flex items-center"
          >
            {t('tools.tracker')}
          </Link>
        </div>
      </div>

      {/* Main 2-column layout on desktop matching Stitch exactly */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-md lg:gap-lg items-start">
        {/* Right summary hero on desktop, top on mobile */}
        <div className="lg:col-span-5 lg:order-2 flex flex-col gap-md">
          <section className="relative overflow-hidden rounded-lg bg-sanctuary-dark text-on-sanctuary-dark p-lg shadow-sm islamic-geo-pattern">
            <div className="flex items-start justify-between gap-sm mb-md">
              <div>
                <p className="font-label text-label-sm text-gold-accent">{t('zakatPage.subtitle')}</p>
                <h1 className="lg:hidden font-headline text-headline-md text-on-sanctuary-dark">
                  {t('zakatPage.title')}
                </h1>
              </div>
              {result.valid && result.nisab > 0 ? (
                <span className="inline-flex items-center gap-xs px-sm py-xs rounded-full bg-primary/40 border border-gold-accent/40 font-label text-label-sm text-gold-accent">
                  <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
                    {result.aboveNisab ? 'verified' : 'info'}
                  </span>
                  <span>{result.aboveNisab ? t('zakatPage.aboveNisab') : t('zakatPage.belowNisab')}</span>
                </span>
              ) : null}
            </div>

            <div className="p-md rounded-md bg-sanctuary-dark/70 border border-gold-accent/30 flex flex-col gap-xs">
              <p className="font-label text-label-sm text-on-sanctuary-dark/80">
                {t('zakatPage.estimatedPayable')}
              </p>
              <p className="font-display text-display-lg-mobile text-gold-accent tabular-nums">
                {result.valid ? formatMoney(result.zakatPayable) : '—'}
              </p>
              <div className="flex items-center justify-between text-body-md text-on-sanctuary-dark/80 pt-xs border-t border-gold-accent/20">
                <span>{t('zakatPage.netWealth')}</span>
                <span className="font-semibold tabular-nums">
                  {result.valid ? formatMoney(result.netWealth) : '—'}
                </span>
              </div>
            </div>
          </section>

          <section className="bg-surface rounded-lg border border-outline p-lg shadow-sm flex flex-col gap-sm">
            <h2 className="font-title text-title-md text-on-surface">
              {t('zakatPage.breakdownTitle')}
            </h2>
            <div className="flex items-center justify-between text-body-md py-xs border-b border-outline">
              <span className="text-muted">{t('zakatPage.totalAssets')}</span>
              <span className="font-semibold tabular-nums">
                {result.valid ? formatMoney(result.totalAssets) : '—'}
              </span>
            </div>
            <div className="flex items-center justify-between text-body-md py-xs border-b border-outline">
              <span className="text-muted">{t('zakatPage.lessDebts')}</span>
              <span className="font-semibold text-error tabular-nums">
                {result.valid ? `- ${formatMoney(result.debts)}` : '—'}
              </span>
            </div>
            <div className="flex items-center justify-between text-body-md py-xs">
              <span className="font-semibold text-on-surface">{t('zakatPage.zakatRate')}</span>
              <span className="font-title text-title-md text-primary tabular-nums">
                {result.valid ? formatMoney(result.zakatPayable) : '—'}
              </span>
            </div>
          </section>

          <aside className="rounded-lg border border-gold-accent bg-gold-container/50 p-md flex items-start gap-sm">
            <span className="material-symbols-outlined text-gold-text text-[20px] shrink-0" aria-hidden="true">
              info
            </span>
            <p className="font-body text-body-md text-on-gold-container">{t('zakatPage.scholarNote')}</p>
          </aside>
        </div>

        {/* Left form column on desktop */}
        <div className="lg:col-span-7 lg:order-1 flex flex-col gap-md">
          <section className="bg-surface rounded-lg border border-outline p-md lg:p-lg shadow-sm flex flex-col gap-md">
            <h2 className="font-title text-title-md text-on-surface">
              {t('zakatPage.currencyAndNisab')}
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-sm">
              <label className="flex flex-col gap-xs">
                <span className="font-label text-label-sm text-on-surface">
                  {t('zakatPage.currency')}
                </span>
                <select
                  value={currency}
                  onChange={(e) => setCurrency(e.target.value)}
                  className="w-full min-h-[44px] rounded-md border border-outline-strong bg-surface px-sm py-sm text-body-md"
                >
                  <option value="PKR">PKR (Rs)</option>
                  <option value="USD">USD ($)</option>
                  <option value="GBP">GBP (£)</option>
                  <option value="SAR">SAR (﷼)</option>
                  <option value="AED">AED</option>
                  <option value="EUR">EUR (€)</option>
                </select>
              </label>
              <label className="flex flex-col gap-xs">
                <span className="font-label text-label-sm text-on-surface">
                  {t('zakatPage.nisabStandard')}
                </span>
                <select
                  value={standard}
                  onChange={(e) => setStandard(e.target.value as 'silver' | 'gold')}
                  className="w-full min-h-[44px] rounded-md border border-outline-strong bg-surface px-sm py-sm text-body-md"
                >
                  <option value="silver">{t('zakatPage.silverStandard')}</option>
                  <option value="gold">{t('zakatPage.goldStandard')}</option>
                </select>
              </label>
              <label className="flex flex-col gap-xs">
                <span className="font-label text-label-sm text-on-surface">
                  {t('zakatPage.localNisab')}
                </span>
                <input
                  type="number"
                  min="0"
                  step="any"
                  value={nisab}
                  onChange={(e) => setNisab(e.target.value)}
                  placeholder="0"
                  className="w-full min-h-[44px] rounded-md border border-outline-strong bg-surface px-md py-sm text-body-md tabular-nums"
                />
              </label>
            </div>
            <p className="font-label text-label-sm text-muted">
              {t('zakatPage.localNisabHint')} ({standard === 'silver' ? `${SILVER_NISAB_GRAMS}g` : `${GOLD_NISAB_GRAMS}g`})
            </p>
          </section>

          {!result.valid ? (
            <div
              role="alert"
              className="rounded-lg border border-error bg-error-container text-on-error-container p-md flex items-start gap-sm"
            >
              <span className="material-symbols-outlined text-[20px] shrink-0" aria-hidden="true">
                error
              </span>
              <div>
                <p className="font-label text-label-lg">{t('zakatPage.invalidTitle')}</p>
                <p className="font-body text-body-md">
                  {result.errorKey === 'negative_value'
                    ? t('zakatPage.invalidNegative')
                    : t('zakatPage.invalidNumber')}
                </p>
              </div>
            </div>
          ) : null}

          <section className="bg-surface rounded-lg border border-outline p-md lg:p-lg shadow-sm flex flex-col gap-md">
            <h2 className="font-title text-title-md text-on-surface">{t('zakatPage.assetsTitle')}</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-md">
              <label className="flex flex-col gap-xs">
                <span className="font-label text-label-lg text-on-surface">{t('zakatPage.cash')}</span>
                <input
                  type="number"
                  min="0"
                  step="any"
                  value={cash}
                  onChange={(e) => setCash(e.target.value)}
                  placeholder="0"
                  className="w-full min-h-[44px] rounded-md border border-outline-strong bg-surface px-md py-sm text-body-md tabular-nums"
                />
              </label>
              <label className="flex flex-col gap-xs">
                <span className="font-label text-label-lg text-on-surface">{t('zakatPage.gold')}</span>
                <input
                  type="number"
                  min="0"
                  step="any"
                  value={gold}
                  onChange={(e) => setGold(e.target.value)}
                  placeholder="0"
                  className="w-full min-h-[44px] rounded-md border border-outline-strong bg-surface px-md py-sm text-body-md tabular-nums"
                />
              </label>
              <label className="flex flex-col gap-xs">
                <span className="font-label text-label-lg text-on-surface">{t('zakatPage.silver')}</span>
                <input
                  type="number"
                  min="0"
                  step="any"
                  value={silver}
                  onChange={(e) => setSilver(e.target.value)}
                  placeholder="0"
                  className="w-full min-h-[44px] rounded-md border border-outline-strong bg-surface px-md py-sm text-body-md tabular-nums"
                />
              </label>
              <label className="flex flex-col gap-xs">
                <span className="font-label text-label-lg text-on-surface">
                  {t('zakatPage.business')}
                </span>
                <input
                  type="number"
                  min="0"
                  step="any"
                  value={business}
                  onChange={(e) => setBusiness(e.target.value)}
                  placeholder="0"
                  className="w-full min-h-[44px] rounded-md border border-outline-strong bg-surface px-md py-sm text-body-md tabular-nums"
                />
              </label>
            </div>
            <label className="flex flex-col gap-xs pt-sm border-t border-outline">
              <span className="font-label text-label-lg text-error">{t('zakatPage.debts')}</span>
              <input
                type="number"
                min="0"
                step="any"
                value={debts}
                onChange={(e) => setDebts(e.target.value)}
                placeholder="0"
                className="w-full min-h-[44px] rounded-md border border-outline-strong bg-surface px-md py-sm text-body-md tabular-nums"
              />
            </label>

            <div className="flex items-center justify-end gap-sm pt-sm">
              <button
                type="button"
                onClick={handleReset}
                className="px-lg py-sm min-h-[44px] rounded-md border border-gold-accent bg-surface text-gold-text font-label text-label-lg hover:bg-gold-container/40 transition-colors"
              >
                {t('reset')}
              </button>
            </div>
          </section>
        </div>
      </div>
    </PublicLayout>
  );
}
