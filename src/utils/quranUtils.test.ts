import test from 'node:test';
import assert from 'node:assert/strict';
import {
  clampFontSize,
  filterAndSortQuranSurahs,
  formatAyahForCopy,
  formatAyahNumber,
  formatSurahForCopy,
  getAdjacentSurahNumber,
  MAX_FONT_SIZE,
  MIN_FONT_SIZE,
  normalizeArabicText,
  type RawQuranSurah,
  searchSurahsAndAyahs,
  splitDivineNameSegments,
  stripLeadingBismillah,
} from './quranUtils';

const SAMPLE_RAW_SURAHS: RawQuranSurah[] = [
  {
    number: 114,
    name: 'سُورَةُ النَّاسِ',
    revelationType: 'Meccan',
    ayahs: [
      {
        number: 6231,
        numberInSurah: 1,
        text: 'بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ قُلْ أَعُوذُ بِرَبِّ ٱلنَّاسِ',
      },
    ],
  },
  {
    number: 55,
    name: 'سُورَةُ الرَّحْمَٰن',
    revelationType: 'Medinan',
    ayahs: [
      {
        number: 4902,
        numberInSurah: 1,
        text: 'بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ ٱلرَّحْمَٰنُ',
      },
    ],
  },
  {
    number: 54,
    name: 'سُورَةُ القَمَرِ',
    revelationType: 'Meccan',
    ayahs: [
      {
        number: 4847,
        numberInSurah: 1,
        text: 'بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ ٱقْتَرَبَتِ ٱلسَّاعَةُ وَٱنشَقَّ ٱلْقَمَرُ',
      },
    ],
  },
  {
    number: 56,
    name: 'سُورَةُ الوَاقِعَةِ',
    revelationType: 'Meccan',
    ayahs: [
      {
        number: 4980,
        numberInSurah: 1,
        text: 'بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ إِذَا وَقَعَتِ ٱلْوَاقِعَةُ',
      },
    ],
  },
  {
    number: 9,
    name: 'سُورَةُ التَّوْبَةِ',
    revelationType: 'Medinan',
    ayahs: [
      {
        number: 1236,
        numberInSurah: 1,
        text: 'بَرَاءَةٌ مِّنَ ٱللَّهِ وَرَسُولِهِ',
      },
    ],
  },
  {
    number: 1,
    name: 'سُورَةُ ٱلْفَاتِحَةِ',
    revelationType: 'Meccan',
    ayahs: [
      {
        number: 1,
        numberInSurah: 1,
        text: '\uFEFFبِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ',
      },
      {
        number: 2,
        numberInSurah: 2,
        text: 'ٱلْحَمْدُ لِلَّهِ رَبِّ ٱلْعَٰلَمِينَ',
      },
    ],
  },
];

test('filterAndSortQuranSurahs includes Surah 55 and sorts ascending', () => {
  const surahs = filterAndSortQuranSurahs(SAMPLE_RAW_SURAHS);
  assert.deepEqual(
    surahs.map((s) => s.number),
    [1, 9, 54, 55, 56, 114]
  );
  const rahman = surahs.find((s) => s.number === 55);
  assert.ok(rahman);
  assert.equal(rahman.ayahs[0].text, 'ٱلرَّحْمَٰنُ');
});

test('stripLeadingBismillah removes duplicate Bismillah on Surahs 2..114 (except 9) while keeping Surah 1 intact', () => {
  assert.equal(
    stripLeadingBismillah(
      1,
      1,
      '\uFEFFبِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ'
    ),
    'بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ'
  );
  assert.equal(
    stripLeadingBismillah(
      114,
      1,
      'بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ قُلْ أَعُوذُ بِرَبِّ ٱلنَّاسِ'
    ),
    'قُلْ أَعُوذُ بِرَبِّ ٱلنَّاسِ'
  );
  // Real api.alquran.cloud shadda+fatha combining order (\u0651\u064E)
  assert.equal(
    stripLeadingBismillah(
      56,
      1,
      'بِسْمِ ٱلل\u0651\u064Eهِ ٱلر\u0651\u064Eحْمَٰنِ ٱلر\u0651\u064Eحِيمِ إِذَا وَقَعَتِ ٱلْوَاقِعَةُ'
    ),
    'إِذَا وَقَعَتِ ٱلْوَاقِعَةُ'
  );
  assert.equal(
    stripLeadingBismillah(9, 1, 'بَرَاءَةٌ مِّنَ ٱللَّهِ وَرَسُولِهِ'),
    'بَرَاءَةٌ مِّنَ ٱللَّهِ وَرَسُولِهِ'
  );
});

