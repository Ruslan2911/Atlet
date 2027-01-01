import type {
  BlogPost,
  CalculatorWidgetType,
  KnowledgeArticle,
  KnowledgeType,
  PartnerConfig,
} from '../types/content';
import { parseFrontmatter } from './frontmatter';
import { estimateReadTime, transliterateUkToSlug } from './transliterate';

export const KNOWLEDGE_TYPE_LABELS: Record<KnowledgeType, string> = {
  term: 'Терміни та визначення',
  technique: 'Техніка вправ',
  mistakes: 'Типові помилки',
};

export interface MarkdownImportOptions {
  fileName?: string;
  today?: string;
}

export interface BlogMarkdownImportSuccess {
  ok: true;
  hasFrontmatter: boolean;
  post: BlogPost;
}

export interface KnowledgeMarkdownImportSuccess {
  ok: true;
  hasFrontmatter: boolean;
  article: KnowledgeArticle;
}

export interface MarkdownImportError {
  ok: false;
  error: string;
}

export type BlogMarkdownImportOutcome = BlogMarkdownImportSuccess | MarkdownImportError;
export type KnowledgeMarkdownImportOutcome = KnowledgeMarkdownImportSuccess | MarkdownImportError;

function cleanBomAndLeadingLines(raw: string): string {
  return raw.replace(/^\uFEFF/, '').replace(/\r\n/g, '\n');
}

function hasYamlFrontmatterBlock(normalized: string): boolean {
  const trimmedStart = normalized.replace(/^\s*\n/, '');
  if (!/^---[ \t]*\n/.test(trimmedStart)) return false;
  const rest = trimmedStart.replace(/^---[ \t]*\n/, '');
  return /\n---[ \t]*(?:\n|$)/.test(rest);
}

function prepareForFrontmatterParser(normalized: string): string {
  const trimmedStart = normalized.replace(/^\s*\n/, '');
  return trimmedStart
    .replace(/^---[ \t]*\n/, '---\n')
    .replace(/\n---[ \t]*(\n|$)/, '\n---$1');
}

function stripInlineMarkdown(text: string): string {
  return text
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/(\*\*|__)(.*?)\1/g, '$2')
    .replace(/(\*|_)(.*?)\1/g, '$2')
    .replace(/~~(.*?)~~/g, '$1')
    .replace(/<[^>]+>/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Extracts the first `# H1` heading and removes that line from the body so the title
 * is not duplicated when rendered below the page H1.
 */
export function extractH1TitleAndBody(markdown: string): { title: string | null; body: string } {
  const lines = markdown.split('\n');
  let inCodeFence = false;

  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i];
    if (/^\s*```/.test(line)) {
      inCodeFence = !inCodeFence;
      continue;
    }
    if (inCodeFence) continue;

    const h1Match = line.match(/^\s*#\s+(.+?)\s*#*\s*$/);
    if (h1Match) {
      const title = stripInlineMarkdown(h1Match[1]);
      const remaining = [...lines.slice(0, i), ...lines.slice(i + 1)]
        .join('\n')
        .replace(/^\n+/, '')
        .trim();
      return { title: title || null, body: remaining };
    }
  }

  return { title: null, body: markdown.trim() };
}

/**
 * Extracts the first meaningful body paragraph (ignoring headings, code blocks,
 * images, tables, and thematic breaks) as a plain-text excerpt/summary.
 */
export function extractFirstMeaningfulParagraph(markdown: string, maxLength = 220): string {
  const lines = markdown.split('\n');
  let inCodeFence = false;
  const paragraphLines: string[] = [];

  for (const rawLine of lines) {
    const line = rawLine.trim();

    if (line.startsWith('```')) {
      if (paragraphLines.length > 0) break;
      inCodeFence = !inCodeFence;
      continue;
    }
    if (inCodeFence) continue;

    if (!line) {
      if (paragraphLines.length > 0) break;
      continue;
    }

    // Skip headings, horizontal rules, images, tables, and pure list markers before a paragraph
    if (
      /^#{1,6}\s+/.test(line) ||
      /^(-{3,}|\*{3,}|_{3,})$/.test(line) ||
      /^!\[.*\]\(.*\)$/.test(line) ||
      line.startsWith('|')
    ) {
      if (paragraphLines.length > 0) break;
      continue;
    }

    const cleanedLine = line.replace(/^>\s*/, '').replace(/^[-*+]\s+/, '').replace(/^\d+\.\s+/, '');
    const plain = stripInlineMarkdown(cleanedLine);
    if (!plain) continue;

    paragraphLines.push(plain);
  }

  const combined = paragraphLines.join(' ').replace(/\s+/g, ' ').trim();
  if (!combined) return '';
  if (combined.length <= maxLength) return combined;
  return `${combined.slice(0, maxLength - 1).replace(/\s+\S*$/, '').trim()}…`;
}

