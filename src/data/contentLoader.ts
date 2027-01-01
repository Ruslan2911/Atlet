import programsData from './programs.json';
import type {
  BlogPost,
  CalculatorWidgetType,
  KnowledgeArticle,
  KnowledgeType,
  PartnerConfig,
  Program,
} from '../types/content';
import { parseFrontmatter } from '../utils/frontmatter';
import { estimateReadTime } from '../utils/transliterate';

const blogModules = import.meta.glob<string>('../content/blog/*.md', {
  query: '?raw',
  import: 'default',
  eager: true,
});

const knowledgeModules = import.meta.glob<string>('../content/knowledge/*.md', {
  query: '?raw',
  import: 'default',
  eager: true,
});

function toStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value.map((item) => String(item).trim()).filter(Boolean);
}

function getSlugFromPath(filePath: string): string {
  const fileName = filePath.split('/').pop() || '';
  return fileName.replace(/\.md$/i, '');
}

function parseSponsor(raw: unknown): PartnerConfig | undefined {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return undefined;
  const obj = raw as Record<string, unknown>;
  const partnerName = String(obj.partnerName || '').trim();
  const url = String(obj.url || '').trim();
  if (!partnerName || !url) return undefined;
  return {
    partnerName,
    description: String(obj.description || '').trim(),
    promoCode: obj.promoCode ? String(obj.promoCode).trim() : undefined,
    url,
    label: obj.label ? String(obj.label).trim() : 'Партнерський матеріал',
  };
}

export const programs: Program[] = (programsData as Program[]).map((item) => ({
  ...item,
}));

export const blogPosts: BlogPost[] = Object.entries(blogModules)
  .map(([filePath, raw]) => {
    const { data, content } = parseFrontmatter(raw);
    const slug = String(data.slug || getSlugFromPath(filePath)).trim();
    const widgetRaw = String(data.widget || 'none').trim() as CalculatorWidgetType;
    const validWidgets: CalculatorWidgetType[] = ['none', 'kbju', '1rm', 'split'];

    return {
      slug,
      title: String(data.title || slug),
      date: String(data.date || '2026-01-01'),
      category: String(data.category || 'Наука'),
      tags: toStringArray(data.tags),
      readTime: String(data.readTime || estimateReadTime(content)),
      excerpt: String(data.excerpt || ''),
      cover: String(data.cover || ''),
      body: content,
      relatedSlugs: toStringArray(data.relatedSlugs),
      widget: validWidgets.includes(widgetRaw) ? widgetRaw : 'none',
      sponsor: parseSponsor(data.sponsor),
    };
  })
  .sort((a, b) => (a.date < b.date ? 1 : -1));

const KNOWLEDGE_LABEL_MAP: Record<KnowledgeType, string> = {
  term: 'Терміни та визначення',
  technique: 'Техніка вправ',
  mistakes: 'Типові помилки',
};

export const knowledgeArticles: KnowledgeArticle[] = Object.entries(knowledgeModules)
  .map(([filePath, raw]) => {
    const { data, content } = parseFrontmatter(raw);
    const slug = String(data.slug || getSlugFromPath(filePath)).trim();
    const typeRaw = String(data.type || 'term').trim() as KnowledgeType;
    const type: KnowledgeType =
      typeRaw === 'term' || typeRaw === 'technique' || typeRaw === 'mistakes' ? typeRaw : 'term';

    return {
      slug,
      title: String(data.title || slug),
      type,
      categoryLabel: String(data.categoryLabel || KNOWLEDGE_LABEL_MAP[type]),
      summary: String(data.summary || ''),
      cover: String(data.cover || ''),
      tags: toStringArray(data.tags),
      date: String(data.date || '2026-01-01'),
      body: content,
      muscles: toStringArray(data.muscles),
      mistakes: toStringArray(data.mistakes),
      alternatives: toStringArray(data.alternatives),
      relatedSlugs: toStringArray(data.relatedSlugs),
    };
  })
  .sort((a, b) => (a.date < b.date ? 1 : -1));

export function getProgramBySlug(slug?: string): Program | undefined {
  return programs.find((p) => p.slug === slug);
}

export function getBlogPostBySlug(slug?: string): BlogPost | undefined {
  return blogPosts.find((p) => p.slug === slug);
}

export function getKnowledgeBySlug(slug?: string): KnowledgeArticle | undefined {
  return knowledgeArticles.find((k) => k.slug === slug);
}
