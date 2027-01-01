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
import { blogPosts as initialPosts } from '../../data/contentLoader';
import type { BlogPost, CalculatorWidgetType } from '../../types/content';
import { parseFrontmatter, serializeFrontmatter } from '../../utils/frontmatter';
import { estimateReadTime, transliterateUkToSlug } from '../../utils/transliterate';
import {
  downloadTextFile,
  githubDeleteFile,
  githubGetFile,
  githubListDir,
  githubPutBinaryFile,
  githubPutTextFile,
  isGithubConfigured,
  readFileAsDataUrl,
  type GithubSettings,
} from '../../utils/githubApi';
import { MarkdownToolbarEditor } from './MarkdownToolbarEditor';
import {
  MarkdownImportModal,
  type MarkdownImportResultPayload,
} from './MarkdownImportModal';

interface BlogAdminTabProps {
  githubSettings: GithubSettings;
}

interface BlogDraft {
  originalSlug: string | null;
  title: string;
  slug: string;
  date: string;
  category: string;
  tagsText: string;
  readTime: string;
  excerpt: string;
  cover: string;
  widget: CalculatorWidgetType;
  relatedSlugsText: string;
  sponsorEnabled: boolean;
  partnerName: string;
  partnerDescription: string;
  partnerPromoCode: string;
  partnerUrl: string;
  partnerLabel: string;
  body: string;
}

function emptyDraft(): BlogDraft {
  return {
    originalSlug: null,
    title: '',
    slug: '',
    date: new Date().toISOString().slice(0, 10),
    category: 'Харчування',
    tagsText: '',
    readTime: '1 хв',
    excerpt: '',
    cover: '',
    widget: 'none',
    relatedSlugsText: '',
    sponsorEnabled: false,
    partnerName: '',
    partnerDescription: '',
    partnerPromoCode: '',
    partnerUrl: '',
    partnerLabel: 'Партнерський матеріал',
    body: '## Вступ\n\nНапишіть текст нової статті тут...',
  };
}

function postToDraft(post: BlogPost): BlogDraft {
  return {
    originalSlug: post.slug,
    title: post.title,
    slug: post.slug,
    date: post.date,
    category: post.category,
    tagsText: post.tags.join(', '),
    readTime: post.readTime,
    excerpt: post.excerpt,
    cover: post.cover,
    widget: post.widget || 'none',
    relatedSlugsText: (post.relatedSlugs || []).join(', '),
    sponsorEnabled: Boolean(post.sponsor?.partnerName),
    partnerName: post.sponsor?.partnerName || '',
    partnerDescription: post.sponsor?.description || '',
    partnerPromoCode: post.sponsor?.promoCode || '',
    partnerUrl: post.sponsor?.url || '',
    partnerLabel: post.sponsor?.label || 'Партнерський матеріал',
    body: post.body,
  };
}

