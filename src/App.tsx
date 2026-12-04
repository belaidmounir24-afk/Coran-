import { useCallback, useEffect, useMemo, useState } from 'react';
import { AdminPanel } from './components/AdminPanel';
import {
  QuranReaderView,
  type SelectedQuranAyah,
} from './components/QuranReaderView';
import {
  type AyahBookmark,
  type ReadingScope,
  ReadingToolbar,
  type ViewMode,
} from './components/ReadingToolbar';
import { SurahFooter } from './components/SurahFooter';
import { TopBar } from './components/TopBar';
import { fetchCompleteQuran } from './services/quranApi';
import { debounce } from './utils/debounce';
import {
  clampFontSize,
  DEFAULT_FONT_SIZE,
  formatAyahForCopy,
  formatSurahForCopy,
  type QuranAyah,
  type QuranSurah,
  searchSurahsAndAyahs,
} from './utils/quranUtils';

const STORAGE_KEY = 'quran-complete-reader-prefs-v1';
const INITIAL_VISIBLE_SURAHS = 6;
const SURAH_BATCH_SIZE = 10;

interface ReaderPrefs {
  readingScope: ReadingScope;
  viewMode: ViewMode;
  activeSurahNumber: number;
  fontSize: number;
  darkMode: boolean;
  highlightDivineNames: boolean;
  useArabicNumerals: boolean;
  bookmark: AyahBookmark | null;
}

const DEFAULT_PREFS: ReaderPrefs = {
  readingScope: 'all',
  viewMode: 'mushaf',
  activeSurahNumber: 1,
  fontSize: DEFAULT_FONT_SIZE,
  darkMode: false,
  highlightDivineNames: true,
  useArabicNumerals: false,
  bookmark: null,
};

function loadPrefs(): ReaderPrefs {
  if (typeof window === 'undefined') {
    return DEFAULT_PREFS;
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return DEFAULT_PREFS;
    }
    const parsed = JSON.parse(raw) as Partial<ReaderPrefs>;
    const validSurah =
      typeof parsed.activeSurahNumber === 'number' &&
      parsed.activeSurahNumber >= 1 &&
      parsed.activeSurahNumber <= 114
        ? parsed.activeSurahNumber
        : 1;

    const validBookmark =
      parsed.bookmark &&
      typeof parsed.bookmark.surahNumber === 'number' &&
      parsed.bookmark.surahNumber >= 1 &&
      parsed.bookmark.surahNumber <= 114 &&
      typeof parsed.bookmark.ayahNumberInSurah === 'number'
        ? parsed.bookmark
        : null;

    return {
      readingScope: parsed.readingScope === 'single' ? 'single' : 'all',
      viewMode: parsed.viewMode === 'verses' ? 'verses' : 'mushaf',
      activeSurahNumber: validSurah,
      fontSize:
        typeof parsed.fontSize === 'number'
          ? clampFontSize(parsed.fontSize)
          : DEFAULT_FONT_SIZE,
      darkMode: Boolean(parsed.darkMode),
      highlightDivineNames:
        typeof parsed.highlightDivineNames === 'boolean'
          ? parsed.highlightDivineNames
          : true,
      useArabicNumerals: Boolean(parsed.useArabicNumerals),
      bookmark: validBookmark,
    };
  } catch {
    return DEFAULT_PREFS;
  }
}

