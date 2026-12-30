import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { ScholarBadge } from '../../components/ScholarBadge';
import { EmptyState, ErrorState, LoadingState } from '../../components/StateBlocks';
import { CONTENT_TABLE_LABELS } from '../../data/placeholders';
import { useAppSettings } from '../../hooks/useAppSettings';
import { AdminLayout } from '../../layouts/AdminLayout';
import { getActiveAdminSession, type AdminSession } from '../../services/authService';
import {
  approveRecord,
  createRecord,
  deleteRecord,
  listRecords,
  publishRecord,
  unpublishRecord,
  updateRecord,
} from '../../services/contentService';
import type { AnyContentRecord, ContentTableName, FiqhType } from '../../types/database';

const EDITABLE_TABLES: ContentTableName[] = [
  'masail',
  'duas',
  'hadiths',
  'ayahs',
  'hajj_steps',
  'kids_lessons',
  'islamic_events',
];

function getRecordTitle(table: ContentTableName, rec: AnyContentRecord): string {
  switch (table) {
    case 'masail':
      return (rec as { question_en: string }).question_en;
    case 'duas':
    case 'hajj_steps':
    case 'kids_lessons':
    case 'islamic_events':
      return (rec as { title_en: string }).title_en;
    case 'hadiths':
      return `${(rec as { book: string }).book} #${(rec as { hadith_number: string }).hadith_number}`;
    case 'ayahs':
      return `Ayah ${(rec as { number: number }).number}`;
    default:
      return (rec as { name_en?: string }).name_en ?? rec.id;
  }
}

