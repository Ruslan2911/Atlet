import React, { useEffect, useRef, useState } from 'react';
import { AlertTriangle, FileJson, FileUp, X } from 'lucide-react';
import type { Program } from '../../types/content';
import {
  findDuplicateSlugs,
  parseAndNormalizeProgramsJson,
} from '../../utils/programImport';

interface ProgramImportModalProps {
  isOpen: boolean;
  existingPrograms: Program[];
  onClose: () => void;
  onConfirmImport: (payload: {
    programs: Program[];
    warnings: string[];
    mode: 'replace' | 'duplicate';
  }) => void;
}

const SAMPLE_PROGRAM_JSON = JSON.stringify(
  {
    title: 'Верх / Низ: Прогресивна гіпертрофія',
    category: 'Гіпертрофія',
    durationWeeks: '8-12',
    daysPerWeek: 4,
    level: 'Середній',
    goal: 'Набір м’язової маси та збільшення силових показників',
    equipment: 'Зал',
    summary: 'Збалансований 4-денний спліт для стабільного росту м’язів із RIR 1–2.',
    description:
      'Програма поєднує базові багатосуглобові вправи та цільову ізоляцію з частотою 2 рази на тиждень на кожну групу м’язів.',
    progressionLogic: [
      'Додавайте 2,5 кг після досягнення верхньої межі повторень у всіх робочих підходах.',
      'Кожен 8-й тиждень виконуйте плановий deload зі зменшенням об’єму на 40%.',
    ],
    weeklySplit: [
      {
        day: 'День 1 — Верх А',
        focus: 'Грудні, спина, плечі',
        exercises: [
          {
            name: 'Жим гантелей на похилій лаві',
            sets: '4',
            reps: '8–10',
            rir: '1–2',
            rest: '2.5 хв',
          },
          {
            name: 'Тяга верхнього блоку широким хватом',
            sets: '4',
            reps: '8–12',
            rir: '1–2',
            rest: '2 хв',
          },
        ],
      },
    ],
  },
  null,
  2
);

