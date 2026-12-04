import { Moon, Sun } from 'lucide-react';

interface TopBarProps {
  darkMode: boolean;
  onToggleDarkMode: () => void;
  onJumpToSurah: (surahNumber: number) => void;
}

const FEATURED_SURAHS = [
  { number: 1, label: 'الفاتحة' },
  { number: 2, label: 'البقرة' },
  { number: 18, label: 'الكهف' },
  { number: 55, label: 'الرحمن' },
  { number: 112, label: 'الإخلاص' },
];

export function TopBar({
  darkMode,
  onToggleDarkMode,
  onJumpToSurah,
}: TopBarProps) {
  return (
    <header className="no-print border-b border-[#E5DFD3] bg-[#FBF9F5] dark:border-[#2A2722] dark:bg-[#141311]">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-8 px-4 py-4 sm:px-8">
        <a
          href="#top"
          className="font-quran text-2xl font-bold tracking-tight text-[#1C1917] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-emerald-700 dark:text-[#F3EFE6]"
        >
          القرآن الكريم
        </a>

        <nav
          aria-label="سور مختارة"
          className="hidden lg:flex items-center gap-6 text-sm font-medium text-[#57534E] dark:text-[#A8A29E]"
        >
          {FEATURED_SURAHS.map((item) => (
            <button
              key={item.number}
              type="button"
              onClick={() => onJumpToSurah(item.number)}
              className="cursor-pointer whitespace-nowrap shrink-0 py-1 transition-colors duration-150 hover:text-[#1C1917] hover:underline hover:underline-offset-8 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-emerald-700 dark:hover:text-[#F3EFE6]"
            >
              {item.label}
            </button>
          ))}
        </nav>

        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={onToggleDarkMode}
            aria-pressed={darkMode}
            aria-label={
              darkMode
                ? 'التبديل إلى الوضع النهاري'
                : 'التبديل إلى الوضع الليلي'
            }
            className="inline-flex min-h-[40px] cursor-pointer items-center gap-2 rounded-lg border border-[#D6CEBE] bg-white px-4 py-2 text-xs font-medium text-[#1C1917] whitespace-nowrap shrink-0 transition-colors duration-150 hover:bg-[#F3EFE6] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700 dark:border-[#3A352E] dark:bg-[#221F1B] dark:text-[#F3EFE6] dark:hover:bg-[#2C2823]"
          >
            {darkMode ? (
              <>
                <Sun className="h-4 w-4 text-amber-400" aria-hidden="true" />
                <span>الوضع النهاري</span>
              </>
            ) : (
              <>
                <Moon className="h-4 w-4 text-[#44403C]" aria-hidden="true" />
                <span>الوضع الليلي</span>
              </>
            )}
          </button>
        </div>
      </div>
    </header>
  );
}