export function AdminContentPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { preferences } = useAppSettings();
  const [session, setSession] = useState<AdminSession | null>(null);
  const [table, setTable] = useState<ContentTableName>('masail');
  const [records, setRecords] = useState<AnyContentRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const [editing, setEditing] = useState<AnyContentRecord | null>(null);
  const [titleEn, setTitleEn] = useState('');
  const [titleUr, setTitleUr] = useState('');
  const [bodyEn, setBodyEn] = useState('');
  const [bodyUr, setBodyUr] = useState('');
  const [arabicText, setArabicText] = useState('');
  const [fiqh, setFiqh] = useState<FiqhType>('hanafi');
  const [categoryOrTopic, setCategoryOrTopic] = useState('General');
  const [sourceRef, setSourceRef] = useState('');
  const [reviewerName, setReviewerName] = useState('');

  const [deleteTarget, setDeleteTarget] = useState<AnyContentRecord | null>(null);

  const load = async (targetTable = table) => {
    setLoading(true);
    setError(null);
    setActionError(null);
    try {
      const s = await getActiveAdminSession();
      if (!s) {
        navigate('/admin/login', { replace: true });
        return;
      }
      setSession(s);
      if (!reviewerName) setReviewerName(s.displayName);
      const rows = await listRecords<AnyContentRecord>(targetTable, { includeUnpublished: true });
      setRecords(rows);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to load records');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load(table);
  }, [table]);

  const resetForm = () => {
    setEditing(null);
    setTitleEn('');
    setTitleUr('');
    setBodyEn('');
    setBodyUr('');
    setArabicText('');
    setCategoryOrTopic('General');
    setSourceRef('');
    setActionError(null);
  };

  const openEdit = (rec: AnyContentRecord) => {
    setEditing(rec);
    setActionError(null);
    setSourceRef(rec.source_reference ?? '');
    if (table === 'masail') {
      const m = rec as { fiqh: FiqhType; topic: string; question_en: string; question_ur: string; answer_en: string; answer_ur: string };
      setFiqh(m.fiqh);
      setCategoryOrTopic(m.topic);
      setTitleEn(m.question_en);
      setTitleUr(m.question_ur);
      setBodyEn(m.answer_en);
      setBodyUr(m.answer_ur);
    } else if (table === 'duas') {
      const d = rec as { category: string; title_en: string; title_ur: string; text_ar: string; translation_en: string; translation_ur: string };
      setCategoryOrTopic(d.category);
      setTitleEn(d.title_en);
      setTitleUr(d.title_ur);
      setArabicText(d.text_ar);
      setBodyEn(d.translation_en);
      setBodyUr(d.translation_ur);
    } else if (table === 'hadiths') {
      const h = rec as { book: string; hadith_number: string; narrator: string; text_ar: string; text_en: string; text_ur: string };
      setCategoryOrTopic(h.book);
      setTitleEn(h.hadith_number);
      setTitleUr(h.narrator);
      setArabicText(h.text_ar);
      setBodyEn(h.text_en);
      setBodyUr(h.text_ur);
    } else if (table === 'ayahs') {
      const a = rec as { number: number; text_ar: string; translation_en: string; translation_ur: string };
      setTitleEn(String(a.number));
      setArabicText(a.text_ar);
      setBodyEn(a.translation_en);
      setBodyUr(a.translation_ur);
    } else {
      const g = rec as { title_en: string; title_ur: string; body_en?: string; body_ur?: string; description_en?: string; description_ur?: string };
      setTitleEn(g.title_en);
      setTitleUr(g.title_ur);
      setBodyEn(g.body_en ?? g.description_en ?? '');
      setBodyUr(g.body_ur ?? g.description_ur ?? '');
    }
  };

  const buildPayload = () => {
    if (table === 'masail') {
      return {
        fiqh,
        topic: categoryOrTopic.trim() || 'General',
        question_en: titleEn.trim(),
        question_ur: titleUr.trim() || titleEn.trim(),
        answer_en: bodyEn.trim(),
        answer_ur: bodyUr.trim() || bodyEn.trim(),
        source_reference: sourceRef.trim() || null,
      };
    }
    if (table === 'duas') {
      return {
        category: categoryOrTopic.trim() || 'General',
        title_en: titleEn.trim(),
        title_ur: titleUr.trim() || titleEn.trim(),
        text_ar: arabicText.trim(),
        translation_en: bodyEn.trim(),
        translation_ur: bodyUr.trim() || bodyEn.trim(),
        source_reference: sourceRef.trim() || null,
      };
    }
    if (table === 'hadiths') {
      return {
        book: categoryOrTopic.trim() || 'Collection',
        book_number: null,
        hadith_number: titleEn.trim() || '1',
        narrator: titleUr.trim() || 'Unknown',
        text_ar: arabicText.trim(),
        text_en: bodyEn.trim(),
        text_ur: bodyUr.trim() || bodyEn.trim(),
        grade: null,
        source_reference: sourceRef.trim() || null,
      };
    }
    if (table === 'ayahs') {
      return {
        surah_id: categoryOrTopic.trim() || 'surah-1',
        surah_number: Number((categoryOrTopic.trim().split('-')[1]) || '1'),
        number: Number(titleEn) || 1,
        text_ar: arabicText.trim(),
        translation_en: bodyEn.trim(),
        translation_ur: bodyUr.trim() || bodyEn.trim(),
        audio_url: null,
        source_reference: sourceRef.trim() || null,
      };
    }
    if (table === 'hajj_steps') {
      return {
        journey: 'umrah' as const,
        step_order: records.length + 1,
        title_en: titleEn.trim(),
        title_ur: titleUr.trim() || titleEn.trim(),
        body_en: bodyEn.trim(),
        body_ur: bodyUr.trim() || bodyEn.trim(),
        source_reference: sourceRef.trim() || null,
      };
    }
    if (table === 'kids_lessons') {
      return {
        age_group: categoryOrTopic.trim() || '6-10',
        title_en: titleEn.trim(),
        title_ur: titleUr.trim() || titleEn.trim(),
        body_en: bodyEn.trim(),
        body_ur: bodyUr.trim() || bodyEn.trim(),
        quiz_json: [],
        source_reference: sourceRef.trim() || null,
      };
    }
    return {
      hijri_month: 1,
      hijri_day: 1,
      title_en: titleEn.trim(),
      title_ur: titleUr.trim() || titleEn.trim(),
      description_en: bodyEn.trim(),
      description_ur: bodyUr.trim() || bodyEn.trim(),
      source_reference: sourceRef.trim() || null,
    };
  };

  const handleSaveDraft = async (e: React.FormEvent) => {
    e.preventDefault();
    setActionError(null);
    if (!titleEn.trim() && !bodyEn.trim()) {
      setActionError('Please enter content before saving.');
      return;
    }
    try {
      const payload = buildPayload();
      if (editing) {
        await updateRecord(table, editing.id, payload as Partial<AnyContentRecord>);
      } else {
        await createRecord(table, payload as Parameters<typeof createRecord>[1]);
      }
      resetForm();
      await load(table);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Unable to save draft');
    }
  };

  const handleApprove = async (rec: AnyContentRecord) => {
    setActionError(null);
    try {
      await approveRecord(table, rec.id, sourceRef || rec.source_reference || '', reviewerName);
      await load(table);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Unable to approve');
    }
  };

  const handlePublish = async (rec: AnyContentRecord) => {
    setActionError(null);
    try {
      await publishRecord(table, rec.id);
      await load(table);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Unable to publish');
    }
  };

  const handleUnpublish = async (rec: AnyContentRecord) => {
    setActionError(null);
    try {
      await unpublishRecord(table, rec.id);
      await load(table);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Unable to unpublish');
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setActionError(null);
    try {
      await deleteRecord(table, deleteTarget.id);
      setDeleteTarget(null);
      await load(table);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Unable to delete');
    }
  };

  return (
    <AdminLayout displayName={session?.displayName}>
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-sm">
        <div>
          <h1 className="font-headline text-headline-lg text-on-surface">
            {t('admin.contentReview')}
          </h1>
          <p className="font-body text-body-md text-muted">{t('verifiedSourceNotice')}</p>
        </div>
        <select
          aria-label={t('admin.contentType')}
          value={table}
          onChange={(e) => {
            resetForm();
            setTable(e.target.value as ContentTableName);
          }}
          className="min-h-[44px] rounded-md border border-outline-strong bg-surface px-md py-sm text-body-md"
        >
          {EDITABLE_TABLES.map((tbl) => (
            <option key={tbl} value={tbl}>
              {preferences.language === 'ur'
                ? CONTENT_TABLE_LABELS[tbl].ur
                : CONTENT_TABLE_LABELS[tbl].en}
            </option>
          ))}
        </select>
      </div>

      {actionError ? (
        <div
          role="alert"
          className="rounded-lg border border-error bg-error-container text-on-error-container p-md font-body text-body-md"
        >
          {actionError}
        </div>
      ) : null}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-lg items-start">
        {/* Editor Form */}
        <form
          onSubmit={(e) => void handleSaveDraft(e)}
          className="lg:col-span-5 bg-surface rounded-lg border border-outline p-lg shadow-sm flex flex-col gap-md"
        >
          <div className="flex items-center justify-between gap-sm">
            <h2 className="font-title text-title-lg text-on-surface">
              {editing ? t('edit') : t('admin.createNew')}
            </h2>
            {editing ? (
              <button
                type="button"
                onClick={resetForm}
                className="font-label text-label-sm text-muted underline"
              >
                {t('cancel')}
              </button>
            ) : null}
          </div>

          {editing && (editing.status === 'published' || editing.status === 'approved') ? (
            <p className="rounded-md bg-gold-container/60 border border-gold-accent p-sm font-label text-label-sm text-on-gold-container">
              {t('admin.editResetWarning')}
            </p>
          ) : null}

          {table === 'masail' ? (
            <label className="flex flex-col gap-xs">
              <span className="font-label text-label-sm">{t('preferences.fiqh')}</span>
              <select
                value={fiqh}
                onChange={(e) => setFiqh(e.target.value as FiqhType)}
                className="min-h-[44px] rounded-md border border-outline-strong px-sm py-sm text-body-md"
              >
                {(['hanafi', 'shafii', 'maliki', 'hanbali', 'jafari', 'ahl_e_hadith', 'all'] as FiqhType[]).map(
                  (f) => (
                    <option key={f} value={f}>
                      {t(`fiqh.${f}`)}
                    </option>
                  )
                )}
              </select>
            </label>
          ) : null}

          <label className="flex flex-col gap-xs">
            <span className="font-label text-label-sm">
              {table === 'masail'
                ? 'Topic'
                : table === 'hadiths'
                  ? 'Book'
                  : table === 'ayahs'
                    ? 'Surah ID (e.g. surah-1)'
                    : 'Category / Group'}
            </span>
            <input
              type="text"
              value={categoryOrTopic}
              onChange={(e) => setCategoryOrTopic(e.target.value)}
              className="min-h-[44px] rounded-md border border-outline-strong px-md py-sm text-body-md"
            />
          </label>

          <label className="flex flex-col gap-xs">
            <span className="font-label text-label-sm">
              {table === 'masail' ? 'Question (EN)' : table === 'ayahs' ? 'Ayah Number' : 'Title (EN)'}
            </span>
            <input
              type="text"
              required
              value={titleEn}
              onChange={(e) => setTitleEn(e.target.value)}
              className="min-h-[44px] rounded-md border border-outline-strong px-md py-sm text-body-md"
            />
          </label>

          <label className="flex flex-col gap-xs">
            <span className="font-label text-label-sm">
              {table === 'masail' ? 'Question (UR)' : table === 'hadiths' ? 'Narrator' : 'Title (UR)'}
            </span>
            <input
              type="text"
              value={titleUr}
              onChange={(e) => setTitleUr(e.target.value)}
              className="min-h-[44px] rounded-md border border-outline-strong px-md py-sm text-body-md"
            />
          </label>

          {table === 'duas' || table === 'hadiths' || table === 'ayahs' ? (
            <label className="flex flex-col gap-xs">
              <span className="font-label text-label-sm">Arabic Text</span>
              <textarea
                rows={2}
                dir="rtl"
                lang="ar"
                value={arabicText}
                onChange={(e) => setArabicText(e.target.value)}
                className="rounded-md border border-outline-strong px-md py-sm text-body-md font-arabic"
              />
            </label>
          ) : null}

          <label className="flex flex-col gap-xs">
            <span className="font-label text-label-sm">Body / Answer (EN)</span>
            <textarea
              rows={3}
              required
              value={bodyEn}
              onChange={(e) => setBodyEn(e.target.value)}
              className="rounded-md border border-outline-strong px-md py-sm text-body-md"
            />
          </label>

          <label className="flex flex-col gap-xs">
            <span className="font-label text-label-sm">Body / Answer (UR)</span>
            <textarea
              rows={2}
              dir="rtl"
              value={bodyUr}
              onChange={(e) => setBodyUr(e.target.value)}
              className="rounded-md border border-outline-strong px-md py-sm text-body-md"
            />
          </label>

          <div className="pt-sm border-t border-outline grid grid-cols-1 sm:grid-cols-2 gap-sm">
            <label className="flex flex-col gap-xs">
              <span className="font-label text-label-sm">{t('admin.sourceRef')}</span>
              <input
                type="text"
                value={sourceRef}
                onChange={(e) => setSourceRef(e.target.value)}
                placeholder="Book, chapter, page..."
                className="min-h-[44px] rounded-md border border-outline-strong px-md py-sm text-body-md"
              />
            </label>
            <label className="flex flex-col gap-xs">
              <span className="font-label text-label-sm">{t('admin.reviewerName')}</span>
              <input
                type="text"
                value={reviewerName}
                onChange={(e) => setReviewerName(e.target.value)}
                placeholder="Scholar name"
                className="min-h-[44px] rounded-md border border-outline-strong px-md py-sm text-body-md"
              />
            </label>
          </div>

          <button
            type="submit"
            className="w-full min-h-[44px] rounded-md bg-primary text-on-primary font-label text-label-lg hover:bg-primary-hover"
          >
            {t('admin.saveDraft')}
          </button>
        </form>

        {/* Records List */}
        <section className="lg:col-span-7 flex flex-col gap-md">
          {loading ? (
            <LoadingState rows={3} />
          ) : error ? (
            <ErrorState title={t('admin.contentReview')} body={error} onRetry={() => void load(table)} />
          ) : records.length === 0 ? (
            <EmptyState
              icon="fact_check"
              title={t('admin.contentReview')}
              body="No records in this table yet. Create a draft on the left to start the scholar review workflow."
            />
          ) : (
            records.map((rec) => (
              <article
                key={rec.id}
                className="bg-surface rounded-lg border border-outline p-lg shadow-sm flex flex-col gap-sm"
              >
                <div className="flex flex-wrap items-center justify-between gap-sm">
                  <div className="flex items-center gap-xs">
                    <span
                      className={`px-sm py-xs rounded-full font-label text-label-sm ${
                        rec.status === 'published'
                          ? 'bg-primary-container text-primary'
                          : rec.status === 'approved'
                            ? 'bg-gold-container text-on-gold-container'
                            : 'bg-surface-container text-muted'
                      }`}
                    >
                      {rec.status === 'published'
                        ? t('admin.statusPublished')
                        : rec.status === 'approved'
                          ? t('admin.statusApproved')
                          : t('admin.statusDraft')}
                    </span>
                    <ScholarBadge record={rec} />
                  </div>
                  {rec.reviewed_by ? (
                    <span className="font-label text-label-sm text-muted">
                      {rec.reviewed_by}
                    </span>
                  ) : null}
                </div>

                <h3 className="font-title text-title-md text-on-surface">
                  {getRecordTitle(table, rec)}
                </h3>
                {rec.source_reference ? (
                  <p className="font-label text-label-sm text-muted">
                    {t('admin.sourceRef')}: {rec.source_reference}
                  </p>
                ) : null}

                <div className="flex flex-wrap items-center gap-xs pt-xs border-t border-outline">
                  <button
                    type="button"
                    onClick={() => openEdit(rec)}
                    className="px-md py-xs min-h-[40px] rounded-md border border-outline text-on-surface font-label text-label-sm hover:bg-surface-container"
                  >
                    {t('edit')}
                  </button>
                  {rec.status === 'draft' ? (
                    <button
                      type="button"
                      onClick={() => void handleApprove(rec)}
                      className="px-md py-xs min-h-[40px] rounded-md border border-gold-accent text-gold-text font-label text-label-sm hover:bg-gold-container/40"
                    >
                      {t('admin.approve')}
                    </button>
                  ) : null}
                  {rec.status === 'approved' ? (
                    <button
                      type="button"
                      onClick={() => void handlePublish(rec)}
                      className="px-md py-xs min-h-[40px] rounded-md bg-primary text-on-primary font-label text-label-sm hover:bg-primary-hover"
                    >
                      {t('admin.publish')}
                    </button>
                  ) : null}
                  {rec.status === 'published' ? (
                    <button
                      type="button"
                      onClick={() => void handleUnpublish(rec)}
                      className="px-md py-xs min-h-[40px] rounded-md border border-gold-accent text-gold-text font-label text-label-sm hover:bg-gold-container/40"
                    >
                      {t('admin.unpublish')}
                    </button>
                  ) : null}
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(rec)}
                    className="ms-auto px-md py-xs min-h-[40px] rounded-md border border-error/50 text-error font-label text-label-sm hover:bg-error-container"
                  >
                    {t('delete')}
                  </button>
                </div>
              </article>
            ))
          )}
        </section>
      </div>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title={t('admin.confirmDeleteTitle')}
        body={t('admin.confirmDeleteBody')}
        confirmLabel={t('delete')}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => void handleConfirmDelete()}
      />
    </AdminLayout>
  );
}
