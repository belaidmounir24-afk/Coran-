import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  Check,
  Copy,
  RefreshCw,
  X,
} from 'lucide-react';
import { useEffect, useRef } from 'react';
import {
  BISMILLAH_DISPLAY_SEGMENTS,
  formatAyahNumber,
  getAdjacentSurahNumber,
  type QuranAyah,
  type QuranSurah,
  type SearchSurahResult,
} from '../utils/quranUtils';
import type {
  AyahBookmark,
  ReadingScope,
  ViewMode,
} from './ReadingToolbar';

export interface SelectedQuranAyah {
  surah: QuranSurah;
  ayah: QuranAyah;
}

interface QuranReaderViewProps {
  loading: boolean;
  error: string | null;
  onRetry: () => void;
  allSurahs: QuranSurah[];
  searchResults: SearchSurahResult[];
  readingScope: ReadingScope;
  viewMode: ViewMode;
  activeSurahNumber: number;
  visibleAllCount: number;
  onLoadMoreSurahs: () => void;
  onSelectSurah: (surahNumber: number) => void;
  fontSize: number;
  highlightDivineNames: boolean;
  useArabicNumerals: boolean;
  bookmark: AyahBookmark | null;
  selectedAyah: SelectedQuranAyah | null;
  onSelectAyah: (selection: SelectedQuranAyah | null) => void;
  onToggleBookmark: (surahNumber: number, ayahNumberInSurah: number) => void;
  onCopyAyah: (surah: QuranSurah, ayah: QuranAyah) => void;
  copiedAyahKey: string | null;
  searchQuery: string;
}