function cleanFileNameBase(fileName?: string): string {
  if (!fileName) return '';
  return fileName
    .replace(/\.[^.]+$/, '')
    .replace(/[_-]+/g, ' ')
    .trim();
}

function toStringList(value: unknown): string[] {
  if (Array.isArray(value)) {
    return value.map((item) => String(item ?? '').trim()).filter(Boolean);
  }
  if (typeof value === 'string') {
    return value
      .split(',')
      .map((item) => item.trim())
      .filter(Boolean);
  }
  return [];
}

function normalizeDate(raw: unknown, fallbackToday: string): string {
  const str = typeof raw === 'string' ? raw.trim() : '';
  if (/^\d{4}-\d{2}-\d{2}$/.test(str)) {
    return str;
  }
  return fallbackToday;
}

function normalizeWidget(raw: unknown): CalculatorWidgetType {
  const val = String(raw ?? '').trim().toLowerCase();
  if (val === 'kbju' || val === '1rm' || val === 'split') {
    return val;
  }
  return 'none';
}

function normalizeSponsor(raw: unknown): PartnerConfig | undefined {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return undefined;
  const rec = raw as Record<string, unknown>;
  const partnerName = String(rec.partnerName ?? '').trim();
  const url = String(rec.url ?? '').trim();
  if (!partnerName && !url) return undefined;
  return {
    partnerName,
    description: String(rec.description ?? '').trim(),
    promoCode: rec.promoCode ? String(rec.promoCode).trim() : undefined,
    url,
    label: rec.label ? String(rec.label).trim() : 'Партнерський матеріал',
  };
}

function normalizeKnowledgeType(raw: unknown): KnowledgeType {
  const val = String(raw ?? '').trim().toLowerCase();
  if (val === 'term' || val.includes('термін')) return 'term';
  if (val === 'mistakes' || val.includes('помил')) return 'mistakes';
  if (val === 'technique' || val.includes('технік')) return 'technique';
  return 'technique';
}

export function suggestUniqueSlug(baseSlug: string, existingSlugs: string[]): string {
  const cleanBase = transliterateUkToSlug(baseSlug) || 'material';
  const used = new Set(existingSlugs.map((s) => s.trim().toLowerCase()));
  if (!used.has(cleanBase.toLowerCase())) return cleanBase;
  let counter = 2;
  while (used.has(`${cleanBase}-${counter}`.toLowerCase())) {
    counter += 1;
  }
  return `${cleanBase}-${counter}`;
}

export function parseBlogMarkdownImport(
  rawText: string,
  options: MarkdownImportOptions = {}
): BlogMarkdownImportOutcome {
  const normalized = cleanBomAndLeadingLines(rawText);
  if (!normalized.trim()) {
    return {
      ok: false,
      error: 'Вставте Markdown-текст або виберіть непорожній .md / .txt файл.',
    };
  }

  const today = options.today || new Date().toISOString().slice(0, 10);
  const fileBase = cleanFileNameBase(options.fileName);
  const hasFm = hasYamlFrontmatterBlock(normalized);

  if (hasFm) {
    const { data, content } = parseFrontmatter(prepareForFrontmatterParser(normalized));
    let body = content;
    let title = typeof data.title === 'string' ? data.title.trim() : '';

    if (!title) {
      const extracted = extractH1TitleAndBody(body);
      if (extracted.title) {
        title = extracted.title;
        body = extracted.body;
      }
    }

    const finalTitle = title || fileBase || 'Нова стаття';
    const rawSlug = typeof data.slug === 'string' ? data.slug.trim() : '';
    const finalSlug =
      transliterateUkToSlug(rawSlug || finalTitle || fileBase) || 'nova-stattya';
    const excerpt =
      (typeof data.excerpt === 'string' && data.excerpt.trim()) ||
      (typeof data.description === 'string' && data.description.trim()) ||
      extractFirstMeaningfulParagraph(body);
    const readTime =
      (typeof data.readTime === 'string' && data.readTime.trim()) || estimateReadTime(body);

    return {
      ok: true,
      hasFrontmatter: true,
      post: {
        slug: finalSlug,
        title: finalTitle,
        date: normalizeDate(data.date, today),
        category:
          (typeof data.category === 'string' && data.category.trim()) || 'Харчування',
        tags: toStringList(data.tags),
        readTime,
        excerpt,
        cover: typeof data.cover === 'string' ? data.cover.trim() : '',
        body,
        relatedSlugs: toStringList(data.relatedSlugs),
        widget: normalizeWidget(data.widget),
        sponsor: normalizeSponsor(data.sponsor),
      },
    };
  }

  // Case 2: Plain Markdown without YAML frontmatter
  const { title: h1Title, body } = extractH1TitleAndBody(normalized);
  const finalTitle = h1Title || fileBase || 'Нова стаття';
  const finalSlug = transliterateUkToSlug(finalTitle || fileBase) || 'nova-stattya';
  const excerpt = extractFirstMeaningfulParagraph(body);

  return {
    ok: true,
    hasFrontmatter: false,
    post: {
      slug: finalSlug,
      title: finalTitle,
      date: today,
      category: 'Харчування',
      tags: [],
      readTime: estimateReadTime(body),
      excerpt,
      cover: '',
      body,
      relatedSlugs: [],
      widget: 'none',
      sponsor: undefined,
    },
  };
}

