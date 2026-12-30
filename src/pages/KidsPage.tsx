import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ScholarBadge } from '../components/ScholarBadge';
import { EmptyState, ErrorState, LoadingState } from '../components/StateBlocks';
import { useAppSettings } from '../hooks/useAppSettings';
import { PublicLayout } from '../layouts/PublicLayout';
import { readStorage, STORAGE_KEYS, writeStorage } from '../lib/storage';
import { getPublishedKidsLessons } from '../services/contentService';
import type { KidsLesson } from '../types/database';

export function KidsPage() {
  const { t } = useTranslation();
  const { preferences } = useAppSettings();
  const [lessons, setLessons] = useState<KidsLesson[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeLesson, setActiveLesson] = useState<KidsLesson | null>(null);
  const [qIndex, setQIndex] = useState(0);
  const [score, setScore] = useState(0);
  const [finished, setFinished] = useState(false);
  const [completedIds, setCompletedIds] = useState<string[]>(() =>
    readStorage<string[]>(STORAGE_KEYS.KIDS_PROGRESS, [])
  );

  const load = () => {
    setLoading(true);
    setError(null);
    getPublishedKidsLessons()
      .then(setLessons)
      .catch((e: Error) => setError(e.message))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  const handleAnswer = (selectedIdx: number) => {
    if (!activeLesson) return;
    const q = activeLesson.quiz_json[qIndex];
    const nextScore = selectedIdx === q.correct_index ? score + 1 : score;
    setScore(nextScore);

    if (qIndex + 1 < activeLesson.quiz_json.length) {
      setQIndex(qIndex + 1);
    } else {
      setFinished(true);
      setCompletedIds((prev) => {
        const next = prev.includes(activeLesson.id) ? prev : [...prev, activeLesson.id];
        writeStorage(STORAGE_KEYS.KIDS_PROGRESS, next);
        return next;
      });
    }
  };

  return (
    <PublicLayout>
      <div>
        <h1 className="font-headline text-headline-lg text-on-surface">{t('kidsPage.title')}</h1>
        <p className="font-body text-body-md text-muted">{t('kidsPage.subtitle')}</p>
      </div>

      {loading ? (
        <LoadingState rows={3} />
      ) : error ? (
        <ErrorState title={t('kidsPage.title')} body={error} onRetry={load} />
      ) : lessons.length === 0 ? (
        <EmptyState
          icon="child_care"
          title={t('kidsPage.emptyTitle')}
          body={t('kidsPage.emptyBody')}
        />
      ) : activeLesson ? (
        <section className="bg-surface rounded-lg border border-outline p-lg shadow-sm flex flex-col gap-md">
          <div className="flex items-center justify-between gap-sm">
            <h2 className="font-title text-title-lg text-on-surface">
              {preferences.language === 'ur' ? activeLesson.title_ur : activeLesson.title_en}
            </h2>
            <button
              type="button"
              onClick={() => {
                setActiveLesson(null);
                setQIndex(0);
                setScore(0);
                setFinished(false);
              }}
              className="px-md py-xs min-h-[40px] rounded-md border border-outline font-label text-label-sm"
            >
              {t('back')}
            </button>
          </div>
          <p className="font-body text-body-lg text-on-surface">
            {preferences.language === 'ur' ? activeLesson.body_ur : activeLesson.body_en}
          </p>
          {activeLesson.quiz_json.length > 0 ? (
            finished ? (
              <div className="rounded-lg bg-primary-container p-lg text-center flex flex-col gap-sm">
                <p className="font-title text-title-lg text-primary tabular-nums">
                  {t('kidsPage.scoreLabel')}: {score} / {activeLesson.quiz_json.length}
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setQIndex(0);
                    setScore(0);
                    setFinished(false);
                  }}
                  className="self-center px-lg py-sm min-h-[44px] rounded-md bg-primary text-on-primary font-label text-label-lg"
                >
                  {t('kidsPage.tryAgain')}
                </button>
              </div>
            ) : (
              <div className="border-t border-outline pt-md flex flex-col gap-sm">
                <p className="font-title text-title-md text-on-surface">
                  {preferences.language === 'ur'
                    ? activeLesson.quiz_json[qIndex].question_ur
                    : activeLesson.quiz_json[qIndex].question_en}
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-sm">
                  {(preferences.language === 'ur'
                    ? activeLesson.quiz_json[qIndex].options_ur
                    : activeLesson.quiz_json[qIndex].options_en
                  ).map((opt, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => handleAnswer(idx)}
                      className="text-start p-md min-h-[48px] rounded-md border border-outline hover:border-gold-accent hover:bg-primary-container/30 font-body text-body-md"
                    >
                      {opt}
                    </button>
                  ))}
                </div>
              </div>
            )
          ) : null}
        </section>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-md">
          {lessons.map((lesson) => {
            const done = completedIds.includes(lesson.id);
            return (
              <article
                key={lesson.id}
                className="bg-surface rounded-lg border border-outline p-lg shadow-sm flex flex-col gap-sm"
              >
                <div className="flex items-center justify-between gap-sm">
                  <span className="font-label text-label-sm text-gold-text">
                    {lesson.age_group}
                  </span>
                  <div className="flex items-center gap-xs">
                    {done ? (
                      <span className="px-sm py-xs rounded-full bg-primary-container text-primary font-label text-label-sm">
                        {t('kidsPage.lessonDone')}
                      </span>
                    ) : null}
                    <ScholarBadge record={lesson} />
                  </div>
                </div>
                <h2 className="font-title text-title-md text-on-surface">
                  {preferences.language === 'ur' ? lesson.title_ur : lesson.title_en}
                </h2>
                <button
                  type="button"
                  onClick={() => setActiveLesson(lesson)}
                  className="self-start mt-xs px-md py-sm min-h-[44px] rounded-md bg-primary text-on-primary font-label text-label-sm hover:bg-primary-hover"
                >
                  {t('kidsPage.startQuiz')}
                </button>
              </article>
            );
          })}
        </div>
      )}
    </PublicLayout>
  );
}
