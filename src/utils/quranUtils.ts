export interface TextSegment {
  text: string;
  isDivineName?: boolean;
}

export interface RawQuranAyah {
  number: number;
  text: string;
  numberInSurah: number;
}

export interface RawQuranSurah {
  number: number;
  name: string;
  englishName?: string;
  revelationType?: string;
  ayahs: RawQuranAyah[];
}

export interface QuranAyah {
  globalNumber: number;
  numberInSurah: number;
  text: string;
  normalizedText?: string;
  segments: TextSegment[];
}

export interface QuranSurah {
  number: number;
  name: string;
  normalizedName?: string;
  revelationTypeArabic: string;
  ayahs: QuranAyah[];
}

export const MIN_FONT_SIZE = 20;
export const MAX_FONT_SIZE = 44;
export const DEFAULT_FONT_SIZE = 26;

export const BISMILLAH_DISPLAY_SEGMENTS: TextSegment[] = [
  { text: 'بِسْمِ ' },
  { text: 'اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ', isDivineName: true },
];

const ARABIC_DIACRITICS_REGEX = /[\u064B-\u065F\u0670\u06D6-\u06ED\uFEFF]/g;
const EASTERN_DIGITS = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];

const D = '[\\u064B-\\u065F\\u0670]*';

// Matches leading Bismillah in Uthmani script regardless of shadda/vowel order
const LEADING_UTHMANI_BISMILLAH_REGEX = new RegExp(
  `^\\uFEFF?ب${D}س${D}م${D}\\s+[ٱا]ل${D}ل${D}ه${D}\\s+[ٱا]لر${D}ح${D}م${D}ن${D}\\s+[ٱا]لر${D}ح${D}ي${D}م${D}\\s*`
);

// Matches Divine Names in Uthmani/Imla'i script regardless of combining-mark order
const DIVINE_WORD_REGEX = new RegExp(
  `^(?:[وفبتل]${D})?(?:[ٱا]ل${D}ل${D}ه${D}|ل${D}ل${D}ه${D}|[ٱا]لر${D}ح${D}م${D}ن${D}|[ٱا]لر${D}ح${D}ي${D}م${D}|ر${D}ب${D}\\u0651${D}(?:ك${D}(?:م${D}(?:ا${D})?)?|ه${D}|ي${D}|ن${D}ا${D})?)$`
);

