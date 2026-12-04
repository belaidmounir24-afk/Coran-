import {
  Bookmark,
  Check,
  Copy,
  Minus,
  Plus,
  Search,
  X,
} from 'lucide-react';
import {
  formatAyahNumber,
  MAX_FONT_SIZE,
  MIN_FONT_SIZE,
  type QuranSurah,
} from '../utils/quranUtils';

export type ViewMode = 'mushaf' | 'verses';
export type ReadingScope = 'all' | 'single';

export interface AyahBookmark {
  surahNumber: number;
  ayahNumberInSurah: number;
}

interface ReadingToolbarProps {
  surahs: QuranSurah[];
  activeSurahNumber: number;
  onSelectSurah: (surahNumber: number) => void;
  readingScope: ReadingScope;
  onChangeReadingScope: (scope: ReadingScope) => void;
  viewMode: ViewMode;
  onChangeViewMode: (mode: ViewMode) => void;
  fontSize: number;
  onDecreaseFont: () => void;
  onIncreaseFont: () => void;
  highlightDivineNames: boolean;
  onToggleDivineNames: () => void;
  useArabicNumerals: boolean;
  onToggleArabicNumerals: () => void;
  searchQuery: string;
  debouncedSearchQuery: string;
  onSearchChange: (q: string) => void;
  matchedSurahCount: number;
  matchedAyahCount: number;
  bookmark: AyahBookmark | null;
  onJumpToBookmark: () => void;
  onCopyActiveSurah: () => void;
  copiedSurah: boolean;
  disabled?: boolean;
}