export function ProgramImportModal({
  isOpen,
  existingPrograms,
  onClose,
  onConfirmImport,
}: ProgramImportModalProps) {
  const [rawJson, setRawJson] = useState('');
  const [loadedFileName, setLoadedFileName] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pendingConflict, setPendingConflict] = useState<{
    programs: Program[];
    warnings: string[];
    duplicateSlugs: string[];
  } | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    window.setTimeout(() => textareaRef.current?.focus(), 20);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const resetAndClose = () => {
    setRawJson('');
    setLoadedFileName(null);
    setError(null);
    setPendingConflict(null);
    onClose();
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      setRawJson(text);
      setLoadedFileName(file.name);
      setError(null);
      setPendingConflict(null);
    } catch {
      setError('Не вдалося прочитати вибраний файл. Перевірте кодування UTF-8 та спробуйте ще раз.');
    } finally {
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleValidateAndImport = () => {
    setError(null);
    const result = parseAndNormalizeProgramsJson(rawJson);
    if (!result.ok) {
      setError(result.error);
      setPendingConflict(null);
      return;
    }

    const duplicateSlugs = findDuplicateSlugs(existingPrograms, result.programs);
    if (duplicateSlugs.length > 0) {
      setPendingConflict({
        programs: result.programs,
        warnings: result.warnings,
        duplicateSlugs,
      });
      return;
    }

    onConfirmImport({
      programs: result.programs,
      warnings: result.warnings,
      mode: 'replace',
    });
    resetAndClose();
  };

  const handleResolveConflict = (mode: 'replace' | 'duplicate') => {
    if (!pendingConflict) return;
    onConfirmImport({
      programs: pendingConflict.programs,
      warnings: pendingConflict.warnings,
      mode,
    });
    resetAndClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="program-import-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          resetAndClose();
        }
      }}
    >
      <div className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-[#242933] bg-[#161A20] shadow-2xl">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-[#242933] px-5 py-4">
          <div className="flex items-start gap-3">
            <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#FF5A1F]/15 text-[#FF5A1F]">
              <FileJson className="h-5 w-5" />
            </div>
            <div>
              <h2
                id="program-import-modal-title"
                className="font-display text-base font-bold text-[#F3F4F6]"
              >
                Імпорт програми з JSON
              </h2>
              <p className="mt-0.5 text-xs text-[#9CA3AF]">
                Завантажте файл <code className="font-mono text-[#D1D5DB]">.json</code> або вставте
                текст одного об’єкта <code className="font-mono text-[#D1D5DB]">{'{...}'}</code> чи
                масиву програм <code className="font-mono text-[#D1D5DB]">[...]</code>.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={resetAndClose}
            aria-label="Закрити вікно імпорту"
            className="rounded-lg p-1.5 text-[#9CA3AF] transition-colors hover:bg-[#242933] hover:text-white cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 space-y-4 overflow-y-auto p-5">
          {/* File upload bar */}
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#242933] bg-[#0E1013] p-3">
            <div className="flex flex-wrap items-center gap-2.5">
              <label className="inline-flex items-center gap-1.5 rounded-lg border border-[#2A313D] bg-[#161A20] px-3 py-1.5 text-xs font-semibold text-[#F3F4F6] transition-colors hover:border-[#FF5A1F] cursor-pointer">
                <FileUp className="h-3.5 w-3.5 text-[#FF5A1F]" />
                <span>Вибрати .json файл</span>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".json,application/json"
                  onChange={handleFileChange}
                  className="sr-only"
                />
              </label>
              {loadedFileName ? (
                <span className="text-xs text-emerald-300 font-medium">
                  Файл: <span className="font-mono">{loadedFileName}</span>
                </span>
              ) : (
                <span className="text-xs text-[#9CA3AF]">
                  або вставте JSON нижче вручну
                </span>
              )}
            </div>

            <button
              type="button"
              onClick={() => {
                setRawJson(SAMPLE_PROGRAM_JSON);
                setLoadedFileName(null);
                setError(null);
                setPendingConflict(null);
              }}
              className="text-xs font-medium text-[#FF7038] hover:text-[#FF5A1F] cursor-pointer"
            >
              Вставити приклад
            </button>
          </div>

          {/* Textarea */}
          <div>
            <label
              htmlFor="program-import-textarea"
              className="mb-1.5 block text-xs font-semibold text-[#D1D5DB]"
            >
              JSON програми або масиву програм
            </label>
            <textarea
              ref={textareaRef}
              id="program-import-textarea"
              rows={11}
              spellCheck={false}
              value={rawJson}
              onChange={(e) => {
                setRawJson(e.target.value);
                if (error) setError(null);
                if (pendingConflict) setPendingConflict(null);
              }}
              placeholder={`{\n  "title": "Назва програми",\n  "category": "Гіпертрофія",\n  "durationWeeks": 8,\n  "daysPerWeek": 4,\n  "level": "Середній",\n  "equipment": "Зал",\n  "weeklySplit": []\n}`}
              className="w-full rounded-xl border border-[#242933] bg-[#0E1013] p-3 font-mono text-xs leading-relaxed text-[#F3F4F6] placeholder-[#4B5563] focus:border-[#FF5A1F] focus:outline-none"
            />
          </div>

          {/* Syntax / Schema Error */}
          {error && (
            <div
              role="alert"
              className="rounded-xl border border-red-500/40 bg-red-500/10 px-4 py-3 text-xs leading-relaxed text-red-300"
            >
              {error}
            </div>
          )}

          {/* Duplicate Slug Confirmation */}
          {pendingConflict && (
            <div
              role="alert"
              className="space-y-3 rounded-xl border border-[#FF5A1F]/45 bg-[#FF5A1F]/10 p-4"
            >
              <div className="flex items-start gap-2.5">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#FF7038]" />
                <div className="space-y-1 text-xs">
                  <div className="font-semibold text-[#F3F4F6]">
                    {pendingConflict.duplicateSlugs.length === 1
                      ? 'Програма з таким slug уже існує в каталозі:'
                      : 'Деякі програми з такими slug уже існують у каталозі:'}
                  </div>
                  <div className="flex flex-wrap gap-1.5 pt-0.5">
                    {pendingConflict.duplicateSlugs.map((slug) => (
                      <code
                        key={slug}
                        className="rounded bg-[#0E1013] px-2 py-0.5 font-mono text-[11px] text-[#FFB49A] border border-[#242933]"
                      >
                        {slug}
                      </code>
                    ))}
                  </div>
                  <p className="pt-1 text-[#D1D5DB]">
                    Оберіть дію: оновити існуючу програму новими даними чи додати як окрему копію з новим slug.
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => handleResolveConflict('replace')}
                  className="rounded-lg bg-[#FF5A1F] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#FF7038] cursor-pointer"
                >
                  Замінити існуючу
                </button>
                <button
                  type="button"
                  onClick={() => handleResolveConflict('duplicate')}
                  className="rounded-lg border border-[#2A313D] bg-[#0E1013] px-3.5 py-2 text-xs font-semibold text-[#F3F4F6] transition-colors hover:border-[#FF5A1F] cursor-pointer"
                >
                  Додати як копію
                </button>
                <button
                  type="button"
                  onClick={() => setPendingConflict(null)}
                  className="rounded-lg px-3 py-2 text-xs font-medium text-[#9CA3AF] hover:text-white cursor-pointer"
                >
                  Змінити JSON
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between gap-3 border-t border-[#242933] bg-[#12161C] px-5 py-3.5">
          <p className="text-[11px] text-[#9CA3AF] hidden sm:block">
            Після імпорту програма одразу відкриється в редакторі для додавання обкладинки.
          </p>
          <div className="flex items-center gap-2 ml-auto">
            <button
              type="button"
              onClick={resetAndClose}
              className="rounded-lg border border-[#2A313D] bg-[#0E1013] px-4 py-2 text-xs font-semibold text-[#D1D5DB] transition-colors hover:border-[#3A4352] hover:text-white cursor-pointer"
            >
              Скасувати
            </button>
            {!pendingConflict && (
              <button
                type="button"
                onClick={handleValidateAndImport}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#FF5A1F] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#FF7038] cursor-pointer"
              >
                <FileUp className="h-3.5 w-3.5" />
                <span>Імпортувати</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