export function parseKnowledgeMarkdownImport(
  rawText: string,
  options: MarkdownImportOptions = {}
): KnowledgeMarkdownImportOutcome {
  const normalized = cleanBomAndLeadingLines(rawText);
  if (!normalized.trim()) {
    return {
      ok: false,
      error: 'Вставте Markdown-текст або виберіть непорожній .md / .txt файл.',
    };
  }

  const today = options.today || new Date().toISOString().slice(0, 10);
  const fileBase = cleanFileNameBase(options.fileName);
  const hasFm = hasYamlFrontmatterBlock(normalized);

  if (hasFm) {
    const { data, content } = parseFrontmatter(prepareForFrontmatterParser(normalized));
    let body = content;
    let title = typeof data.title === 'string' ? data.title.trim() : '';

    if (!title) {
      const extracted = extractH1TitleAndBody(body);
      if (extracted.title) {
        title = extracted.title;
        body = extracted.body;
      }
    }

    const finalTitle = title || fileBase || 'Новий матеріал';
    const rawSlug = typeof data.slug === 'string' ? data.slug.trim() : '';
    const finalSlug =
      transliterateUkToSlug(rawSlug || finalTitle || fileBase) || 'novyy-material';
    const type = normalizeKnowledgeType(data.type ?? data.categoryLabel);
    const categoryLabel =
      (typeof data.categoryLabel === 'string' && data.categoryLabel.trim()) ||
      KNOWLEDGE_TYPE_LABELS[type];
    const summary =
      (typeof data.summary === 'string' && data.summary.trim()) ||
      (typeof data.excerpt === 'string' && data.excerpt.trim()) ||
      extractFirstMeaningfulParagraph(body);

    return {
      ok: true,
      hasFrontmatter: true,
      article: {
        slug: finalSlug,
        title: finalTitle,
        type,
        categoryLabel,
        summary,
        cover: typeof data.cover === 'string' ? data.cover.trim() : '',
        tags: toStringList(data.tags),
        date: normalizeDate(data.date, today),
        body,
        muscles: toStringList(data.muscles),
        mistakes: toStringList(data.mistakes),
        alternatives: toStringList(data.alternatives),
        relatedSlugs: toStringList(data.relatedSlugs),
      },
    };
  }

  // Case 2: Plain Markdown without YAML frontmatter
  const { title: h1Title, body } = extractH1TitleAndBody(normalized);
  const finalTitle = h1Title || fileBase || 'Новий матеріал';
  const finalSlug = transliterateUkToSlug(finalTitle || fileBase) || 'novyy-material';
  const summary = extractFirstMeaningfulParagraph(body);

  return {
    ok: true,
    hasFrontmatter: false,
    article: {
      slug: finalSlug,
      title: finalTitle,
      type: 'technique',
      categoryLabel: KNOWLEDGE_TYPE_LABELS.technique,
      summary,
      cover: '',
      tags: [],
      date: today,
      body,
      muscles: [],
      mistakes: [],
      alternatives: [],
      relatedSlugs: [],
    },
  };
}
