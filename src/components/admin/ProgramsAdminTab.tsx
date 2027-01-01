import React, { useMemo, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  FileUp,
  ImagePlus,
  Plus,
  RefreshCw,
  Trash2,
  UploadCloud,
} from 'lucide-react';
import { programs as initialPrograms } from '../../data/contentLoader';
import type { EquipmentType, Program, ProgramCategory, ProgramLevel } from '../../types/content';
import { transliterateUkToSlug } from '../../utils/transliterate';
import { mergeImportedPrograms } from '../../utils/programImport';
import {
  downloadTextFile,
  githubGetFile,
  githubPutBinaryFile,
  githubPutTextFile,
  isGithubConfigured,
  readFileAsDataUrl,
  type GithubSettings,
} from '../../utils/githubApi';
import { ProgramImportModal } from './ProgramImportModal';

interface ProgramsAdminTabProps {
  githubSettings: GithubSettings;
}

function createEmptyProgram(): Program {
  return {
    slug: '',
    title: '',
    category: 'Гіпертрофія',
    durationWeeks: 8,
    daysPerWeek: 4,
    level: 'Середній',
    goal: 'Набір м’язової маси',
    equipment: 'Зал',
    cover: '',
    summary: '',
    description: '',
    progressionLogic: ['Додавайте 2,5 кг після досягнення верхньої межі повторень із RIR 1–2.'],
    weeklySplit: [
      {
        day: 'День 1 — Верх',
        focus: 'Базові жими та тяги',
        exercises: [
          { name: 'Жим гантелей на похилій лаві', sets: '4', reps: '8–10', rir: '1–2', rest: '2.5 хв' },
        ],
      },
    ],
    relatedBlogSlugs: [],
    relatedKnowledgeSlugs: [],
  };
}