test('splitDivineNameSegments highlights Divine Names and reconstructs exact original text', () => {
  const input = 'ٱلْحَمْدُ لِل\u0651\u064Eهِ رَب\u0651\u0650 ٱلْعَٰلَمِينَ وَرَبُّكَ رَبِّكُمَا ٱلر\u0651\u064Eحِيمُ';
  const segments = splitDivineNameSegments(input);
  assert.equal(
    segments.map((s) => s.text).join(''),
    input
  );
  const highlighted = segments.filter((s) => s.isDivineName).map((s) => s.text);
  assert.deepEqual(highlighted, ['لِل\u0651\u064Eهِ', 'رَب\u0651\u0650', 'وَرَبُّكَ', 'رَبِّكُمَا', 'ٱلر\u0651\u064Eحِيمُ']);
});

test('getAdjacentSurahNumber navigates through Surah 55 in order', () => {
  const surahs = filterAndSortQuranSurahs(SAMPLE_RAW_SURAHS);
  assert.equal(getAdjacentSurahNumber(surahs, 54, 'next'), 55);
  assert.equal(getAdjacentSurahNumber(surahs, 55, 'next'), 56);
  assert.equal(getAdjacentSurahNumber(surahs, 56, 'prev'), 55);
  assert.equal(getAdjacentSurahNumber(surahs, 55, 'prev'), 54);
  assert.equal(getAdjacentSurahNumber(surahs, 1, 'prev'), null);
  assert.equal(getAdjacentSurahNumber(surahs, 114, 'next'), null);
});

test('normalizeArabicText and searchSurahsAndAyahs match surah names, numbers, and ayahs without Tashkeel', () => {
  const surahs = filterAndSortQuranSurahs(SAMPLE_RAW_SURAHS);
  assert.equal(normalizeArabicText('سُورَةُ ٱلْفَاتِحَةِ'), 'سوره الفاتحه');

  const byName = searchSurahsAndAyahs(surahs, 'الفاتحة');
  assert.deepEqual(
    byName.map((r) => r.surah.number),
    [1]
  );

  const byNumber = searchSurahsAndAyahs(surahs, '١١٤');
  assert.deepEqual(
    byNumber.map((r) => r.surah.number),
    [114]
  );

  const rahmanNumber = searchSurahsAndAyahs(surahs, '55');
  assert.deepEqual(
    rahmanNumber.map((r) => r.surah.number),
    [55]
  );

  const byAyahText = searchSurahsAndAyahs(surahs, 'انشق القمر');
  assert.equal(byAyahText.length, 1);
  assert.equal(byAyahText[0].surah.number, 54);
  assert.equal(byAyahText[0].matchedAyahs[0].numberInSurah, 1);
});

test('formatting helpers handle Western/Arabic numerals, font bounds, and copy text', () => {
  assert.equal(formatAyahNumber(114, true), '١١٤');
  assert.equal(formatAyahNumber(114, false), '114');
  assert.equal(clampFontSize(12), MIN_FONT_SIZE);
  assert.equal(clampFontSize(99), MAX_FONT_SIZE);

  const surahs = filterAndSortQuranSurahs(SAMPLE_RAW_SURAHS);
  const anNas = surahs.find((s) => s.number === 114)!;
  const copiedAyah = formatAyahForCopy(anNas.name, anNas.ayahs[0], false);
  assert.ok(copiedAyah.includes('(1)'));
  assert.ok(copiedAyah.includes('سُورَةُ النَّاسِ'));

  const copiedSurah = formatSurahForCopy(anNas, true);
  assert.ok(copiedSurah.includes('١١٤. سُورَةُ النَّاسِ'));
  assert.ok(copiedSurah.includes('بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ'));
});
