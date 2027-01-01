import type {
  EquipmentType,
  Program,
  ProgramCategory,
  ProgramDay,
  ProgramExercise,
  ProgramLevel,
} from '../types/content';
import { transliterateUkToSlug } from './transliterate';

export interface ProgramImportResult {
  ok: true;
  programs: Program[];
  warnings: string[];
}

export interface ProgramImportError {
  ok: false;
  error: string;
}

export type ProgramImportOutcome = ProgramImportResult | ProgramImportError;

export interface MergeProgramsResult {
  merged: Program[];
  addedCount: number;
  updatedCount: number;
  firstTargetIndex: number;
  importedSlugs: string[];
}

const VALID_CATEGORIES: ProgramCategory[] = [
  'Гіпертрофія',
  'Силовий цикл',
  'Рекомпозиція',
  'Для дому',
];

const VALID_LEVELS: ProgramLevel[] = ['Початковий', 'Середній', 'Просунутий'];

function asRecord(value: unknown): Record<string, unknown> | null {
  if (typeof value === 'object' && value !== null && !Array.isArray(value)) {
    return value as Record<string, unknown>;
  }
  return null;
}

function toCleanString(value: unknown, fallback = ''): string {
  if (typeof value === 'string') return value.trim();
  if (typeof value === 'number' && Number.isFinite(value)) return String(value);
  return fallback;
}

function toStringArray(value: unknown): string[] {
  if (Array.isArray(value)) {
    return value
      .map((item) => toCleanString(item))
      .filter(Boolean);
  }
  if (typeof value === 'string') {
    return value
      .split(/\r?\n/)
      .map((s) => s.trim())
      .filter(Boolean);
  }
  return [];
}

/**
 * Parses numeric values or range strings like "8-16", "8–12 тижнів", "4 дні"
 * into a safe clamped integer so numeric inputs and UI cards never break.
 */
export function parseNumericField(
  value: unknown,
  fallback: number,
  min: number,
  max: number
): { value: number; wasNormalized: boolean } {
  if (typeof value === 'number' && Number.isFinite(value)) {
    const rounded = Math.round(value);
    const clamped = Math.min(max, Math.max(min, rounded));
    return { value: clamped, wasNormalized: clamped !== value };
  }

  if (typeof value === 'string') {
    const trimmed = value.trim();
    if (trimmed) {
      const match = trimmed.match(/\d+(?:[.,]\d+)?/);
      if (match) {
        const parsed = Number.parseFloat(match[0].replace(',', '.'));
        if (Number.isFinite(parsed) && parsed > 0) {
          const clamped = Math.min(max, Math.max(min, Math.round(parsed)));
          const exactNumeric = /^\d+$/.test(trimmed) && Number(trimmed) === clamped;
          return { value: clamped, wasNormalized: !exactNumeric };
        }
      }
    }
  }

  return { value: fallback, wasNormalized: value !== undefined && value !== null && value !== '' };
}

function normalizeCategory(raw: unknown): ProgramCategory {
  const str = toCleanString(raw);
  if (VALID_CATEGORIES.includes(str as ProgramCategory)) {
    return str as ProgramCategory;
  }
  const lower = str.toLowerCase();
  if (lower.includes('силов') || lower.includes('strength') || lower.includes('power')) {
    return 'Силовий цикл';
  }
  if (
    lower.includes('рекомп') ||
    lower.includes('суш') ||
    lower.includes('рельєф') ||
    lower.includes('recomp') ||
    lower.includes('cut')
  ) {
    return 'Рекомпозиція';
  }
  if (lower.includes('дім') || lower.includes('дом') || lower.includes('home')) {
    return 'Для дому';
  }
  return 'Гіпертрофія';
}

function normalizeLevel(raw: unknown): ProgramLevel {
  const str = toCleanString(raw);
  if (VALID_LEVELS.includes(str as ProgramLevel)) {
    return str as ProgramLevel;
  }
  const lower = str.toLowerCase();
  if (lower.includes('початк') || lower.includes('новач') || lower.includes('begin')) {
    return 'Початковий';
  }
  if (lower.includes('просун') || lower.includes('досвід') || lower.includes('adv')) {
    return 'Просунутий';
  }
  return 'Середній';
}

function normalizeEquipment(raw: unknown, category: ProgramCategory): EquipmentType {
  const str = toCleanString(raw);
  if (str === 'Зал' || str === 'Дім') return str;
  const lower = str.toLowerCase();
  if (lower.includes('дім') || lower.includes('дом') || lower.includes('home')) {
    return 'Дім';
  }
  if (!lower && category === 'Для дому') {
    return 'Дім';
  }
  return 'Зал';
}