export function BlogAdminTab({ githubSettings }: BlogAdminTabProps) {
  const [items, setItems] = useState<BlogPost[]>(initialPosts);
  const [draft, setDraft] = useState<BlogDraft>(() =>
    initialPosts[0] ? postToDraft(initialPosts[0]) : emptyDraft()
  );
  const [slugTouched, setSlugTouched] = useState(true);
  const [pendingCoverFile, setPendingCoverFile] = useState<{ fileName: string; dataUrl: string } | null>(null);
  const [status, setStatus] = useState<{ type: 'success' | 'error' | 'info'; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  const [importModalOpen, setImportModalOpen] = useState(false);
  const [splitSignal, setSplitSignal] = useState(0);

  const canPublish = isGithubConfigured(githubSettings);

  const generatedMarkdown = useMemo(() => {
    const tags = draft.tagsText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const relatedSlugs = draft.relatedSlugsText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    const frontmatter: Record<string, unknown> = {
      title: draft.title.trim() || 'Нова стаття',
      slug: draft.slug.trim() || transliterateUkToSlug(draft.title) || 'nova-stattya',
      date: draft.date || new Date().toISOString().slice(0, 10),
      category: draft.category.trim() || 'Наука',
      tags,
      readTime: draft.readTime || estimateReadTime(draft.body),
      excerpt: draft.excerpt.trim(),
      cover: draft.cover.trim(),
      widget: draft.widget,
      relatedSlugs,
    };

    if (draft.sponsorEnabled && draft.partnerName.trim() && draft.partnerUrl.trim()) {
      frontmatter.sponsor = {
        partnerName: draft.partnerName.trim(),
        description: draft.partnerDescription.trim(),
        promoCode: draft.partnerPromoCode.trim(),
        url: draft.partnerUrl.trim(),
        label: draft.partnerLabel.trim() || 'Партнерський матеріал',
      };
    }

    return serializeFrontmatter(frontmatter, draft.body);
  }, [draft]);

  const handleTitleChange = (title: string) => {
    setDraft((prev) => ({
      ...prev,
      title,
      slug: slugTouched ? prev.slug : transliterateUkToSlug(title),
    }));
  };

  const handleBodyChange = (body: string) => {
    setDraft((prev) => ({
      ...prev,
      body,
      readTime: estimateReadTime(body),
    }));
  };

  const handleConfirmMarkdownImport = (payload: MarkdownImportResultPayload) => {
    if (payload.kind !== 'blog') return;
    const { post, hasFrontmatter, mode, fileName } = payload;

    setItems((prev) => {
      const idx = prev.findIndex((p) => p.slug.toLowerCase() === post.slug.toLowerCase());
      if (mode === 'replace' && idx !== -1) {
        return prev.map((p, i) => (i === idx ? post : p));
      }
      return [post, ...prev];
    });

    setDraft(postToDraft(post));
    setSlugTouched(true);
    setPendingCoverFile(null);
    setSplitSignal((n) => n + 1);

    const sourceNote = fileName ? ` із файлу «${fileName}»` : '';
    const parseNote = hasFrontmatter
      ? 'Усі поля YAML frontmatter розпізнано.'
      : 'Заголовок, анотацію, slug, дату та час читання заповнено автоматично.';
    const actionNote =
      mode === 'replace'
        ? `Статтю «${post.title}» оновлено${sourceNote} та відкрито в редакторі.`
        : `Статтю «${post.title}» імпортовано${sourceNote} та відкрито в редакторі.`;

    setStatus({
      type: 'success',
      text: `${actionNote} ${parseNote} Перевірте категорію й теги, додайте обкладинку кнопкою «Файл» і натисніть «Опублікувати в GitHub».`,
    });
  };

  const handleCoverFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await readFileAsDataUrl(file);
      const ext = file.name.split('.').pop()?.toLowerCase() || 'jpg';
      const safeName = `${transliterateUkToSlug(file.name.replace(/\.[^.]+$/, '')) || 'cover'}.${ext}`;
      setPendingCoverFile({ fileName: safeName, dataUrl });
      setDraft((prev) => ({ ...prev, cover: `/images/blog/${safeName}` }));
      setStatus({
        type: 'info',
        text: `Файл «${safeName}» готовий до завантаження у public/images/blog/${safeName} під час публікації.`,
      });
    } catch (err) {
      setStatus({ type: 'error', text: (err as Error).message });
    }
  };

  const handleCopyMarkdown = async () => {
    try {
      await navigator.clipboard.writeText(generatedMarkdown);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setStatus({ type: 'error', text: 'Не вдалося скопіювати у буфер обміну.' });
    }
  };

  const handleDownloadMarkdown = () => {
    const slug = draft.slug.trim() || 'article';
    downloadTextFile(`${slug}.md`, generatedMarkdown);
    setStatus({
      type: 'info',
      text: `Файл ${slug}.md завантажено. Помістіть його у src/content/blog/${slug}.md.`,
    });
  };

  const handleRefreshFromGithub = async () => {
    if (!canPublish) return;
    setBusy(true);
    setStatus(null);
    try {
      const entries = await githubListDir(githubSettings, 'src/content/blog');
      const mdFiles = entries.filter((e) => e.type === 'file' && e.name.endsWith('.md'));
      const fetched: BlogPost[] = [];
      for (const entry of mdFiles) {
        const file = await githubGetFile(githubSettings, entry.path);
        if (!file) continue;
        const { data, content } = parseFrontmatter(file.content);
        const slug = String(data.slug || entry.name.replace(/\.md$/, ''));
        fetched.push({
          slug,
          title: String(data.title || slug),
          date: String(data.date || '2026-01-01'),
          category: String(data.category || 'Наука'),
          tags: Array.isArray(data.tags) ? data.tags.map(String) : [],
          readTime: String(data.readTime || estimateReadTime(content)),
          excerpt: String(data.excerpt || ''),
          cover: String(data.cover || ''),
          body: content,
          relatedSlugs: Array.isArray(data.relatedSlugs) ? data.relatedSlugs.map(String) : [],
          widget: (String(data.widget || 'none') as CalculatorWidgetType) || 'none',
          sponsor:
            data.sponsor && typeof data.sponsor === 'object'
              ? (data.sponsor as BlogPost['sponsor'])
              : undefined,
        });
      }
      fetched.sort((a, b) => (a.date < b.date ? 1 : -1));
      setItems(fetched);
      setStatus({ type: 'success', text: `Оновлено список із GitHub: знайдено ${fetched.length} статей.` });
    } catch (err) {
      setStatus({ type: 'error', text: (err as Error).message });
    } finally {
      setBusy(false);
    }
  };

  const handlePublishGithub = async () => {
    if (!canPublish) return;
    const slug = draft.slug.trim();
    if (!draft.title.trim() || !slug) {
      setStatus({ type: 'error', text: 'Заповніть заголовок та slug статті перед публікацією.' });
      return;
    }

    setBusy(true);
    setStatus(null);
    try {
      if (pendingCoverFile) {
        await githubPutBinaryFile(
          githubSettings,
          `public/images/blog/${pendingCoverFile.fileName}`,
          pendingCoverFile.dataUrl,
          `admin: upload blog cover ${pendingCoverFile.fileName}`
        );
      }

      await githubPutTextFile(
        githubSettings,
        `src/content/blog/${slug}.md`,
        generatedMarkdown,
        `admin: publish blog article ${slug}`
      );

      setPendingCoverFile(null);
      setDraft((prev) => ({ ...prev, originalSlug: slug }));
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

  const handleDeleteGithub = async (slug: string) => {
    if (!canPublish) return;
    setBusy(true);
    setStatus(null);
    try {
      await githubDeleteFile(
        githubSettings,
        `src/content/blog/${slug}.md`,
        `admin: delete blog article ${slug}`
      );
      setItems((prev) => prev.filter((p) => p.slug !== slug));
      if (draft.originalSlug === slug) {
        setDraft(emptyDraft());
        setSlugTouched(false);
      }
      setStatus({
        type: 'success',
        text: `Статтю «${slug}» видалено з GitHub. Сайт оновиться за ~1–2 хвилини.`,
      });
    } catch (err) {
      setStatus({ type: 'error', text: (err as Error).message });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="grid gap-6 xl:grid-cols-12">
      {/* Sidebar List */}
      <aside className="xl:col-span-3 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display text-sm font-bold text-[#F3F4F6]">
            Статті ({items.length})
          </h2>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setImportModalOpen(true)}
              className="inline-flex items-center gap-1 rounded-lg border border-[#2A313D] bg-[#161A20] px-2.5 py-1.5 text-xs font-semibold text-[#F3F4F6] transition-colors hover:border-[#FF5A1F] hover:text-white cursor-pointer"
            >
              <FileUp className="h-3.5 w-3.5 text-[#FF5A1F]" />
              <span>Імпорт .md</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setDraft(emptyDraft());
                setSlugTouched(false);
                setPendingCoverFile(null);
                setStatus(null);
              }}
              className="inline-flex items-center gap-1 rounded-lg bg-[#FF5A1F] px-2.5 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#FF7038] cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Нова</span>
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
          {items.map((post) => {
            const active = draft.originalSlug === post.slug;
            return (
              <li key={post.slug}>
                <div
                  className={`flex items-start justify-between gap-2 overflow-hidden rounded-xl border p-3 transition-colors ${
                    active
                      ? 'border-[#FF5A1F] bg-[#FF5A1F]/10'
                      : 'border-[#242933] bg-[#161A20] hover:border-[#343C4A]'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => {
                      setDraft(postToDraft(post));
                      setSlugTouched(true);
                      setPendingCoverFile(null);
                      setStatus(null);
                    }}
                    className="flex-1 min-w-0 text-left cursor-pointer"
                  >
                    <div className="text-[11px] font-semibold text-[#FF7038]">
                      {post.category} · {post.readTime}
                    </div>
                    <div className="mt-0.5 text-xs font-semibold text-[#F3F4F6] line-clamp-2">
                      {post.title}
                    </div>
                    <div className="mt-1 text-[11px] text-[#6B7280] font-mono truncate">
                      {post.slug}.md
                    </div>
                  </button>
                  {canPublish && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => handleDeleteGithub(post.slug)}
                      aria-label={`Видалити статтю ${post.title}`}
                      className="rounded-md p-1.5 text-[#9CA3AF] hover:bg-red-500/15 hover:text-red-400 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      </aside>

      {/* Main Editor */}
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
              <label htmlFor="blog-title" className="block text-xs font-semibold text-[#D1D5DB] mb-1.5">
                Заголовок статті
              </label>
              <input
                id="blog-title"
                type="text"
                value={draft.title}
                onChange={(e) => handleTitleChange(e.target.value)}
                placeholder="Наприклад: Креатин моногідрат: науковий розбір"
                className="w-full rounded-lg border border-[#242933] bg-[#0E1013] px-3 py-2 text-sm text-[#F3F4F6] focus:border-[#FF5A1F] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="blog-slug" className="block text-xs font-semibold text-[#D1D5DB] mb-1.5">
                Slug (автотранслітерація з укр.)
              </label>
              <input
                id="blog-slug"
                type="text"
                value={draft.slug}
                onChange={(e) => {
                  setSlugTouched(true);
                  setDraft((prev) => ({ ...prev, slug: e.target.value }));
                }}
                placeholder="kreatyn-monohidrat"
                className="w-full rounded-lg border border-[#242933] bg-[#0E1013] px-3 py-2 font-mono text-sm text-[#F3F4F6] focus:border-[#FF5A1F] focus:outline-none"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-4">
            <div>
              <label htmlFor="blog-category" className="block text-xs font-semibold text-[#D1D5DB] mb-1.5">
                Категорія
              </label>
              <input
                id="blog-category"
                type="text"
                value={draft.category}
                onChange={(e) => setDraft((prev) => ({ ...prev, category: e.target.value }))}
                className="w-full rounded-lg border border-[#242933] bg-[#0E1013] px-3 py-2 text-sm text-[#F3F4F6] focus:border-[#FF5A1F] focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="blog-date" className="block text-xs font-semibold text-[#D1D5DB] mb-1.5">
                Дата
              </label>
              <input
                id="blog-date"
                type="date"
                value={draft.date}
                onChange={(e) => setDraft((prev) => ({ ...prev, date: e.target.value }))}
                className="w-full rounded-lg border border-[#242933] bg-[#0E1013] px-3 py-2 text-sm text-[#F3F4F6] focus:border-[#FF5A1F] focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="blog-readtime" className="block text-xs font-semibold text-[#D1D5DB] mb-1.5">
                Час читання (авто)
              </label>
              <input
                id="blog-readtime"
                type="text"
                value={draft.readTime}
                onChange={(e) => setDraft((prev) => ({ ...prev, readTime: e.target.value }))}
                className="w-full rounded-lg border border-[#242933] bg-[#0E1013] px-3 py-2 text-sm text-[#F3F4F6] focus:border-[#FF5A1F] focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="blog-widget" className="block text-xs font-semibold text-[#D1D5DB] mb-1.5">
                Вбудований віджет
              </label>
              <select
                id="blog-widget"
                value={draft.widget}
                onChange={(e) =>
                  setDraft((prev) => ({ ...prev, widget: e.target.value as CalculatorWidgetType }))
                }
                className="w-full rounded-lg border border-[#242933] bg-[#0E1013] px-3 py-2 text-sm text-[#F3F4F6] focus:border-[#FF5A1F] focus:outline-none"
              >
                <option value="none">Без віджета</option>
                <option value="kbju">Калькулятор КБЖВ</option>
                <option value="1rm">Калькулятор 1RM</option>
                <option value="split">Конструктор спліту</option>
              </select>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="blog-tags" className="block text-xs font-semibold text-[#D1D5DB] mb-1.5">
                Теги (через кому)
              </label>
              <input
                id="blog-tags"
                type="text"
                value={draft.tagsText}
                onChange={(e) => setDraft((prev) => ({ ...prev, tagsText: e.target.value }))}
                placeholder="білок, харчування, гіпертрофія"
                className="w-full rounded-lg border border-[#242933] bg-[#0E1013] px-3 py-2 text-sm text-[#F3F4F6] focus:border-[#FF5A1F] focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="blog-cover" className="block text-xs font-semibold text-[#D1D5DB] mb-1.5">
                Обкладинка (URL або файл)
              </label>
              <div className="flex gap-2">
                <input
                  id="blog-cover"
                  type="text"
                  value={draft.cover}
                  onChange={(e) => setDraft((prev) => ({ ...prev, cover: e.target.value }))}
                  placeholder="/images/blog/cover.jpg"
                  className="flex-1 rounded-lg border border-[#242933] bg-[#0E1013] px-3 py-2 text-sm text-[#F3F4F6] focus:border-[#FF5A1F] focus:outline-none"
                />
                <label className="inline-flex items-center gap-1.5 rounded-lg border border-[#242933] bg-[#0E1013] px-3 py-2 text-xs font-medium text-[#D1D5DB] hover:border-[#FF5A1F] cursor-pointer whitespace-nowrap shrink-0">
                  <ImagePlus className="h-4 w-4 text-[#FF5A1F]" />
                  <span>Файл</span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleCoverFileSelect}
                    className="sr-only"
                  />
                </label>
              </div>
            </div>
          </div>

          <div>
            <label htmlFor="blog-excerpt" className="block text-xs font-semibold text-[#D1D5DB] mb-1.5">
              Коротка анотація (excerpt / meta description)
            </label>
            <textarea
              id="blog-excerpt"
              rows={2}
              value={draft.excerpt}
              onChange={(e) => setDraft((prev) => ({ ...prev, excerpt: e.target.value }))}
              className="w-full rounded-lg border border-[#242933] bg-[#0E1013] px-3 py-2 text-sm text-[#F3F4F6] focus:border-[#FF5A1F] focus:outline-none"
            />
          </div>

          {/* Partner Block Toggle */}
          <div className="rounded-lg border border-[#242933] bg-[#0E1013] p-4 space-y-3">
            <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#F3F4F6] cursor-pointer">
              <input
                type="checkbox"
                checked={draft.sponsorEnabled}
                onChange={(e) =>
                  setDraft((prev) => ({ ...prev, sponsorEnabled: e.target.checked }))
                }
                className="accent-[#FF5A1F]"
              />
              <span>Додати партнерський блок (PartnerBlock)</span>
            </label>

            {draft.sponsorEnabled && (
              <div className="grid gap-3 sm:grid-cols-2 pt-2">
                <input
                  type="text"
                  value={draft.partnerName}
                  onChange={(e) => setDraft((prev) => ({ ...prev, partnerName: e.target.value }))}
                  placeholder="Назва партнера"
                  aria-label="Назва партнера"
                  className="rounded-lg border border-[#242933] bg-[#161A20] px-3 py-2 text-xs text-[#F3F4F6]"
                />
                <input
                  type="text"
                  value={draft.partnerPromoCode}
                  onChange={(e) => setDraft((prev) => ({ ...prev, partnerPromoCode: e.target.value }))}
                  placeholder="Промокод (наприклад, ATLET15)"
                  aria-label="Промокод партнера"
                  className="rounded-lg border border-[#242933] bg-[#161A20] px-3 py-2 text-xs text-[#F3F4F6]"
                />
                <input
                  type="url"
                  value={draft.partnerUrl}
                  onChange={(e) => setDraft((prev) => ({ ...prev, partnerUrl: e.target.value }))}
                  placeholder="https://partner.example.com"
                  aria-label="Посилання партнера"
                  className="rounded-lg border border-[#242933] bg-[#161A20] px-3 py-2 text-xs text-[#F3F4F6]"
                />
                <input
                  type="text"
                  value={draft.partnerLabel}
                  onChange={(e) => setDraft((prev) => ({ ...prev, partnerLabel: e.target.value }))}
                  placeholder="Партнерський матеріал"
                  aria-label="Мітка партнерського блоку"
                  className="rounded-lg border border-[#242933] bg-[#161A20] px-3 py-2 text-xs text-[#F3F4F6]"
                />
                <textarea
                  rows={2}
                  value={draft.partnerDescription}
                  onChange={(e) =>
                    setDraft((prev) => ({ ...prev, partnerDescription: e.target.value }))
                  }
                  placeholder="Короткий опис пропозиції партнера"
                  aria-label="Опис пропозиції партнера"
                  className="sm:col-span-2 rounded-lg border border-[#242933] bg-[#161A20] px-3 py-2 text-xs text-[#F3F4F6]"
                />
              </div>
            )}
          </div>
        </div>

        {/* Markdown Split Editor */}
        <MarkdownToolbarEditor
          value={draft.body}
          onChange={handleBodyChange}
          resetToSplitSignal={splitSignal}
        />

        {/* Actions */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#242933] bg-[#161A20] p-4">
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={handleDownloadMarkdown}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#2A313D] bg-[#0E1013] px-3.5 py-2 text-xs font-semibold text-[#F3F4F6] hover:border-[#FF5A1F] cursor-pointer"
            >
              <Download className="h-3.5 w-3.5 text-[#FF5A1F]" />
              <span>Завантажити .md</span>
            </button>
            <button
              type="button"
              onClick={handleCopyMarkdown}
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
            <span>{busy ? 'Публікація...' : 'Опублікувати в GitHub'}</span>
          </button>
        </div>
      </div>

      <MarkdownImportModal
        isOpen={importModalOpen}
        kind="blog"
        existingSlugs={items.map((p) => p.slug)}
        onClose={() => setImportModalOpen(false)}
        onConfirmImport={handleConfirmMarkdownImport}
      />
    </div>
  );
}