export function ReadingToolbar({
  surahs,
  activeSurahNumber,
  onSelectSurah,
  readingScope,
  onChangeReadingScope,
  viewMode,
  onChangeViewMode,
  fontSize,
  onDecreaseFont,
  onIncreaseFont,
  highlightDivineNames,
  onToggleDivineNames,
  useArabicNumerals,
  onToggleArabicNumerals,
  searchQuery,
  debouncedSearchQuery,
  onSearchChange,
  matchedSurahCount,
  matchedAyahCount,
  bookmark,
  onJumpToBookmark,
  onCopyActiveSurah,
  copiedSurah,
  disabled = false,
}: ReadingToolbarProps) {
  return (
    <section
      aria-label="أدوات القراءة والفهرس"
      className="no-print mx-auto mb-6 max-w-4xl rounded-xl border border-[#E5DFD3] bg-white p-4 dark:border-[#2E2A24] dark:bg-[#1C1A17]"
    >
      <div className="flex flex-col gap-3.5">
        {/* Row 1: Search & Surah Selector */}
        <div className="flex flex-col gap-3 md:flex-row md:items-center">
          <div className="relative flex-1">
            <label htmlFor="quran-search" className="sr-only">
              ابحث في القرآن الكريم باسم السورة أو الآيات
            </label>
            <Search
              className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#78716C] dark:text-[#A8A29E]"
              aria-hidden="true"
            />
            <input
              id="quran-search"
              type="search"
              disabled={disabled}
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="ابحث باسم السورة، رقمها، أو كلمة من الآيات..."
              className="input-field min-h-[42px] w-full rounded-lg border border-[#E5DFD3] bg-[#FBF9F5] pr-10 pl-10 text-sm text-[#1C1917] placeholder:text-[#78716C] focus:border-emerald-700 focus:outline-none disabled:opacity-50 dark:border-[#34302A] dark:bg-[#141311] dark:text-[#F3EFE6] dark:placeholder:text-[#8A837C] dark:focus:border-emerald-500"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => onSearchChange('')}
                aria-label="مسح البحث"
                className="absolute left-2 top-1/2 flex h-8 w-8 -translate-y-1/2 cursor-pointer items-center justify-center rounded-md text-[#78716C] hover:bg-[#EBE6DF] hover:text-[#1C1917] dark:text-[#A8A29E] dark:hover:bg-[#2A2621] dark:hover:text-[#F3EFE6]"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            )}
          </div>

          {/* Surah Jump Dropdown */}
          <div className="flex items-center gap-2 shrink-0">
            <label htmlFor="surah-select" className="sr-only">
              الانتقال إلى سورة
            </label>
            <select
              id="surah-select"
              disabled={disabled || surahs.length === 0}
              value={activeSurahNumber}
              onChange={(e) => onSelectSurah(Number(e.target.value))}
              className="min-h-[42px] w-full cursor-pointer rounded-lg border border-[#E5DFD3] bg-[#FBF9F5] px-3 py-2 text-sm font-medium text-[#1C1917] focus:border-emerald-700 focus:outline-none disabled:opacity-50 md:w-56 dark:border-[#34302A] dark:bg-[#141311] dark:text-[#F3EFE6] dark:focus:border-emerald-500"
            >
              {surahs.map((surah) => (
                <option key={surah.number} value={surah.number}>
                  {formatAyahNumber(surah.number, useArabicNumerals)}.{' '}
                  {surah.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Row 2: Scope Switch, Layout Switch & Typography Controls */}
        <div className="flex flex-wrap items-center justify-between gap-2.5 border-t border-[#F0ECE4] pt-3 dark:border-[#2A2621]">
          <div className="flex flex-wrap items-center gap-2">
            {/* Scope Switch */}
            <div
              role="group"
              aria-label="نطاق العرض"
              className="inline-flex items-center gap-1 rounded-lg bg-[#F3EFE6] p-1 dark:bg-[#26231F]"
            >
              <button
                type="button"
                disabled={disabled}
                onClick={() => onChangeReadingScope('all')}
                aria-pressed={readingScope === 'all'}
                className={`min-h-[36px] cursor-pointer rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-emerald-700 ${
                  readingScope === 'all'
                    ? 'bg-white text-[#1C1917] shadow-xs dark:bg-[#141311] dark:text-[#F3EFE6]'
                    : 'text-[#57534E] hover:text-[#1C1917] dark:text-[#A8A29E] dark:hover:text-[#F3EFE6]'
                }`}
              >
                كل السور ({formatAyahNumber(surahs.length || 114, useArabicNumerals)})
              </button>
              <button
                type="button"
                disabled={disabled}
                onClick={() => onChangeReadingScope('single')}
                aria-pressed={readingScope === 'single'}
                className={`min-h-[36px] cursor-pointer rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-emerald-700 ${
                  readingScope === 'single'
                    ? 'bg-white text-[#1C1917] shadow-xs dark:bg-[#141311] dark:text-[#F3EFE6]'
                    : 'text-[#57534E] hover:text-[#1C1917] dark:text-[#A8A29E] dark:hover:text-[#F3EFE6]'
                }`}
              >
                سورة محددة
              </button>
            </div>

            {/* View Mode Segmented Control */}
            <div
              role="group"
              aria-label="نمط العرض"
              className="inline-flex items-center gap-1 rounded-lg bg-[#F3EFE6] p-1 dark:bg-[#26231F]"
            >
              <button
                type="button"
                disabled={disabled}
                onClick={() => onChangeViewMode('mushaf')}
                aria-pressed={viewMode === 'mushaf'}
                className={`min-h-[36px] cursor-pointer rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-emerald-700 ${
                  viewMode === 'mushaf'
                    ? 'bg-white text-[#1C1917] shadow-xs dark:bg-[#141311] dark:text-[#F3EFE6]'
                    : 'text-[#57534E] hover:text-[#1C1917] dark:text-[#A8A29E] dark:hover:text-[#F3EFE6]'
                }`}
              >
                نص المصحف
              </button>
              <button
                type="button"
                disabled={disabled}
                onClick={() => onChangeViewMode('verses')}
                aria-pressed={viewMode === 'verses'}
                className={`min-h-[36px] cursor-pointer rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-emerald-700 ${
                  viewMode === 'verses'
                    ? 'bg-white text-[#1C1917] shadow-xs dark:bg-[#141311] dark:text-[#F3EFE6]'
                    : 'text-[#57534E] hover:text-[#1C1917] dark:text-[#A8A29E] dark:hover:text-[#F3EFE6]'
                }`}
              >
                آية بآية
              </button>
            </div>

            {/* Font Size Control */}
            <div
              role="group"
              aria-label="حجم خط الآيات"
              className="inline-flex items-center gap-1 rounded-lg border border-[#E5DFD3] bg-[#FBF9F5] px-1.5 py-1 dark:border-[#34302A] dark:bg-[#141311]"
            >
              <button
                type="button"
                onClick={onDecreaseFont}
                disabled={fontSize <= MIN_FONT_SIZE}
                aria-label="تصغير حجم الخط"
                className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-md text-[#1C1917] transition-colors hover:bg-[#EBE6DF] disabled:cursor-not-allowed disabled:opacity-40 dark:text-[#F3EFE6] dark:hover:bg-[#2A2621]"
              >
                <Minus className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
              <span
                className="min-w-[42px] text-center text-xs font-medium tabular-nums text-[#57534E] dark:text-[#A8A29E]"
                aria-live="polite"
              >
                {fontSize}px
              </span>
              <button
                type="button"
                onClick={onIncreaseFont}
                disabled={fontSize >= MAX_FONT_SIZE}
                aria-label="تكبير حجم الخط"
                className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-md text-[#1C1917] transition-colors hover:bg-[#EBE6DF] disabled:cursor-not-allowed disabled:opacity-40 dark:text-[#F3EFE6] dark:hover:bg-[#2A2621]"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>

            <button
              type="button"
              onClick={onToggleDivineNames}
              aria-pressed={highlightDivineNames}
              className={`min-h-[40px] cursor-pointer rounded-lg border px-3 py-2 text-xs font-medium whitespace-nowrap shrink-0 transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-emerald-700 ${
                highlightDivineNames
                  ? 'border-[#FCA5A5] bg-[#FEF2F2] text-[#991B1B] dark:border-[#7F1D1D] dark:bg-[#451A1A]/50 dark:text-[#FCA5A5]'
                  : 'border-[#E5DFD3] bg-[#FBF9F5] text-[#57534E] hover:text-[#1C1917] dark:border-[#34302A] dark:bg-[#141311] dark:text-[#A8A29E]'
              }`}
            >
              تلوين أسماء الله
            </button>

            <button
              type="button"
              onClick={onToggleArabicNumerals}
              aria-pressed={useArabicNumerals}
              className={`min-h-[40px] cursor-pointer rounded-lg border px-3 py-2 text-xs font-medium whitespace-nowrap shrink-0 transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-emerald-700 ${
                useArabicNumerals
                  ? 'border-emerald-600/40 bg-emerald-50 text-emerald-900 dark:border-emerald-700/60 dark:bg-emerald-950/50 dark:text-emerald-200'
                  : 'border-[#E5DFD3] bg-[#FBF9F5] text-[#57534E] hover:text-[#1C1917] dark:border-[#34302A] dark:bg-[#141311] dark:text-[#A8A29E]'
              }`}
            >
              أرقام عربية (١٢٣)
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {searchQuery.trim() !== '' && (
              <span className="text-xs font-medium tabular-nums text-[#57534E] dark:text-[#A8A29E]">
                {searchQuery !== debouncedSearchQuery
                  ? 'جاري البحث...'
                  : `النتائج: ${formatAyahNumber(matchedSurahCount, useArabicNumerals)} سورة · ${formatAyahNumber(matchedAyahCount, useArabicNumerals)} آية`}
              </span>
            )}

            {bookmark !== null && (
              <button
                type="button"
                disabled={disabled}
                onClick={onJumpToBookmark}
                className="inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-lg border border-emerald-700/30 bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-900 whitespace-nowrap shrink-0 transition-colors hover:bg-emerald-100 focus-visible:outline-2 focus-visible:outline-emerald-700 dark:border-emerald-700/50 dark:bg-emerald-950/50 dark:text-emerald-200 dark:hover:bg-emerald-900/50"
              >
                <Bookmark
                  className="h-3.5 w-3.5 fill-current"
                  aria-hidden="true"
                />
                <span>
                  الانتقال للعلامة (سورة{' '}
                  {formatAyahNumber(bookmark.surahNumber, useArabicNumerals)} :{' '}
                  {formatAyahNumber(
                    bookmark.ayahNumberInSurah,
                    useArabicNumerals
                  )}
                  )
                </span>
              </button>
            )}

            <button
              type="button"
              disabled={disabled || surahs.length === 0}
              onClick={onCopyActiveSurah}
              className="inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-lg border border-[#D6CEBE] bg-[#FBF9F5] px-3.5 py-2 text-xs font-medium text-[#1C1917] whitespace-nowrap shrink-0 transition-colors hover:bg-[#EBE6DF] focus-visible:outline-2 focus-visible:outline-emerald-700 disabled:opacity-50 dark:border-[#3A352E] dark:bg-[#221F1B] dark:text-[#F3EFE6] dark:hover:bg-[#2C2823]"
            >
              {copiedSurah ? (
                <>
                  <Check
                    className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400"
                    aria-hidden="true"
                  />
                  <span>تم نسخ السورة</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>نسخ السورة الحالية</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