export function ProgramsAdminTab({ githubSettings }: ProgramsAdminTabProps) {
  const [programsList, setProgramsList] = useState<Program[]>(initialPrograms);
  const [selectedIdx, setSelectedIdx] = useState<number>(0);
  const [splitJsonText, setSplitJsonText] = useState<string>(() =>
    JSON.stringify(initialPrograms[0]?.weeklySplit || [], null, 2)
  );
  const [pendingCoverFile, setPendingCoverFile] = useState<{ fileName: string; dataUrl: string } | null>(null);
  const [status, setStatus] = useState<{ type: 'success' | 'error' | 'info'; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  const [importModalOpen, setImportModalOpen] = useState(false);

  const canPublish = isGithubConfigured(githubSettings);
  const current = programsList[selectedIdx] || createEmptyProgram();

  const fullJsonOutput = useMemo(
    () => `${JSON.stringify(programsList, null, 2)}\n`,
    [programsList]
  );

  const selectProgram = (index: number, list = programsList) => {
    setSelectedIdx(index);
    setSplitJsonText(JSON.stringify(list[index]?.weeklySplit || [], null, 2));
    setPendingCoverFile(null);
    setStatus(null);
  };

  const updateCurrent = (patch: Partial<Program>) => {
    setProgramsList((prev) =>
      prev.map((item, idx) => (idx === selectedIdx ? { ...item, ...patch } : item))
    );
  };

  const handleAddProgram = () => {
    const next = [...programsList, createEmptyProgram()];
    setProgramsList(next);
    selectProgram(next.length - 1, next);
  };

  const handleConfirmImport = ({
    programs: incoming,
    warnings,
    mode,
  }: {
    programs: Program[];
    warnings: string[];
    mode: 'replace' | 'duplicate';
  }) => {
    const result = mergeImportedPrograms(programsList, incoming, mode);
    setProgramsList(result.merged);

    const targetIdx = result.firstTargetIndex;
    const opened = result.merged[targetIdx];
    setSelectedIdx(targetIdx);
    setSplitJsonText(JSON.stringify(opened?.weeklySplit || [], null, 2));
    setPendingCoverFile(null);

    const total = result.addedCount + result.updatedCount;
    let message: string;
    if (total === 1 && opened) {
      message =
        result.updatedCount === 1
          ? `Програму «${opened.title}» оновлено й відкрито в редакторі. Додайте або перевірте обкладинку кнопкою «Файл» і натисніть «Опублікувати programs.json у GitHub».`
          : `Програму «${opened.title}» імпортовано й відкрито в редакторі. Тепер ви можете прикріпити обкладинку кнопкою «Файл» і натиснути «Опублікувати programs.json у GitHub».`;
    } else {
      const parts: string[] = [];
      if (result.addedCount > 0) parts.push(`додано: ${result.addedCount}`);
      if (result.updatedCount > 0) parts.push(`оновлено: ${result.updatedCount}`);
      message = `Імпорт завершено (${parts.join(', ')}). Програму «${opened?.title || ''}» відкрито в редакторі — додайте обкладинку та опублікуйте зміни.`;
    }

    if (warnings.length > 0) {
      message += ` Автонормалізація: ${warnings.join(' ')}`;
    }

    setStatus({ type: 'success', text: message });
  };

  const handleRemoveProgram = (index: number) => {
    if (programsList.length <= 1) {
      setStatus({ type: 'error', text: 'У каталозі має залишитися щонайменше одна програма.' });
      return;
    }
    const next = programsList.filter((_, i) => i !== index);
    setProgramsList(next);
    selectProgram(Math.max(0, index - 1), next);
  };

  const handleApplySplitJson = (raw: string) => {
    setSplitJsonText(raw);
    try {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        updateCurrent({ weeklySplit: parsed });
        setStatus(null);
      }
    } catch {
      // Wait until JSON is valid before overwriting array
    }
  };

  const handleCoverFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await readFileAsDataUrl(file);
      const ext = file.name.split('.').pop()?.toLowerCase() || 'jpg';
      const safeName = `${transliterateUkToSlug(file.name.replace(/\.[^.]+$/, '')) || 'program'}.${ext}`;
      setPendingCoverFile({ fileName: safeName, dataUrl });
      updateCurrent({ cover: `/images/programs/${safeName}` });
      setStatus({
        type: 'info',
        text: `Обкладинка «${safeName}» готова до завантаження у public/images/programs/${safeName}.`,
      });
    } catch (err) {
      setStatus({ type: 'error', text: (err as Error).message });
    }
  };

  const handleRefreshFromGithub = async () => {
    if (!canPublish) return;
    setBusy(true);
    setStatus(null);
    try {
      const file = await githubGetFile(githubSettings, 'src/data/programs.json');
      if (!file) {
        setStatus({ type: 'error', text: 'Файл src/data/programs.json не знайдено в репозиторії.' });
        return;
      }
      const parsed = JSON.parse(file.content) as Program[];
      if (Array.isArray(parsed) && parsed.length > 0) {
        setProgramsList(parsed);
        selectProgram(0, parsed);
        setStatus({ type: 'success', text: `Оновлено з GitHub: ${parsed.length} програм.` });
      }
    } catch (err) {
      setStatus({ type: 'error', text: (err as Error).message });
    } finally {
      setBusy(false);
    }
  };

  const handlePublishGithub = async () => {
    if (!canPublish) return;
    // Validate split JSON before pushing
    try {
      const parsed = JSON.parse(splitJsonText);
      if (!Array.isArray(parsed)) throw new Error();
    } catch {
      setStatus({ type: 'error', text: 'Невалідний JSON у полі тижневого спліту. Виправте синтаксис перед публікацією.' });
      return;
    }

    setBusy(true);
    setStatus(null);
    try {
      if (pendingCoverFile) {
        await githubPutBinaryFile(
          githubSettings,
          `public/images/programs/${pendingCoverFile.fileName}`,
          pendingCoverFile.dataUrl,
          `admin: upload program cover ${pendingCoverFile.fileName}`
        );
      }

      await githubPutTextFile(
        githubSettings,
        'src/data/programs.json',
        fullJsonOutput,
        'admin: update training programs catalog'
      );

      setPendingCoverFile(null);
      setStatus({
        type: 'success',
        text: 'Опубліковано в GitHub! Сайт автоматично оновиться за ~1–2 хвилини.',
      });
    } catch (err) {
      setStatus({ type: 'error', text: (err as Error).message });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="grid gap-6 xl:grid-cols-12">
      <aside className="xl:col-span-3 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display text-sm font-bold text-[#F3F4F6]">
            Програми ({programsList.length})
          </h2>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setImportModalOpen(true)}
              className="inline-flex items-center gap-1 rounded-lg border border-[#2A313D] bg-[#161A20] px-2.5 py-1.5 text-xs font-semibold text-[#F3F4F6] transition-colors hover:border-[#FF5A1F] hover:text-white cursor-pointer"
            >
              <FileUp className="h-3.5 w-3.5 text-[#FF5A1F]" />
              <span>Імпорт JSON</span>
            </button>
            <button
              type="button"
              onClick={handleAddProgram}
              className="inline-flex items-center gap-1 rounded-lg bg-[#FF5A1F] px-2.5 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#FF7038] cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Додати</span>
            </button>
          </div>
        </div>

        {canPublish && (
          <button
            type="button"
            disabled={busy}
            onClick={handleRefreshFromGithub}
            className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-[#242933] bg-[#161A20] px-3 py-2 text-xs font-medium text-[#D1D5DB] hover:border-[#FF5A1F] hover:text-white disabled:opacity-50 cursor-pointer"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${busy ? 'animate-spin' : ''}`} />
            <span>Оновити список із GitHub</span>
          </button>
        )}

        <ul className="space-y-2">
          {programsList.map((prog, idx) => (
            <li key={`${prog.slug}-${idx}`}>
              <div
                className={`flex items-start justify-between gap-2 overflow-hidden rounded-xl border p-3 transition-colors ${
                  idx === selectedIdx
                    ? 'border-[#FF5A1F] bg-[#FF5A1F]/10'
                    : 'border-[#242933] bg-[#161A20] hover:border-[#343C4A]'
                }`}
              >
                <button
                  type="button"
                  onClick={() => selectProgram(idx)}
                  className="flex-1 min-w-0 text-left cursor-pointer"
                >
                  <div className="text-[11px] font-semibold text-[#FF7038]">{prog.category}</div>
                  <div className="mt-0.5 text-xs font-semibold text-[#F3F4F6] line-clamp-2">
                    {prog.title || 'Нова програма'}
                  </div>
                  <div className="mt-1 text-[11px] text-[#6B7280] tabular-nums">
                    {prog.durationWeeks} тиж. · {prog.daysPerWeek} дні/тижд.
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => handleRemoveProgram(idx)}
                  aria-label={`Видалити програму ${prog.title || idx + 1}`}
                  className="shrink-0 rounded-md p-1.5 text-[#9CA3AF] hover:bg-red-500/15 hover:text-red-400 cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </li>
          ))}
        </ul>
      </aside>

      <div className="xl:col-span-9 space-y-5">
        {status && (
          <div
            role="status"
            className={`rounded-xl border px-4 py-3 text-xs font-medium ${
              status.type === 'success'
                ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300'
                : status.type === 'error'
                  ? 'border-red-500/40 bg-red-500/10 text-red-300'
                  : 'border-[#FF5A1F]/40 bg-[#FF5A1F]/10 text-[#FFB49A]'
            }`}
          >
            {status.text}
          </div>
        )}

        <div className="rounded-xl border border-[#242933] bg-[#161A20] p-5 space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="prog-title" className="block text-xs font-semibold text-[#D1D5DB] mb-1.5">
                Назва програми
              </label>
              <input
                id="prog-title"
                type="text"
                value={current.title}
                onChange={(e) => {
                  const title = e.target.value;
                  updateCurrent({
                    title,
                    slug: current.slug || transliterateUkToSlug(title),
                  });
                }}
                className="w-full rounded-lg border border-[#242933] bg-[#0E1013] px-3 py-2 text-sm text-[#F3F4F6] focus:border-[#FF5A1F] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="prog-slug" className="block text-xs font-semibold text-[#D1D5DB] mb-1.5">
                Slug
              </label>
              <input
                id="prog-slug"
                type="text"
                value={current.slug}
                onChange={(e) => updateCurrent({ slug: e.target.value })}
                className="w-full rounded-lg border border-[#242933] bg-[#0E1013] px-3 py-2 font-mono text-sm text-[#F3F4F6] focus:border-[#FF5A1F] focus:outline-none"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-5">
            <div className="sm:col-span-2">
              <label htmlFor="prog-cat" className="block text-xs font-semibold text-[#D1D5DB] mb-1.5">
                Категорія
              </label>
              <select
                id="prog-cat"
                value={current.category}
                onChange={(e) => updateCurrent({ category: e.target.value as ProgramCategory })}
                className="w-full rounded-lg border border-[#242933] bg-[#0E1013] px-3 py-2 text-sm text-[#F3F4F6]"
              >
                <option value="Гіпертрофія">Гіпертрофія</option>
                <option value="Силовий цикл">Силовий цикл</option>
                <option value="Рекомпозиція">Рекомпозиція</option>
                <option value="Для дому">Для дому</option>
              </select>
            </div>
            <div>
              <label htmlFor="prog-weeks" className="block text-xs font-semibold text-[#D1D5DB] mb-1.5">
                Тижнів
              </label>
              <input
                id="prog-weeks"
                type="number"
                min={1}
                max={52}
                value={current.durationWeeks}
                onChange={(e) => updateCurrent({ durationWeeks: Number(e.target.value) || 8 })}
                className="w-full rounded-lg border border-[#242933] bg-[#0E1013] px-3 py-2 text-sm text-[#F3F4F6] tabular-nums"
              />
            </div>
            <div>
              <label htmlFor="prog-days" className="block text-xs font-semibold text-[#D1D5DB] mb-1.5">
                Днів/тижд.
              </label>
              <input
                id="prog-days"
                type="number"
                min={1}
                max={7}
                value={current.daysPerWeek}
                onChange={(e) => updateCurrent({ daysPerWeek: Number(e.target.value) || 3 })}
                className="w-full rounded-lg border border-[#242933] bg-[#0E1013] px-3 py-2 text-sm text-[#F3F4F6] tabular-nums"
              />
            </div>
            <div>
              <label htmlFor="prog-level" className="block text-xs font-semibold text-[#D1D5DB] mb-1.5">
                Рівень
              </label>
              <select
                id="prog-level"
                value={current.level}
                onChange={(e) => updateCurrent({ level: e.target.value as ProgramLevel })}
                className="w-full rounded-lg border border-[#242933] bg-[#0E1013] px-3 py-2 text-sm text-[#F3F4F6]"
              >
                <option value="Початковий">Початковий</option>
                <option value="Середній">Середній</option>
                <option value="Просунутий">Просунутий</option>
              </select>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label htmlFor="prog-eq" className="block text-xs font-semibold text-[#D1D5DB] mb-1.5">
                Обладнання
              </label>
              <select
                id="prog-eq"
                value={current.equipment}
                onChange={(e) => updateCurrent({ equipment: e.target.value as EquipmentType })}
                className="w-full rounded-lg border border-[#242933] bg-[#0E1013] px-3 py-2 text-sm text-[#F3F4F6]"
              >
                <option value="Зал">Зал</option>
                <option value="Дім">Дім</option>
              </select>
            </div>
            <div className="sm:col-span-2">
              <label htmlFor="prog-cover" className="block text-xs font-semibold text-[#D1D5DB] mb-1.5">
                Обкладинка (URL або файл)
              </label>
              <div className="flex gap-2">
                <input
                  id="prog-cover"
                  type="text"
                  value={current.cover}
                  onChange={(e) => updateCurrent({ cover: e.target.value })}
                  placeholder="/images/programs/photo.jpg"
                  className="flex-1 rounded-lg border border-[#242933] bg-[#0E1013] px-3 py-2 text-sm text-[#F3F4F6]"
                />
                <label className="inline-flex items-center gap-1.5 rounded-lg border border-[#242933] bg-[#0E1013] px-3 py-2 text-xs font-medium text-[#D1D5DB] hover:border-[#FF5A1F] cursor-pointer whitespace-nowrap shrink-0">
                  <ImagePlus className="h-4 w-4 text-[#FF5A1F]" />
                  <span>Файл</span>
                  <input type="file" accept="image/*" onChange={handleCoverFileSelect} className="sr-only" />
                </label>
              </div>
            </div>
          </div>

          <div>
            <label htmlFor="prog-goal" className="block text-xs font-semibold text-[#D1D5DB] mb-1.5">
              Головна ціль
            </label>
            <input
              id="prog-goal"
              type="text"
              value={current.goal}
              onChange={(e) => updateCurrent({ goal: e.target.value })}
              className="w-full rounded-lg border border-[#242933] bg-[#0E1013] px-3 py-2 text-sm text-[#F3F4F6]"
            />
          </div>

          <div>
            <label htmlFor="prog-summary" className="block text-xs font-semibold text-[#D1D5DB] mb-1.5">
              Короткий опис для картки
            </label>
            <textarea
              id="prog-summary"
              rows={2}
              value={current.summary}
              onChange={(e) => updateCurrent({ summary: e.target.value })}
              className="w-full rounded-lg border border-[#242933] bg-[#0E1013] px-3 py-2 text-sm text-[#F3F4F6]"
            />
          </div>

          <div>
            <label htmlFor="prog-desc" className="block text-xs font-semibold text-[#D1D5DB] mb-1.5">
              Повний опис програми
            </label>
            <textarea
              id="prog-desc"
              rows={3}
              value={current.description}
              onChange={(e) => updateCurrent({ description: e.target.value })}
              className="w-full rounded-lg border border-[#242933] bg-[#0E1013] px-3 py-2 text-sm text-[#F3F4F6]"
            />
          </div>

          <div>
            <label htmlFor="prog-progression" className="block text-xs font-semibold text-[#D1D5DB] mb-1.5">
              Логіка прогресії (кожен пункт з нового рядка)
            </label>
            <textarea
              id="prog-progression"
              rows={3}
              value={current.progressionLogic.join('\n')}
              onChange={(e) =>
                updateCurrent({
                  progressionLogic: e.target.value
                    .split('\n')
                    .map((s) => s.trim())
                    .filter(Boolean),
                })
              }
              className="w-full rounded-lg border border-[#242933] bg-[#0E1013] px-3 py-2 text-xs text-[#F3F4F6]"
            />
          </div>

          <div>
            <label htmlFor="prog-split-json" className="block text-xs font-semibold text-[#D1D5DB] mb-1.5">
              Тижневий спліт (JSON-масив днів і вправ)
            </label>
            <textarea
              id="prog-split-json"
              rows={10}
              value={splitJsonText}
              onChange={(e) => handleApplySplitJson(e.target.value)}
              className="w-full rounded-lg border border-[#242933] bg-[#0E1013] p-3 font-mono text-xs leading-relaxed text-[#F3F4F6]"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#242933] bg-[#161A20] p-4">
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => {
                downloadTextFile('programs.json', fullJsonOutput, 'application/json;charset=utf-8');
                setStatus({
                  type: 'info',
                  text: 'Файл programs.json завантажено. Замініть ним src/data/programs.json.',
                });
              }}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#2A313D] bg-[#0E1013] px-3.5 py-2 text-xs font-semibold text-[#F3F4F6] hover:border-[#FF5A1F] cursor-pointer"
            >
              <Download className="h-3.5 w-3.5 text-[#FF5A1F]" />
              <span>Завантажити .json</span>
            </button>
            <button
              type="button"
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(fullJsonOutput);
                  setCopied(true);
                  window.setTimeout(() => setCopied(false), 2000);
                } catch {
                  setStatus({ type: 'error', text: 'Не вдалося скопіювати JSON.' });
                }
              }}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#2A313D] bg-[#0E1013] px-3.5 py-2 text-xs font-semibold text-[#F3F4F6] hover:border-[#FF5A1F] cursor-pointer"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-400" />
                  <span>Скопійовано</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5 text-[#FF5A1F]" />
                  <span>Скопіювати</span>
                </>
              )}
            </button>
          </div>

          <button
            type="button"
            disabled={!canPublish || busy}
            onClick={handlePublishGithub}
            className="inline-flex items-center gap-2 rounded-lg bg-[#FF5A1F] px-5 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#FF7038] disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer"
          >
            <UploadCloud className="h-4 w-4" />
            <span>{busy ? 'Публікація...' : 'Опублікувати programs.json у GitHub'}</span>
          </button>
        </div>
      </div>

      <ProgramImportModal
        isOpen={importModalOpen}
        existingPrograms={programsList}
        onClose={() => setImportModalOpen(false)}
        onConfirmImport={handleConfirmImport}
      />
    </div>
  );
}