function normalizeExercises(raw: unknown): ProgramExercise[] {
  if (!Array.isArray(raw)) return [];
  const list: ProgramExercise[] = [];
  for (const item of raw) {
    const rec = asRecord(item);
    if (!rec) continue;
    const name = toCleanString(rec.name ?? rec.exercise ?? rec.title);
    if (!name) continue;
    const notes = toCleanString(rec.notes ?? rec.comment);
    const exercise: ProgramExercise = {
      name,
      sets: toCleanString(rec.sets, '3'),
      reps: toCleanString(rec.reps, '8–12'),
      rir: toCleanString(rec.rir ?? rec.rpe, '1–2'),
      rest: toCleanString(rec.rest, '2 хв'),
    };
    if (notes) {
      exercise.notes = notes;
    }
    list.push(exercise);
  }
  return list;
}

function normalizeWeeklySplit(raw: unknown): ProgramDay[] {
  if (!Array.isArray(raw)) return [];
  const days: ProgramDay[] = [];
  raw.forEach((item, index) => {
    const rec = asRecord(item);
    if (!rec) return;
    const day = toCleanString(rec.day ?? rec.title ?? rec.name, `День ${index + 1}`);
    const focus = toCleanString(rec.focus ?? rec.subtitle ?? rec.muscleGroups, '');
    const exercises = normalizeExercises(rec.exercises);
    days.push({ day, focus, exercises });
  });
  return days;
}

function formatJsonSyntaxErrorUk(rawText: string, err: unknown): string {
  const rawMessage = err instanceof Error ? err.message : String(err);

  // Extract explicit line/column if present (modern Node/V8 format)
  const lineColMatch = rawMessage.match(/line\s+(\d+)\s+column\s+(\d+)/i);
  if (lineColMatch) {
    return `Помилка синтаксису JSON (рядок ${lineColMatch[1]}, позиція ${lineColMatch[2]}): перевірте лапки, коми та дужки. Деталі: ${rawMessage}`;
  }

  // Fallback: compute line & column from character position
  const posMatch = rawMessage.match(/position\s+(\d+)/i);
  if (posMatch) {
    const pos = Number.parseInt(posMatch[1], 10);
    if (Number.isFinite(pos) && pos >= 0) {
      const before = rawText.slice(0, pos);
      const lines = before.split('\n');
      const line = lines.length;
      const col = lines[lines.length - 1].length + 1;
      return `Помилка синтаксису JSON (рядок ${line}, позиція ${col}): перевірте лапки, коми та дужки. Деталі: ${rawMessage}`;
    }
  }

  return `Помилка синтаксису JSON: перевірте лапки, зайві коми та закриті дужки. Деталі: ${rawMessage}`;
}

export function parseAndNormalizeProgramsJson(rawText: string): ProgramImportOutcome {
  const trimmed = rawText.trim();
  if (!trimmed) {
    return {
      ok: false,
      error: 'Вставте JSON-код або виберіть .json файл із комп’ютера.',
    };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(trimmed);
  } catch (err) {
    return {
      ok: false,
      error: formatJsonSyntaxErrorUk(trimmed, err),
    };
  }

  let rawItems: unknown[];
  if (Array.isArray(parsed)) {
    if (parsed.length === 0) {
      return {
        ok: false,
        error: 'JSON-масив порожній — додайте щонайменше один об’єкт програми.',
      };
    }
    rawItems = parsed;
  } else {
    const obj = asRecord(parsed);
    if (!obj) {
      return {
        ok: false,
        error: 'Очікується JSON-об’єкт програми {...} або масив програм [...].',
      };
    }
    if (Array.isArray(obj.programs) && !obj.title && !obj.slug) {
      if (obj.programs.length === 0) {
        return {
          ok: false,
          error: 'Масив "programs" порожній — додайте щонайменше одну програму.',
        };
      }
      rawItems = obj.programs;
    } else {
      rawItems = [obj];
    }
  }

  const normalized: Program[] = [];
  const warnings: string[] = [];

  for (let i = 0; i < rawItems.length; i += 1) {
    const rec = asRecord(rawItems[i]);
    if (!rec) {
      return {
        ok: false,
        error: `Елемент #${i + 1} має бути JSON-об’єктом програми {...}.`,
      };
    }

    const title = toCleanString(rec.title ?? rec.name);
    const rawSlug = toCleanString(rec.slug);
    if (!title && !rawSlug) {
      return {
        ok: false,
        error: `Програма #${i + 1}: відсутня обов’язкова назва ("title") або ідентифікатор ("slug").`,
      };
    }

    const finalTitle = title || rawSlug;
    const finalSlug =
      transliterateUkToSlug(rawSlug || finalTitle) || `programa-${i + 1}`;

    const category = normalizeCategory(rec.category);
    const level = normalizeLevel(rec.level);
    const equipment = normalizeEquipment(rec.equipment, category);

    const rawSplit = rec.weeklySplit ?? rec.split ?? (Array.isArray(rec.days) ? rec.days : undefined);
    const weeklySplit = normalizeWeeklySplit(rawSplit);

    const rawWeeks = rec.durationWeeks ?? rec.weeks ?? rec.duration;
    const weeksParsed = parseNumericField(rawWeeks, 8, 1, 52);
    if (weeksParsed.wasNormalized && rawWeeks !== undefined) {
      warnings.push(
        `«${finalTitle}»: тривалість «${String(rawWeeks)}» нормалізовано до ${weeksParsed.value} тиж.`
      );
    }

    const rawDays =
      rec.daysPerWeek ?? (!Array.isArray(rec.days) ? rec.days : undefined) ?? rec.frequency;
    const defaultDays =
      weeklySplit.length >= 1 && weeklySplit.length <= 7 ? weeklySplit.length : 4;
    const daysParsed = parseNumericField(rawDays, defaultDays, 1, 7);
    if (daysParsed.wasNormalized && rawDays !== undefined) {
      warnings.push(
        `«${finalTitle}»: частоту «${String(rawDays)}» нормалізовано до ${daysParsed.value} дн./тижд.`
      );
    }

    const summary = toCleanString(rec.summary ?? rec.excerpt ?? rec.shortDescription);
    const description = toCleanString(rec.description, summary);
    const progressionLogic = toStringArray(rec.progressionLogic ?? rec.progression);

    normalized.push({
      slug: finalSlug,
      title: finalTitle,
      category,
      durationWeeks: weeksParsed.value,
      daysPerWeek: daysParsed.value,
      level,
      goal: toCleanString(rec.goal, 'Набір м’язової маси'),
      equipment,
      cover: toCleanString(rec.cover ?? rec.image),
      summary: summary || description.slice(0, 180),
      description: description || summary,
      progressionLogic,
      weeklySplit,
      relatedBlogSlugs: toStringArray(rec.relatedBlogSlugs),
      relatedKnowledgeSlugs: toStringArray(rec.relatedKnowledgeSlugs),
    });
  }

  return {
    ok: true,
    programs: normalized,
    warnings,
  };
}