export function normalizeArabicText(input: string): string {
  return input
    .replace(ARABIC_DIACRITICS_REGEX, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/ـ/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export function formatAyahNumber(
  num: number,
  useArabicNumerals: boolean
): string {
  if (!useArabicNumerals) {
    return String(num);
  }
  return String(num)
    .split('')
    .map((ch) => {
      const idx = Number(ch);
      return Number.isNaN(idx) ? ch : EASTERN_DIGITS[idx];
    })
    .join('');
}

export function stripLeadingBismillah(
  surahNumber: number,
  ayahNumberInSurah: number,
  rawText: string
): string {
  const cleanedBom = rawText.replace(/^\uFEFF/, '');
  if (surahNumber === 1 || surahNumber === 9 || ayahNumberInSurah !== 1) {
    return cleanedBom;
  }
  return cleanedBom.replace(LEADING_UTHMANI_BISMILLAH_REGEX, '').trimStart();
}

export function splitDivineNameSegments(text: string): TextSegment[] {
  const tokens = text.split(/(\s+)/);
  const segments: TextSegment[] = [];

  for (const token of tokens) {
    if (!token) continue;
    const isDivineName =
      !/^\s+$/.test(token) && DIVINE_WORD_REGEX.test(token);
    const prev = segments[segments.length - 1];
    if (prev && Boolean(prev.isDivineName) === isDivineName) {
      prev.text += token;
    } else {
      segments.push({ text: token, ...(isDivineName ? { isDivineName: true } : {}) });
    }
  }

  return segments.length > 0 ? segments : [{ text }];
}

export function filterAndSortQuranSurahs(
  rawSurahs: RawQuranSurah[]
): QuranSurah[] {
  return rawSurahs
    .slice()
    .sort((a, b) => a.number - b.number)
    .map((surah) => {
      const cleanName = surah.name.replace(/^\uFEFF/, '').trim();
      return {
        number: surah.number,
        name: cleanName,
        normalizedName: normalizeArabicText(cleanName),
        revelationTypeArabic:
          surah.revelationType === 'Medinan' ? 'مدنية' : 'مكية',
        ayahs: surah.ayahs.map((ayah) => {
          const text = stripLeadingBismillah(
            surah.number,
            ayah.numberInSurah,
            ayah.text
          );
          return {
            globalNumber: ayah.number,
            numberInSurah: ayah.numberInSurah,
            text,
            normalizedText: normalizeArabicText(text),
            segments: splitDivineNameSegments(text),
          };
        }),
      };
    });
}

export function getAdjacentSurahNumber(
  surahs: QuranSurah[],
  currentNumber: number,
  direction: 'prev' | 'next'
): number | null {
  const index = surahs.findIndex((s) => s.number === currentNumber);
  if (index === -1) {
    return null;
  }
  const targetIndex = direction === 'next' ? index + 1 : index - 1;
  return surahs[targetIndex]?.number ?? null;
}

export interface SearchSurahResult {
  surah: QuranSurah;
  matchedAyahs: QuranAyah[];
  matchedBySurahMeta: boolean;
}

export function searchSurahsAndAyahs(
  surahs: QuranSurah[],
  query: string
): SearchSurahResult[] {
  const trimmed = query.trim();
  if (!trimmed) {
    return surahs.map((surah) => ({
      surah,
      matchedAyahs: surah.ayahs,
      matchedBySurahMeta: false,
    }));
  }

  const normalizedDigits = trimmed.replace(/[٠-٩]/g, (d) =>
    String(EASTERN_DIGITS.indexOf(d))
  );
  if (/^\d+$/.test(normalizedDigits)) {
    const targetNum = Number(normalizedDigits);
    const bySurahNumber = surahs.filter((s) => s.number === targetNum);
    if (bySurahNumber.length > 0) {
      return bySurahNumber.map((surah) => ({
        surah,
        matchedAyahs: surah.ayahs,
        matchedBySurahMeta: true,
      }));
    }
    return [];
  }

  const normalizedQuery = normalizeArabicText(trimmed);
  if (!normalizedQuery) {
    return [];
  }

  const results: SearchSurahResult[] = [];

  for (const surah of surahs) {
    const surahNameNorm =
      surah.normalizedName ?? normalizeArabicText(surah.name);
    const matchesName = surahNameNorm.includes(normalizedQuery);

    if (matchesName) {
      results.push({
        surah,
        matchedAyahs: surah.ayahs,
        matchedBySurahMeta: true,
      });
      continue;
    }

    const matchedAyahs = surah.ayahs.filter((ayah) =>
      (ayah.normalizedText ?? normalizeArabicText(ayah.text)).includes(
        normalizedQuery
      )
    );

    if (matchedAyahs.length > 0) {
      results.push({
        surah,
        matchedAyahs,
        matchedBySurahMeta: false,
      });
    }
  }

  return results;
}

export function clampFontSize(size: number): number {
  return Math.max(MIN_FONT_SIZE, Math.min(MAX_FONT_SIZE, size));
}

export function formatAyahForCopy(
  surahName: string,
  ayah: QuranAyah,
  useArabicNumerals = false
): string {
  return `${ayah.text} (${formatAyahNumber(
    ayah.numberInSurah,
    useArabicNumerals
  )}) — ${surahName}`;
}

export function formatSurahForCopy(
  surah: QuranSurah,
  useArabicNumerals = false
): string {
  const header = `${formatAyahNumber(surah.number, useArabicNumerals)}. ${
    surah.name
  }`;
  const bismillah =
    surah.number !== 1 && surah.number !== 9
      ? 'بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ\n\n'
      : '\n';
  const body = surah.ayahs
    .map(
      (ayah) =>
        `${ayah.text} (${formatAyahNumber(
          ayah.numberInSurah,
          useArabicNumerals
        )})`
    )
    .join(' ');
  return `${header}\n${bismillah}${body}`;
}
