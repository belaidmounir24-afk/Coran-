import { FilePlus2, Lock, LogOut, ShieldCheck, Trash2 } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import {
  deleteAllFiles,
  deleteSingleFile,
  fetchManagedFiles,
  getAdminStatus,
  loginAdminPasscode,
  type ManagedFileEntry,
  saveSurahManagedFile,
  setupAdminPasscode,
} from '../services/adminApi';
import {
  formatAyahNumber,
  formatSurahForCopy,
  type QuranSurah,
} from '../utils/quranUtils';

interface AdminPanelProps {
  activeSurah: QuranSurah | null;
  useArabicNumerals: boolean;
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) {
    return `${bytes} B`;
  }
  return `${(bytes / 1024).toFixed(1)} KB`;
}

export function AdminPanel({
  activeSurah,
  useArabicNumerals,
}: AdminPanelProps) {
  // Token kept strictly in React state memory (never localStorage/sessionStorage)
  const [adminToken, setAdminToken] = useState<string | null>(null);
  const [configured, setConfigured] = useState<boolean | null>(null);
  const [passcodeInput, setPasscodeInput] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [authBusy, setAuthBusy] = useState(false);

  const [files, setFiles] = useState<ManagedFileEntry[]>([]);
  const [filesLoading, setFilesLoading] = useState(false);
  const [actionMessage, setActionMessage] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [deletingAll, setDeletingAll] = useState(false);

  const loadStatusAndFiles = useCallback(async (token: string | null) => {
    try {
      const status = await getAdminStatus(token);
      setConfigured(status.configured);
      if (token && status.authenticated) {
        setFilesLoading(true);
        const loaded = await fetchManagedFiles(token);
        setFiles(loaded);
        setFilesLoading(false);
      } else if (token && !status.authenticated) {
        setAdminToken(null);
      }
    } catch {
      setConfigured(true);
      setFilesLoading(false);
    }
  }, []);

  useEffect(() => {
    loadStatusAndFiles(adminToken);
  }, [adminToken, loadStatusAndFiles]);

  useEffect(() => {
    if (!confirmOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !deletingAll) {
        setConfirmOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [confirmOpen, deletingAll]);

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = passcodeInput.trim();
    if (trimmed.length === 0) {
      setAuthError('يرجى إدخال رمز الإدارة');
      return;
    }

    setAuthBusy(true);
    setAuthError(null);
    setActionMessage(null);
    setActionError(null);

    try {
      const token =
        configured === false
          ? await setupAdminPasscode(trimmed)
          : await loginAdminPasscode(trimmed);
      setAdminToken(token);
      setConfigured(true);
      setPasscodeInput('');
    } catch (err: unknown) {
      setAuthError(
        err instanceof Error ? err.message : 'تعذّر التحقق من رمز الإدارة'
      );
    } finally {
      setAuthBusy(false);
    }
  };

  const handleSaveCurrentSurah = async () => {
    if (!adminToken || !activeSurah) return;
    setActionError(null);
    setActionMessage(null);
    const filename = `surah-${activeSurah.number}.txt`;
    const content = formatSurahForCopy(activeSurah, useArabicNumerals);
    try {
      await saveSurahManagedFile(adminToken, filename, content);
      const updated = await fetchManagedFiles(adminToken);
      setFiles(updated);
      setActionMessage(`تم حفظ ملف السورة: ${filename}`);
    } catch (err: unknown) {
      setActionError(
        err instanceof Error ? err.message : 'تعذّر حفظ الملف'
      );
    }
  };

  const handleDeleteOne = async (filename: string) => {
    if (!adminToken) return;
    setActionError(null);
    setActionMessage(null);
    try {
      await deleteSingleFile(adminToken, filename);
      setFiles((prev) => prev.filter((f) => f.name !== filename));
      setActionMessage(`تم حذف الملف: ${filename}`);
    } catch (err: unknown) {
      setActionError(
        err instanceof Error ? err.message : 'تعذّر حذف الملف'
      );
    }
  };

  const handleConfirmDeleteAll = async () => {
    if (!adminToken) return;
    setDeletingAll(true);
    setActionError(null);
    setActionMessage(null);
    try {
      const count = await deleteAllFiles(adminToken);
      setFiles([]);
      setConfirmOpen(false);
      setActionMessage(`تم حذف جميع الملفات (${count}) بنجاح.`);
    } catch (err: unknown) {
      setActionError(
        err instanceof Error ? err.message : 'تعذّر حذف الملفات'
      );
      setConfirmOpen(false);
    } finally {
      setDeletingAll(false);
    }
  };

  return (
    <section
      aria-labelledby="admin-section-heading"
      className="no-print mx-auto mt-8 max-w-4xl rounded-xl border border-[#E5DFD3] bg-white px-5 py-6 sm:px-8 dark:border-[#2E2A24] dark:bg-[#1C1A17]"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#EFEAE0] pb-4 dark:border-[#2A2621]">
        <div>
          <h2
            id="admin-section-heading"
            className="text-base font-semibold text-[#1C1917] dark:text-[#F3EFE6]"
          >
            الإدارة وإدارة الملفات
          </h2>
          <p className="mt-1 text-xs text-[#57534E] dark:text-[#A8A29E]">
            حفظ ملفات السور أو حذف جميع الملفات المحفوظة على الخادم
          </p>
        </div>

        {adminToken && (
          <div className="flex items-center gap-3">
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700 dark:text-emerald-400">
              <ShieldCheck className="h-4 w-4" aria-hidden="true" />
              <span>جلسة الإدارة نشطة</span>
            </span>
            <button
              type="button"
              onClick={() => {
                setAdminToken(null);
                setFiles([]);
                setActionMessage(null);
                setActionError(null);
              }}
              className="inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-lg border border-[#D6CEBE] bg-[#FBF9F5] px-3 py-1.5 text-xs font-medium text-[#1C1917] transition-colors hover:bg-[#EBE6DF] dark:border-[#3A352E] dark:bg-[#221F1B] dark:text-[#F3EFE6] dark:hover:bg-[#2C2823]"
            >
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              <span>قفل الإدارة</span>
            </button>
          </div>
        )}
      </div>

      {/* Unauthenticated / First-Run Setup or Login */}
      {!adminToken ? (
        configured === null ? (
          <p className="mt-5 text-xs text-[#78716C] dark:text-[#A8A29E]">
            جاري التحقق من حالة الإدارة...
          </p>
        ) : (
        <form onSubmit={handleAuthSubmit} className="mt-5 max-w-md space-y-3">
          <div className="flex items-center gap-2 text-xs font-medium text-[#57534E] dark:text-[#A8A29E]">
            <Lock className="h-3.5 w-3.5" aria-hidden="true" />
            <span>
              {configured === false
                ? 'الإعداد الأولي: أنشئ رمز الإدارة للتحكم بالملفات (6 أحرف على الأقل)'
                : 'أدخل رمز الإدارة لعرض الملفات وإدارتها'}
            </span>
          </div>

          <div className="flex flex-col gap-2 sm:flex-row">
            <label htmlFor="admin-passcode" className="sr-only">
              رمز الإدارة
            </label>
            <input
              id="admin-passcode"
              type="password"
              value={passcodeInput}
              onChange={(e) => setPasscodeInput(e.target.value)}
              placeholder={
                configured === false
                  ? 'أنشئ رمزاً جديداً (6 أحرف+)'
                  : 'أدخل رمز الإدارة...'
              }
              autoComplete="current-password"
              className="input-field min-h-[42px] flex-1 rounded-lg border border-[#E5DFD3] bg-[#FBF9F5] px-3.5 text-sm text-[#1C1917] placeholder:text-[#78716C] focus:border-emerald-700 focus:outline-none dark:border-[#34302A] dark:bg-[#141311] dark:text-[#F3EFE6] dark:placeholder:text-[#8A837C]"
            />
            <button
              type="submit"
              disabled={authBusy}
              className="min-h-[42px] cursor-pointer rounded-lg bg-[#1F2937] px-5 py-2 text-xs font-medium text-white whitespace-nowrap shrink-0 transition-colors hover:bg-[#111827] disabled:opacity-50 dark:bg-[#F3EFE6] dark:text-[#141311] dark:hover:bg-white"
            >
              {authBusy
                ? 'جاري التحقق...'
                : configured === false
                  ? 'حفظ الرمز وفتح الإدارة'
                  : 'دخول الإدارة'}
            </button>
          </div>

          {authError && (
            <p
              role="alert"
              className="text-xs font-medium text-[#B91C1C] dark:text-red-400"
            >
              {authError}
            </p>
          )}
        </form>
        )
      ) : (
        <div className="mt-5 space-y-4">
          {/* Admin Action Toolbar */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="text-xs font-medium tabular-nums text-[#57534E] dark:text-[#A8A29E]">
              الملفات المحفوظة:{' '}
              {formatAyahNumber(files.length, useArabicNumerals)}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {activeSurah && (
                <button
                  type="button"
                  onClick={handleSaveCurrentSurah}
                  className="inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-lg border border-[#D6CEBE] bg-[#FBF9F5] px-3.5 py-2 text-xs font-medium text-[#1C1917] whitespace-nowrap shrink-0 transition-colors hover:bg-[#EBE6DF] dark:border-[#3A352E] dark:bg-[#221F1B] dark:text-[#F3EFE6] dark:hover:bg-[#2C2823]"
                >
                  <FilePlus2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>حفظ السورة الحالية كملف</span>
                </button>
              )}

              <button
                type="button"
                disabled={files.length === 0 || filesLoading}
                onClick={() => setConfirmOpen(true)}
                className="inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-lg bg-[#D9534F] px-4 py-2 text-xs font-medium text-white whitespace-nowrap shrink-0 transition-colors hover:bg-[#C9302C] disabled:cursor-not-allowed disabled:opacity-45"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>حذف جميع الملفات</span>
              </button>
            </div>
          </div>

          {actionMessage && (
            <p
              role="status"
              className="text-xs font-medium text-emerald-700 dark:text-emerald-400"
            >
              {actionMessage}
            </p>
          )}
          {actionError && (
            <p
              role="alert"
              className="text-xs font-medium text-[#B91C1C] dark:text-red-400"
            >
              {actionError}
            </p>
          )}

          {/* File List */}
          {filesLoading ? (
            <p className="py-4 text-xs text-[#78716C] dark:text-[#A8A29E]">
              جاري تحميل قائمة الملفات...
            </p>
          ) : files.length === 0 ? (
            <div className="border-t border-[#EFEAE0] py-6 text-center text-xs text-[#78716C] dark:border-[#2A2621] dark:text-[#A8A29E]">
              لا توجد ملفات محفوظة حالياً في مجلد الإدارة.
            </div>
          ) : (
            <ul className="divide-y divide-[#EFEAE0] border-t border-[#EFEAE0] dark:divide-[#2A2621] dark:border-[#2A2621]">
              {files.map((file) => (
                <li
                  key={file.name}
                  className="flex items-center justify-between gap-3 py-3 text-xs"
                >
                  <div className="flex min-w-0 flex-wrap items-center gap-2">
                    <span
                      dir="ltr"
                      className="truncate font-mono font-medium text-[#1C1917] dark:text-[#F3EFE6]"
                    >
                      {file.name}
                    </span>
                    <span aria-hidden="true" className="text-[#A8A29E]">
                      ·
                    </span>
                    <span className="tabular-nums text-[#78716C] dark:text-[#A8A29E]">
                      {formatBytes(file.sizeBytes)}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleDeleteOne(file.name)}
                    aria-label={`حذف الملف ${file.name}`}
                    className="inline-flex min-h-[36px] cursor-pointer items-center gap-1 rounded-md border border-[#E5DFD3] bg-[#FBF9F5] px-2.5 py-1 text-xs font-medium text-[#991B1B] transition-colors hover:bg-[#FEF2F2] dark:border-[#34302A] dark:bg-[#141311] dark:text-red-400 dark:hover:bg-[#451A1A]/40"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>حذف</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {/* In-App Confirmation Dialog (replaces window.confirm / window.alert) */}
      {confirmOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          onClick={() => {
            if (!deletingAll) setConfirmOpen(false);
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="confirm-delete-title"
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-xl border border-[#E5DFD3] bg-white p-6 shadow-lg dark:border-[#34302A] dark:bg-[#1C1A17]"
          >
            <h3
              id="confirm-delete-title"
              className="text-base font-semibold text-[#1C1917] dark:text-[#F3EFE6]"
            >
              تأكيد حذف جميع الملفات
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-[#57534E] dark:text-[#A8A29E]">
              هل أنت متأكد من حذف جميع الملفات المحفوظة في مجلد الإدارة (
              {formatAyahNumber(files.length, useArabicNumerals)} ملف)؟ لا يمكن
              التراجع عن هذا الإجراء.
            </p>

            <div className="mt-5 flex items-center justify-end gap-2">
              <button
                type="button"
                disabled={deletingAll}
                onClick={() => setConfirmOpen(false)}
                className="min-h-[40px] cursor-pointer rounded-lg border border-[#D6CEBE] bg-[#FBF9F5] px-4 py-2 text-xs font-medium text-[#1C1917] transition-colors hover:bg-[#EBE6DF] dark:border-[#3A352E] dark:bg-[#221F1B] dark:text-[#F3EFE6] dark:hover:bg-[#2C2823]"
              >
                إلغاء
              </button>
              <button
                type="button"
                disabled={deletingAll}
                onClick={handleConfirmDeleteAll}
                className="min-h-[40px] cursor-pointer rounded-lg bg-[#D9534F] px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-[#C9302C] disabled:opacity-50"
              >
                {deletingAll ? 'جاري الحذف...' : 'تأكيد الحذف'}
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