export function findDuplicateSlugs(existing: Program[], incoming: Program[]): string[] {
  const existingSet = new Set(existing.map((p) => p.slug.trim().toLowerCase()));
  const duplicates: string[] = [];
  for (const item of incoming) {
    const key = item.slug.trim().toLowerCase();
    if (existingSet.has(key) && !duplicates.includes(item.slug)) {
      duplicates.push(item.slug);
    }
  }
  return duplicates;
}

function makeUniqueSlug(baseSlug: string, usedSlugs: Set<string>): string {
  let candidate = baseSlug;
  let counter = 2;
  while (usedSlugs.has(candidate.toLowerCase())) {
    candidate = `${baseSlug}-${counter}`;
    counter += 1;
  }
  return candidate;
}

/**
 * Merges imported programs into the existing catalog.
 * - mode 'replace': updates programs with matching slug in-place, appends new ones at the end.
 * - mode 'duplicate': preserves existing items and appends colliding imports with a unique `-2` slug.
 */
export function mergeImportedPrograms(
  existing: Program[],
  incoming: Program[],
  mode: 'replace' | 'duplicate' = 'replace'
): MergeProgramsResult {
  const merged = existing.map((item) => ({ ...item }));
  const usedSlugs = new Set(merged.map((p) => p.slug.toLowerCase()));
  let addedCount = 0;
  let updatedCount = 0;
  let firstTargetIndex = -1;
  const importedSlugs: string[] = [];

  for (const rawItem of incoming) {
    const existingIndex = merged.findIndex(
      (p) => p.slug.toLowerCase() === rawItem.slug.toLowerCase()
    );

    if (existingIndex !== -1 && mode === 'replace') {
      merged[existingIndex] = { ...rawItem };
      updatedCount += 1;
      importedSlugs.push(rawItem.slug);
      if (firstTargetIndex === -1) {
        firstTargetIndex = existingIndex;
      }
    } else if (existingIndex !== -1 && mode === 'duplicate') {
      const uniqueSlug = makeUniqueSlug(rawItem.slug, usedSlugs);
      const copy: Program = { ...rawItem, slug: uniqueSlug };
      merged.push(copy);
      usedSlugs.add(uniqueSlug.toLowerCase());
      addedCount += 1;
      importedSlugs.push(uniqueSlug);
      if (firstTargetIndex === -1) {
        firstTargetIndex = merged.length - 1;
      }
    } else {
      merged.push({ ...rawItem });
      usedSlugs.add(rawItem.slug.toLowerCase());
      addedCount += 1;
      importedSlugs.push(rawItem.slug);
      if (firstTargetIndex === -1) {
        firstTargetIndex = merged.length - 1;
      }
    }
  }

  return {
    merged,
    addedCount,
    updatedCount,
    firstTargetIndex: firstTargetIndex === -1 ? 0 : firstTargetIndex,
    importedSlugs,
  };
}
