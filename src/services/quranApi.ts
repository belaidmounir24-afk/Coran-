import { filterAndSortQuranSurahs, type QuranSurah, type RawQuranSurah } from '../utils/quranUtils';

export const QURAN_API_URL =
  'https://api.alquran.cloud/v1/quran/quran-uthmani';

interface AlQuranCloudResponse {
  code?: number;
  status?: string;
  data?: {
    surahs?: RawQuranSurah[];
  };
}

export async function fetchCompleteQuran(
  signal?: AbortSignal
): Promise<QuranSurah[]> {
  const response = await fetch(QURAN_API_URL, { signal });
  if (!response.ok) {
    throw new Error(`HTTP ${response.status}`);
  }

  const payload = (await response.json()) as AlQuranCloudResponse;
  const rawSurahs = payload?.data?.surahs;
  if (!Array.isArray(rawSurahs) || rawSurahs.length === 0) {
    throw new Error('Invalid Quran API response');
  }

  return filterAndSortQuranSurahs(rawSurahs);
}