export default function App() {
  const [prefs, setPrefs] = useState<ReaderPrefs>(() => loadPrefs());
  const [surahs, setSurahs] = useState<QuranSurah[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadToken, setReloadToken] = useState(0);

  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedSearchQuery, setDebouncedSearchQuery] = useState('');
  const [visibleAllCount, setVisibleAllCount] = useState(
    INITIAL_VISIBLE_SURAHS
  );
  const [selectedAyah, setSelectedAyah] = useState<SelectedQuranAyah | null>(
    null
  );
  const [copiedAyahKey, setCopiedAyahKey] = useState<string | null>(null);
  const [copiedSurah, setCopiedSurah] = useState(false);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', prefs.darkMode);
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
    } catch {
      // Ignore storage quota or private browsing errors
    }
  }, [prefs]);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError(null);

    fetchCompleteQuran(controller.signal)
      .then((loadedSurahs) => {
        setSurahs(loadedSurahs);
        setLoading(false);
      })
      .catch((err: unknown) => {
        if (controller.signal.aborted) {
          return;
        }
        const message =
          err instanceof Error ? err.message : 'Failed to load Quran';
        setError(message);
        setLoading(false);
      });

    return () => controller.abort();
  }, [reloadToken]);

  const performSearch = useCallback((query: string) => {
    setDebouncedSearchQuery(query);
  }, []);

  const debouncedSearch = useMemo(
    () => debounce(performSearch, 300),
    [performSearch]
  );

  useEffect(() => {
    return () => debouncedSearch.cancel();
  }, [debouncedSearch]);

  const handleSearchChange = useCallback(
    (value: string) => {
      setSearchQuery(value);
      if (value.trim() === '') {
        debouncedSearch.cancel();
        setDebouncedSearchQuery('');
      } else {
        debouncedSearch(value);
      }
    },
    [debouncedSearch]
  );

  const searchResults = useMemo(
    () => searchSurahsAndAyahs(surahs, debouncedSearchQuery),
    [surahs, debouncedSearchQuery]
  );

  const matchedAyahCount = useMemo(
    () =>
      searchResults.reduce(
        (sum, result) => sum + result.matchedAyahs.length,
        0
      ),
    [searchResults]
  );

  const activeSurah = useMemo(
    () =>
      surahs.find((s) => s.number === prefs.activeSurahNumber) ??
      surahs[0] ??
      null,
    [surahs, prefs.activeSurahNumber]
  );

  const handleLoadMoreSurahs = useCallback(() => {
    setVisibleAllCount((prev) =>
      Math.min(surahs.length, prev + SURAH_BATCH_SIZE)
    );
  }, [surahs.length]);

  const handleJumpToSurah = useCallback(
    (surahNumber: number) => {
      if (searchQuery.trim() !== '' || debouncedSearchQuery.trim() !== '') {
        debouncedSearch.cancel();
        setSearchQuery('');
        setDebouncedSearchQuery('');
      }
      setPrefs((prev) => ({ ...prev, activeSurahNumber: surahNumber }));

      const idx = surahs.findIndex((s) => s.number === surahNumber);
      if (idx !== -1) {
        setVisibleAllCount((prev) => Math.max(prev, idx + 3));
      }

      window.requestAnimationFrame(() => {
        window.requestAnimationFrame(() => {
          const el = document.getElementById(`surah-${surahNumber}`);
          if (el) {
            el.scrollIntoView({ behavior: 'smooth', block: 'start' });
          }
        });
      });
    },
    [debouncedSearch, debouncedSearchQuery, searchQuery, surahs]
  );

  const handleJumpToBookmark = useCallback(() => {
    if (!prefs.bookmark) {
      return;
    }
    const { surahNumber, ayahNumberInSurah } = prefs.bookmark;
    if (searchQuery.trim() !== '' || debouncedSearchQuery.trim() !== '') {
      debouncedSearch.cancel();
      setSearchQuery('');
      setDebouncedSearchQuery('');
    }
    setPrefs((prev) => ({ ...prev, activeSurahNumber: surahNumber }));

    const idx = surahs.findIndex((s) => s.number === surahNumber);
    if (idx !== -1) {
      setVisibleAllCount((prev) => Math.max(prev, idx + 3));
    }

    const targetSurah = surahs.find((s) => s.number === surahNumber);
    const targetAyah = targetSurah?.ayahs.find(
      (a) => a.numberInSurah === ayahNumberInSurah
    );
    if (targetSurah && targetAyah && prefs.viewMode === 'mushaf') {
      setSelectedAyah({ surah: targetSurah, ayah: targetAyah });
    }

    window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => {
        const el = document.getElementById(
          `ayah-${surahNumber}-${ayahNumberInSurah}`
        );
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
      });
    });
  }, [
    debouncedSearch,
    debouncedSearchQuery,
    prefs.bookmark,
    prefs.viewMode,
    searchQuery,
    surahs,
  ]);

  const handleToggleBookmark = (
    surahNumber: number,
    ayahNumberInSurah: number
  ) => {
    setPrefs((prev) => {
      const isSame =
        prev.bookmark?.surahNumber === surahNumber &&
        prev.bookmark?.ayahNumberInSurah === ayahNumberInSurah;
      return {
        ...prev,
        bookmark: isSame ? null : { surahNumber, ayahNumberInSurah },
      };
    });
  };

  const handleCopyAyah = async (surah: QuranSurah, ayah: QuranAyah) => {
    const text = formatAyahForCopy(surah.name, ayah, prefs.useArabicNumerals);
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      // Clipboard may be unavailable in restricted contexts
    }
    const key = `${surah.number}:${ayah.numberInSurah}`;
    setCopiedAyahKey(key);
    window.setTimeout(() => {
      setCopiedAyahKey((curr) => (curr === key ? null : curr));
    }, 1800);
  };

  const handleCopyActiveSurah = async () => {
    const activeSurah =
      surahs.find((s) => s.number === prefs.activeSurahNumber) ?? surahs[0];
    if (!activeSurah) {
      return;
    }
    const text = formatSurahForCopy(activeSurah, prefs.useArabicNumerals);
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      // Clipboard may be unavailable in restricted contexts
    }
    setCopiedSurah(true);
    window.setTimeout(() => setCopiedSurah(false), 1800);
  };

  return (
    <div id="top" dir="rtl" className="min-h-screen">
      <TopBar
        darkMode={prefs.darkMode}
        onToggleDarkMode={() =>
          setPrefs((prev) => ({ ...prev, darkMode: !prev.darkMode }))
        }
        onJumpToSurah={handleJumpToSurah}
      />

      <main className="mx-auto max-w-6xl px-4 py-6 sm:px-8 sm:py-8">
        <ReadingToolbar
          surahs={surahs}
          activeSurahNumber={prefs.activeSurahNumber}
          onSelectSurah={handleJumpToSurah}
          readingScope={prefs.readingScope}
          onChangeReadingScope={(readingScope) =>
            setPrefs((prev) => ({ ...prev, readingScope }))
          }
          viewMode={prefs.viewMode}
          onChangeViewMode={(viewMode) => {
            setPrefs((prev) => ({ ...prev, viewMode }));
            if (viewMode === 'verses') {
              setSelectedAyah(null);
            }
          }}
          fontSize={prefs.fontSize}
          onDecreaseFont={() =>
            setPrefs((prev) => ({
              ...prev,
              fontSize: clampFontSize(prev.fontSize - 2),
            }))
          }
          onIncreaseFont={() =>
            setPrefs((prev) => ({
              ...prev,
              fontSize: clampFontSize(prev.fontSize + 2),
            }))
          }
          highlightDivineNames={prefs.highlightDivineNames}
          onToggleDivineNames={() =>
            setPrefs((prev) => ({
              ...prev,
              highlightDivineNames: !prev.highlightDivineNames,
            }))
          }
          useArabicNumerals={prefs.useArabicNumerals}
          onToggleArabicNumerals={() =>
            setPrefs((prev) => ({
              ...prev,
              useArabicNumerals: !prev.useArabicNumerals,
            }))
          }
          searchQuery={searchQuery}
          debouncedSearchQuery={debouncedSearchQuery}
          onSearchChange={handleSearchChange}
          matchedSurahCount={searchResults.length}
          matchedAyahCount={matchedAyahCount}
          bookmark={prefs.bookmark}
          onJumpToBookmark={handleJumpToBookmark}
          onCopyActiveSurah={handleCopyActiveSurah}
          copiedSurah={copiedSurah}
          disabled={loading || Boolean(error)}
        />

        <QuranReaderView
          loading={loading}
          error={error}
          onRetry={() => setReloadToken((n) => n + 1)}
          allSurahs={surahs}
          searchResults={searchResults}
          readingScope={prefs.readingScope}
          viewMode={prefs.viewMode}
          activeSurahNumber={prefs.activeSurahNumber}
          visibleAllCount={visibleAllCount}
          onLoadMoreSurahs={handleLoadMoreSurahs}
          onSelectSurah={handleJumpToSurah}
          fontSize={prefs.fontSize}
          highlightDivineNames={prefs.highlightDivineNames}
          useArabicNumerals={prefs.useArabicNumerals}
          bookmark={prefs.bookmark}
          selectedAyah={selectedAyah}
          onSelectAyah={setSelectedAyah}
          onToggleBookmark={handleToggleBookmark}
          onCopyAyah={handleCopyAyah}
          copiedAyahKey={copiedAyahKey}
          searchQuery={debouncedSearchQuery}
        />

        <AdminPanel
          activeSurah={activeSurah}
          useArabicNumerals={prefs.useArabicNumerals}
        />

        <SurahFooter
          surahCount={surahs.length}
          useArabicNumerals={prefs.useArabicNumerals}
        />
      </main>
    </div>
  );
}
