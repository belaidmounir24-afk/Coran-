import { ArrowUp } from 'lucide-react';
import { formatAyahNumber } from '../utils/quranUtils';

interface SurahFooterProps {
  surahCount: number;
  useArabicNumerals: boolean;
}

export function SurahFooter({
  surahCount,
  useArabicNumerals,
}: SurahFooterProps) {
  return (
    <footer className="no-print mx-auto mt-10 max-w-4xl border-t border-[#E5DFD3] px-2 pt-6 pb-12 text-xs text-[#57534E] dark:border-[#2A2722] dark:text-[#A8A29E]">
      <div className="flex flex-col items-center justify-between gap-4 sm:flex-row">
        <div className="flex flex-wrap items-center justify-center gap-2">
          <span>القرآن الكريم كاملاً</span>
          <span aria-hidden="true">·</span>
          <span>
            {formatAyahNumber(surahCount || 114, useArabicNumerals)} سورة
          </span>
          <span aria-hidden="true">·</span>
          <span>الرسم العثماني بالتشكيل</span>
        </div>

        <a
          href="#top"
          className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg px-3 py-1.5 font-medium text-[#1C1917] transition-colors hover:bg-[#EBE6DF] focus-visible:outline-2 focus-visible:outline-emerald-700 dark:text-[#F3EFE6] dark:hover:bg-[#26231F]"
        >
          <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
          <span>العودة إلى الأعلى</span>
        </a>
      </div>
    </footer>
  );
}