export function QuranReaderView({
  loading,
  error,
  onRetry,
  allSurahs,
  searchResults,
  readingScope,
  viewMode,
  activeSurahNumber,
  visibleAllCount,
  onLoadMoreSurahs,
  onSelectSurah,
  fontSize,
  highlightDivineNames,
  useArabicNumerals,
  bookmark,
  selectedAyah,
  onSelectAyah,
  onToggleBookmark,
  onCopyAyah,
  copiedAyahKey,
  searchQuery,
}: QuranReaderViewProps) {
  const sentinelRef = useRef<HTMLDivElement | null>(null);
  const isSearching = searchQuery.trim() !== '';

  const displayedResults: SearchSurahResult[] = (() => {
    if (isSearching) {
      return searchResults;
    }
    if (readingScope === 'single') {
      const target =
        searchResults.find((r) => r.surah.number === activeSurahNumber) ??
        searchResults[0];
      return target ? [target] : [];
    }
    return searchResults.slice(0, visibleAllCount);
  })();

  const hasMoreSurahs =
    !isSearching &&
    readingScope === 'all' &&
    visibleAllCount < searchResults.length;

  useEffect(() => {
    if (!hasMoreSurahs || !sentinelRef.current) {
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          onLoadMoreSurahs();
        }
      },
      { rootMargin: '600px 0px' }
    );
    observer.observe(sentinelRef.current);
    return () => observer.disconnect();
  }, [hasMoreSurahs, onLoadMoreSurahs]);

  const prevSurahNumber =
    !isSearching && readingScope === 'single'
      ? getAdjacentSurahNumber(allSurahs, activeSurahNumber, 'prev')
      : null;
  const nextSurahNumber =
    !isSearching && readingScope === 'single'
      ? getAdjacentSurahNumber(allSurahs, activeSurahNumber, 'next')
      : null;

  return (
    <article
      aria-label="القرآن الكريم كاملاً بالتشكيل"
      className="mx-auto max-w-4xl rounded-xl border border-[#E5DFD3] bg-white px-5 py-6 shadow-xs sm:px-10 sm:py-10 dark:border-[#2E2A24] dark:bg-[#1C1A17]"
    >
      <h1 className="sr-only">القرآن الكريم كاملاً بالتشكيل</h1>

      {/* Unboxed metadata line */}
      <div className="mb-6 flex flex-wrap items-center justify-center gap-2 text-xs text-[#57534E] dark:text-[#A8A29E]">
        <span>
          {formatAyahNumber(allSurahs.length || 114, useArabicNumerals)} سورة
        </span>
        <span aria-hidden="true">·</span>
        <span>الرسم العثماني بالتشكيل الكامل</span>
      </div>

      {/* Contextual selected-ayah action bar in Mushaf mode */}
      {selectedAyah && viewMode === 'mushaf' && (
        <div
          role="region"
          aria-label="خيارات الآية المحددة"
          className="no-print mb-6 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#E5DFD3] bg-[#FBF9F5] px-4 py-2.5 text-xs dark:border-[#34302A] dark:bg-[#141311]"
        >
          <span className="font-medium text-[#1C1917] dark:text-[#F3EFE6]">
            {selectedAyah.surah.name} · الآية{' '}
            {formatAyahNumber(
              selectedAyah.ayah.numberInSurah,
              useArabicNumerals
            )}
          </span>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() =>
                onToggleBookmark(
                  selectedAyah.surah.number,
                  selectedAyah.ayah.numberInSurah
                )
              }
              className="inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 rounded-md border border-[#D6CEBE] bg-white px-3 py-1.5 font-medium text-[#1C1917] hover:bg-[#F3EFE6] dark:border-[#3A352E] dark:bg-[#221F1B] dark:text-[#F3EFE6] dark:hover:bg-[#2C2823]"
            >
              <Bookmark
                className={`h-3.5 w-3.5 ${
                  bookmark?.surahNumber === selectedAyah.surah.number &&
                  bookmark?.ayahNumberInSurah ===
                    selectedAyah.ayah.numberInSurah
                    ? 'fill-emerald-600 text-emerald-600 dark:fill-emerald-400 dark:text-emerald-400'
                    : ''
                }`}
                aria-hidden="true"
              />
              <span>
                {bookmark?.surahNumber === selectedAyah.surah.number &&
                bookmark?.ayahNumberInSurah ===
                  selectedAyah.ayah.numberInSurah
                  ? 'إزالة العلامة'
                  : 'حفظ علامة القراءة'}
              </span>
            </button>
            <button
              type="button"
              onClick={() =>
                onCopyAyah(selectedAyah.surah, selectedAyah.ayah)
              }
              className="inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 rounded-md border border-[#D6CEBE] bg-white px-3 py-1.5 font-medium text-[#1C1917] hover:bg-[#F3EFE6] dark:border-[#3A352E] dark:bg-[#221F1B] dark:text-[#F3EFE6] dark:hover:bg-[#2C2823]"
            >
              {copiedAyahKey ===
              `${selectedAyah.surah.number}:${selectedAyah.ayah.numberInSurah}` ? (
                <>
                  <Check
                    className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400"
                    aria-hidden="true"
                  />
                  <span>تم النسخ</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>نسخ الآية</span>
                </>
              )}
            </button>
            <button
              type="button"
              onClick={() => onSelectAyah(null)}
              aria-label="إغلاق شريط خيارات الآية"
              className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-md text-[#78716C] hover:bg-[#EBE6DF] hover:text-[#1C1917] dark:text-[#A8A29E] dark:hover:bg-[#2A2621]"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}

      {/* Loading State */}
      {loading && (
        <div
          role="status"
          aria-live="polite"
          className="py-20 text-center"
        >
          <p className="font-quran text-2xl text-[#1D4ED8] dark:text-blue-400">
            جاري تحميل القرآن الكريم وترتيب السور...
          </p>
          <p className="mt-2 text-xs text-[#78716C] dark:text-[#A8A29E]">
            يتم جلب المصحف العثماني بالتشكيل الكامل وترتيب السور
          </p>
        </div>
      )}

      {/* Error State */}
      {!loading && error && (
        <div role="alert" className="py-16 text-center">
          <p className="font-quran text-2xl text-[#991B1B] dark:text-red-400">
            حدث خطأ أثناء تحميل القرآن. تأكد من اتصالك بالإنترنت.
          </p>
          <button
            type="button"
            onClick={onRetry}
            className="mt-5 inline-flex min-h-[42px] cursor-pointer items-center gap-2 rounded-lg bg-[#1F2937] px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#111827] dark:bg-[#F3EFE6] dark:text-[#141311] dark:hover:bg-white"
          >
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
            <span>إعادة المحاولة</span>
          </button>
        </div>
      )}

      {/* Empty Search State */}
      {!loading && !error && displayedResults.length === 0 && (
        <div className="py-16 text-center">
          <p className="font-quran text-2xl text-[#57534E] dark:text-[#A8A29E]">
            لم يتم العثور على سور أو آيات مطابقة لـ «{searchQuery}»
          </p>
          <p className="mt-2 text-sm text-[#78716C] dark:text-[#8A837C]">
            جرّب البحث باسم السورة أو برقمها من ١ إلى ١١٤ أو بكلمة من الآيات.
          </p>
        </div>
      )}

      {/* Rendered Surahs */}
      {!loading && !error && displayedResults.length > 0 && (
        <div data-testid="quran-content" className="divide-y divide-[#E5DFD3] dark:divide-[#2E2A24]">
          {displayedResults.map(({ surah, matchedAyahs }) => {
            const showBismillah =
              surah.number !== 1 && surah.number !== 9 && !isSearching;

            return (
              <section
                key={surah.number}
                id={`surah-${surah.number}`}
                data-surah={surah.number}
                aria-labelledby={`surah-heading-${surah.number}`}
                className="scroll-mt-24 py-8 first:pt-2 last:pb-2"
              >
                {/* Surah Title Banner */}
                <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-lg bg-[#F3F4F6] px-4 py-3 text-[#111827] dark:bg-[#26231F] dark:text-[#F3EFE6]">
                  <h2
                    id={`surah-heading-${surah.number}`}
                    className="font-quran text-2xl font-bold"
                  >
                    {formatAyahNumber(surah.number, useArabicNumerals)}.{' '}
                    {surah.name}
                  </h2>
                  <div className="flex items-center gap-2 text-xs text-[#57534E] dark:text-[#A8A29E]">
                    <span>{surah.revelationTypeArabic}</span>
                    <span aria-hidden="true">·</span>
                    <span>
                      {formatAyahNumber(surah.ayahs.length, useArabicNumerals)}{' '}
                      آية
                    </span>
                  </div>
                </div>

                {/* Bismillah (except Al-Fatiha 1 and At-Tawbah 9) */}
                {showBismillah && (
                  <div className="font-quran mb-5 text-center text-[25px] leading-relaxed text-[#000000] sm:text-[28px] dark:text-[#F8F5EE]">
                    {BISMILLAH_DISPLAY_SEGMENTS.map((seg, i) => (
                      <span
                        key={i}
                        className={
                          seg.isDivineName && highlightDivineNames
                            ? 'text-[#DC2626] dark:text-[#F87171]'
                            : undefined
                        }
                      >
                        {seg.text}
                      </span>
                    ))}
                  </div>
                )}

                {/* Ayahs: Mushaf Continuous vs Verse-by-Verse */}
                {viewMode === 'mushaf' ? (
                  <div
                    style={{ fontSize: `${fontSize}px` }}
                    className="font-quran mushaf-justify mx-auto max-w-[820px] leading-[2.4] text-[#1A1A1A] dark:text-[#F3EFE6]"
                  >
                    {matchedAyahs.map((ayah) => {
                      const isBookmarked =
                        bookmark?.surahNumber === surah.number &&
                        bookmark?.ayahNumberInSurah === ayah.numberInSurah;
                      const isSelected =
                        selectedAyah?.surah.number === surah.number &&
                        selectedAyah?.ayah.numberInSurah === ayah.numberInSurah;

                      return (
                        <span
                          key={ayah.numberInSurah}
                          id={`ayah-${surah.number}-${ayah.numberInSurah}`}
                          data-ayah={ayah.numberInSurah}
                          className={`scroll-mt-24 transition-colors duration-150 ${
                            isSelected
                              ? 'rounded bg-amber-100/80 px-1 dark:bg-amber-900/35'
                              : isBookmarked
                                ? 'rounded bg-emerald-50/90 px-1 dark:bg-emerald-950/45'
                                : ''
                          }`}
                        >
                          {ayah.segments.map((segment, idx) => (
                            <span
                              key={idx}
                              className={
                                segment.isDivineName && highlightDivineNames
                                  ? 'text-[#DC2626] dark:text-[#F87171]'
                                  : undefined
                              }
                            >
                              {segment.text}
                            </span>
                          ))}{' '}
                          <button
                            type="button"
                            onClick={() =>
                              onSelectAyah(
                                isSelected ? null : { surah, ayah }
                              )
                            }
                            aria-label={`خيارات سورة ${surah.number} آية ${ayah.numberInSurah}${
                              isBookmarked ? ' (محفوظة)' : ''
                            }`}
                            className={`mx-1.5 inline cursor-pointer font-bold transition-colors duration-150 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700 ${
                              isBookmarked
                                ? 'text-[#15803D] underline decoration-emerald-600/60 underline-offset-4 dark:text-[#4ADE80]'
                                : 'text-[#16A34A] dark:text-[#4ADE80]'
                            }`}
                          >
                            ({formatAyahNumber(ayah.numberInSurah, useArabicNumerals)})
                          </button>{' '}
                        </span>
                      );
                    })}
                  </div>
                ) : (
                  <div className="divide-y divide-[#EFEAE0] dark:divide-[#2A2621]">
                    {matchedAyahs.map((ayah) => {
                      const isBookmarked =
                        bookmark?.surahNumber === surah.number &&
                        bookmark?.ayahNumberInSurah === ayah.numberInSurah;
                      const isCopied =
                        copiedAyahKey ===
                        `${surah.number}:${ayah.numberInSurah}`;

                      return (
                        <div
                          key={ayah.numberInSurah}
                          id={`ayah-${surah.number}-${ayah.numberInSurah}`}
                          data-ayah={ayah.numberInSurah}
                          className={`scroll-mt-24 py-5 transition-colors duration-150 ${
                            isBookmarked
                              ? '-mx-3 rounded-lg bg-emerald-50/60 px-3 dark:bg-emerald-950/30'
                              : ''
                          }`}
                        >
                          <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                            <p
                              style={{ fontSize: `${fontSize}px` }}
                              className="font-quran flex-1 leading-[2.25] text-[#1A1A1A] dark:text-[#F3EFE6]"
                            >
                              {ayah.segments.map((segment, idx) => (
                                <span
                                  key={idx}
                                  className={
                                    segment.isDivineName && highlightDivineNames
                                      ? 'text-[#DC2626] dark:text-[#F87171]'
                                      : undefined
                                  }
                                >
                                  {segment.text}
                                </span>
                              ))}{' '}
                              <span className="mx-1.5 font-bold text-[#16A34A] dark:text-[#4ADE80]">
                                (
                                {formatAyahNumber(
                                  ayah.numberInSurah,
                                  useArabicNumerals
                                )}
                                )
                              </span>
                            </p>

                            <div className="no-print flex items-center gap-1.5 shrink-0 sm:pt-2">
                              <button
                                type="button"
                                onClick={() =>
                                  onToggleBookmark(
                                    surah.number,
                                    ayah.numberInSurah
                                  )
                                }
                                aria-pressed={isBookmarked}
                                aria-label={`حفظ سورة ${surah.number} آية ${ayah.numberInSurah}`}
                                className={`inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                                  isBookmarked
                                    ? 'border-emerald-600/40 bg-emerald-50 text-emerald-900 dark:border-emerald-700/60 dark:bg-emerald-950/50 dark:text-emerald-200'
                                    : 'border-[#E5DFD3] bg-[#FBF9F5] text-[#57534E] hover:text-[#1C1917] dark:border-[#34302A] dark:bg-[#141311] dark:text-[#A8A29E] dark:hover:text-[#F3EFE6]'
                                }`}
                              >
                                <Bookmark
                                  className={`h-3.5 w-3.5 ${
                                    isBookmarked ? 'fill-current' : ''
                                  }`}
                                  aria-hidden="true"
                                />
                                <span>{isBookmarked ? 'محفوظة' : 'حفظ'}</span>
                              </button>

                              <button
                                type="button"
                                onClick={() => onCopyAyah(surah, ayah)}
                                aria-label={`نسخ سورة ${surah.number} آية ${ayah.numberInSurah}`}
                                className="inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-lg border border-[#E5DFD3] bg-[#FBF9F5] px-3 py-1.5 text-xs font-medium text-[#57534E] whitespace-nowrap shrink-0 transition-colors hover:text-[#1C1917] dark:border-[#34302A] dark:bg-[#141311] dark:text-[#A8A29E] dark:hover:text-[#F3EFE6]"
                              >
                                {isCopied ? (
                                  <>
                                    <Check
                                      className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400"
                                      aria-hidden="true"
                                    />
                                    <span>تم النسخ</span>
                                  </>
                                ) : (
                                  <>
                                    <Copy
                                      className="h-3.5 w-3.5"
                                      aria-hidden="true"
                                    />
                                    <span>نسخ</span>
                                  </>
                                )}
                              </button>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>
            );
          })}
        </div>
      )}

      {/* Single-Surah Previous / Next Navigation (skips Surah 55) */}
      {!loading && !error && !isSearching && readingScope === 'single' && (
        <div className="no-print mt-6 flex items-center justify-between gap-4 border-t border-[#E5DFD3] pt-6 dark:border-[#2E2A24]">
          <button
            type="button"
            disabled={prevSurahNumber === null}
            onClick={() =>
              prevSurahNumber !== null && onSelectSurah(prevSurahNumber)
            }
            className="inline-flex min-h-[42px] cursor-pointer items-center gap-2 rounded-lg border border-[#D6CEBE] bg-[#FBF9F5] px-4 py-2 text-xs font-medium text-[#1C1917] transition-colors hover:bg-[#EBE6DF] disabled:cursor-not-allowed disabled:opacity-40 dark:border-[#3A352E] dark:bg-[#221F1B] dark:text-[#F3EFE6] dark:hover:bg-[#2C2823]"
          >
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
            <span>
              {prevSurahNumber !== null
                ? `السورة السابقة (${formatAyahNumber(prevSurahNumber, useArabicNumerals)})`
                : 'بداية المصحف'}
            </span>
          </button>

          <button
            type="button"
            disabled={nextSurahNumber === null}
            onClick={() =>
              nextSurahNumber !== null && onSelectSurah(nextSurahNumber)
            }
            className="inline-flex min-h-[42px] cursor-pointer items-center gap-2 rounded-lg border border-[#D6CEBE] bg-[#FBF9F5] px-4 py-2 text-xs font-medium text-[#1C1917] transition-colors hover:bg-[#EBE6DF] disabled:cursor-not-allowed disabled:opacity-40 dark:border-[#3A352E] dark:bg-[#221F1B] dark:text-[#F3EFE6] dark:hover:bg-[#2C2823]"
          >
            <span>
              {nextSurahNumber !== null
                ? `السورة التالية (${formatAyahNumber(nextSurahNumber, useArabicNumerals)})`
                : 'نهاية المصحف'}
            </span>
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      )}

      {/* Progressive scroll loader for All-113-Surahs mode */}
      {hasMoreSurahs && (
        <div ref={sentinelRef} className="no-print mt-6 pt-4 text-center">
          <button
            type="button"
            onClick={onLoadMoreSurahs}
            className="inline-flex min-h-[40px] cursor-pointer items-center rounded-lg border border-[#D6CEBE] bg-[#FBF9F5] px-5 py-2 text-xs font-medium text-[#1C1917] transition-colors hover:bg-[#EBE6DF] dark:border-[#3A352E] dark:bg-[#221F1B] dark:text-[#F3EFE6] dark:hover:bg-[#2C2823]"
          >
            عرض المزيد من السور ({formatAyahNumber(visibleAllCount, useArabicNumerals)} من{' '}
            {formatAyahNumber(searchResults.length, useArabicNumerals)})
          </button>
        </div>
      )}
    </article>
  );
}
