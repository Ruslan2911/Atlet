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
import { knowledgeArticles as initialArticles } from '../../data/contentLoader';
import type { KnowledgeArticle, KnowledgeType } from '../../types/content';
import { parseFrontmatter, serializeFrontmatter } from '../../utils/frontmatter';
import { transliterateUkToSlug } from '../../utils/transliterate';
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

interface KnowledgeAdminTabProps {
  githubSettings: GithubSettings;
}

const TYPE_LABELS: Record<KnowledgeType, string> = {
  term: 'Терміни та визначення',
  technique: 'Техніка вправ',
  mistakes: 'Типові помилки',
};

interface KnowledgeDraft {
  originalSlug: string | null;
  title: string;
  slug: string;
  type: KnowledgeType;
  categoryLabel: string;
  summary: string;
  cover: string;
  tagsText: string;
  date: string;
  musclesText: string;
  mistakesText: string;
  alternativesText: string;
  body: string;
}

function emptyDraft(): KnowledgeDraft {
  return {
    originalSlug: null,
    title: '',
    slug: '',
    type: 'technique',
    categoryLabel: TYPE_LABELS.technique,
    summary: '',
    cover: '',
    tagsText: '',
    date: new Date().toISOString().slice(0, 10),
    musclesText: '',
    mistakesText: '',
    alternativesText: '',
    body: '## Ключові принципи\n\nОпишіть біомеханіку або визначення тут...',
  };
}

function itemToDraft(item: KnowledgeArticle): KnowledgeDraft {
  return {
    originalSlug: item.slug,
    title: item.title,
    slug: item.slug,
    type: item.type,
    categoryLabel: item.categoryLabel,
    summary: item.summary,
    cover: item.cover,
    tagsText: item.tags.join(', '),
    date: item.date,
    musclesText: (item.muscles || []).join('\n'),
    mistakesText: (item.mistakes || []).join('\n'),
    alternativesText: (item.alternatives || []).join('\n'),
    body: item.body,
  };
}

export function KnowledgeAdminTab({ githubSettings }: KnowledgeAdminTabProps) {
  const [items, setItems] = useState<KnowledgeArticle[]>(initialArticles);
  const [draft, setDraft] = useState<KnowledgeDraft>(() =>
    initialArticles[0] ? itemToDraft(initialArticles[0]) : emptyDraft()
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
    const splitLines = (txt: string) =>
      txt
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean);

    const frontmatter: Record<string, unknown> = {
      title: draft.title.trim() || 'Новий матеріал',
      slug: draft.slug.trim() || transliterateUkToSlug(draft.title) || 'novyy-material',
      type: draft.type,
      categoryLabel: draft.categoryLabel.trim() || TYPE_LABELS[draft.type],
      summary: draft.summary.trim(),
      cover: draft.cover.trim(),
      tags: draft.tagsText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      date: draft.date || new Date().toISOString().slice(0, 10),
      muscles: splitLines(draft.musclesText),
      mistakes: splitLines(draft.mistakesText),
      alternatives: splitLines(draft.alternativesText),
    };

    return serializeFrontmatter(frontmatter, draft.body);
  }, [draft]);

  const handleTitleChange = (title: string) => {
    setDraft((prev) => ({
      ...prev,
      title,
      slug: slugTouched ? prev.slug : transliterateUkToSlug(title),
    }));
  };

  const handleConfirmMarkdownImport = (payload: MarkdownImportResultPayload) => {
    if (payload.kind !== 'knowledge') return;
    const { article, hasFrontmatter, mode, fileName } = payload;

    setItems((prev) => {
      const idx = prev.findIndex((k) => k.slug.toLowerCase() === article.slug.toLowerCase());
      if (mode === 'replace' && idx !== -1) {
        return prev.map((k, i) => (i === idx ? article : k));
      }
      return [article, ...prev];
    });

    setDraft(itemToDraft(article));
    setSlugTouched(true);
    setPendingCoverFile(null);
    setSplitSignal((n) => n + 1);

    const sourceNote = fileName ? ` із файлу «${fileName}»` : '';
    const parseNote = hasFrontmatter
      ? 'Усі поля YAML frontmatter розпізнано.'
      : 'Заголовок, короткий опис, slug і дату заповнено автоматично.';
    const actionNote =
      mode === 'replace'
        ? `Матеріал «${article.title}» оновлено${sourceNote} та відкрито в редакторі.`
        : `Матеріал «${article.title}» імпортовано${sourceNote} та відкрито в редакторі.`;

    setStatus({
      type: 'success',
      text: `${actionNote} ${parseNote} Перевірте тип матеріалу й теги, додайте ілюстрацію кнопкою «Файл» і натисніть «Опублікувати в GitHub».`,
    });
  };

  const handleCoverFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await readFileAsDataUrl(file);
      const ext = file.name.split('.').pop()?.toLowerCase() || 'jpg';
      const safeName = `${transliterateUkToSlug(file.name.replace(/\.[^.]+$/, '')) || 'knowledge'}.${ext}`;
      setPendingCoverFile({ fileName: safeName, dataUrl });
      setDraft((prev) => ({ ...prev, cover: `/images/knowledge/${safeName}` }));
      setStatus({
        type: 'info',
        text: `Файл «${safeName}» готовий до завантаження у public/images/knowledge/${safeName}.`,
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
      const entries = await githubListDir(githubSettings, 'src/content/knowledge');
      const mdFiles = entries.filter((e) => e.type === 'file' && e.name.endsWith('.md'));
      const fetched: KnowledgeArticle[] = [];
      for (const entry of mdFiles) {
        const file = await githubGetFile(githubSettings, entry.path);
        if (!file) continue;
        const { data, content } = parseFrontmatter(file.content);
        const typeRaw = String(data.type || 'term') as KnowledgeType;
        const type: KnowledgeType =
          typeRaw === 'term' || typeRaw === 'technique' || typeRaw === 'mistakes' ? typeRaw : 'term';
        const slug = String(data.slug || entry.name.replace(/\.md$/, ''));
        fetched.push({
          slug,
          title: String(data.title || slug),
          type,
          categoryLabel: String(data.categoryLabel || TYPE_LABELS[type]),
          summary: String(data.summary || ''),
          cover: String(data.cover || ''),
          tags: Array.isArray(data.tags) ? data.tags.map(String) : [],
          date: String(data.date || '2026-01-01'),
          body: content,
          muscles: Array.isArray(data.muscles) ? data.muscles.map(String) : [],
          mistakes: Array.isArray(data.mistakes) ? data.mistakes.map(String) : [],
          alternatives: Array.isArray(data.alternatives) ? data.alternatives.map(String) : [],
        });
      }
      setItems(fetched);
      setStatus({ type: 'success', text: `Оновлено список із GitHub: знайдено ${fetched.length} матеріалів.` });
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
      setStatus({ type: 'error', text: 'Заповніть заголовок та slug матеріалу.' });
      return;
    }

    setBusy(true);
    setStatus(null);
    try {
      if (pendingCoverFile) {
        await githubPutBinaryFile(
          githubSettings,
          `public/images/knowledge/${pendingCoverFile.fileName}`,
          pendingCoverFile.dataUrl,
          `admin: upload knowledge cover ${pendingCoverFile.fileName}`
        );
      }

      await githubPutTextFile(
        githubSettings,
        `src/content/knowledge/${slug}.md`,
        generatedMarkdown,
        `admin: publish knowledge article ${slug}`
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
        `src/content/knowledge/${slug}.md`,
        `admin: delete knowledge article ${slug}`
      );
      setItems((prev) => prev.filter((k) => k.slug !== slug));
      if (draft.originalSlug === slug) {
        setDraft(emptyDraft());
        setSlugTouched(false);
      }
      setStatus({
        type: 'success',
        text: `Матеріал «${slug}» видалено з GitHub. Сайт оновиться за ~1–2 хвилини.`,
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
            База знань ({items.length})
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
              <span>Новий</span>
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
          {items.map((item) => {
            const active = draft.originalSlug === item.slug;
            return (
              <li key={item.slug}>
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
                      setDraft(itemToDraft(item));
                      setSlugTouched(true);
                      setPendingCoverFile(null);
                      setStatus(null);
                    }}
                    className="flex-1 min-w-0 text-left cursor-pointer"
                  >
                    <div className="text-[11px] font-semibold text-[#FF7038]">{item.categoryLabel}</div>
                    <div className="mt-0.5 text-xs font-semibold text-[#F3F4F6] line-clamp-2">
                      {item.title}
                    </div>
                    <div className="mt-1 text-[11px] text-[#6B7280] font-mono truncate">
                      {item.slug}.md
                    </div>
                  </button>
                  {canPublish && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => handleDeleteGithub(item.slug)}
                      aria-label={`Видалити матеріал ${item.title}`}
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
              <label htmlFor="kb-title" className="block text-xs font-semibold text-[#D1D5DB] mb-1.5">
                Заголовок матеріалу
              </label>
              <input
                id="kb-title"
                type="text"
                value={draft.title}
                onChange={(e) => handleTitleChange(e.target.value)}
                className="w-full rounded-lg border border-[#242933] bg-[#0E1013] px-3 py-2 text-sm text-[#F3F4F6] focus:border-[#FF5A1F] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="kb-slug" className="block text-xs font-semibold text-[#D1D5DB] mb-1.5">
                Slug
              </label>
              <input
                id="kb-slug"
                type="text"
                value={draft.slug}
                onChange={(e) => {
                  setSlugTouched(true);
                  setDraft((prev) => ({ ...prev, slug: e.target.value }));
                }}
                className="w-full rounded-lg border border-[#242933] bg-[#0E1013] px-3 py-2 font-mono text-sm text-[#F3F4F6] focus:border-[#FF5A1F] focus:outline-none"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label htmlFor="kb-type" className="block text-xs font-semibold text-[#D1D5DB] mb-1.5">
                Тип матеріалу
              </label>
              <select
                id="kb-type"
                value={draft.type}
                onChange={(e) => {
                  const nextType = e.target.value as KnowledgeType;
                  setDraft((prev) => ({
                    ...prev,
                    type: nextType,
                    categoryLabel: TYPE_LABELS[nextType],
                  }));
                }}
                className="w-full rounded-lg border border-[#242933] bg-[#0E1013] px-3 py-2 text-sm text-[#F3F4F6] focus:border-[#FF5A1F] focus:outline-none"
              >
                <option value="term">term — Терміни та визначення</option>
                <option value="technique">technique — Техніка вправ</option>
                <option value="mistakes">mistakes — Типові помилки</option>
              </select>
            </div>

            <div>
              <label htmlFor="kb-date" className="block text-xs font-semibold text-[#D1D5DB] mb-1.5">
                Дата
              </label>
              <input
                id="kb-date"
                type="date"
                value={draft.date}
                onChange={(e) => setDraft((prev) => ({ ...prev, date: e.target.value }))}
                className="w-full rounded-lg border border-[#242933] bg-[#0E1013] px-3 py-2 text-sm text-[#F3F4F6] focus:border-[#FF5A1F] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="kb-tags" className="block text-xs font-semibold text-[#D1D5DB] mb-1.5">
                Теги (через кому)
              </label>
              <input
                id="kb-tags"
                type="text"
                value={draft.tagsText}
                onChange={(e) => setDraft((prev) => ({ ...prev, tagsText: e.target.value }))}
                className="w-full rounded-lg border border-[#242933] bg-[#0E1013] px-3 py-2 text-sm text-[#F3F4F6] focus:border-[#FF5A1F] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label htmlFor="kb-cover" className="block text-xs font-semibold text-[#D1D5DB] mb-1.5">
              Обкладинка / ілюстрація (URL або файл)
            </label>
            <div className="flex gap-2">
              <input
                id="kb-cover"
                type="text"
                value={draft.cover}
                onChange={(e) => setDraft((prev) => ({ ...prev, cover: e.target.value }))}
                placeholder="/images/knowledge/diagram.jpg"
                className="flex-1 rounded-lg border border-[#242933] bg-[#0E1013] px-3 py-2 text-sm text-[#F3F4F6] focus:border-[#FF5A1F] focus:outline-none"
              />
              <label className="inline-flex items-center gap-1.5 rounded-lg border border-[#242933] bg-[#0E1013] px-3 py-2 text-xs font-medium text-[#D1D5DB] hover:border-[#FF5A1F] cursor-pointer whitespace-nowrap shrink-0">
                <ImagePlus className="h-4 w-4 text-[#FF5A1F]" />
                <span>Файл</span>
                <input type="file" accept="image/*" onChange={handleCoverFileSelect} className="sr-only" />
              </label>
            </div>
          </div>

          <div>
            <label htmlFor="kb-summary" className="block text-xs font-semibold text-[#D1D5DB] mb-1.5">
              Короткий опис (summary)
            </label>
            <textarea
              id="kb-summary"
              rows={2}
              value={draft.summary}
              onChange={(e) => setDraft((prev) => ({ ...prev, summary: e.target.value }))}
              className="w-full rounded-lg border border-[#242933] bg-[#0E1013] px-3 py-2 text-sm text-[#F3F4F6] focus:border-[#FF5A1F] focus:outline-none"
            />
          </div>

          <div className="grid gap-4 md:grid-cols-3">
            <div>
              <label htmlFor="kb-muscles" className="block text-xs font-semibold text-[#D1D5DB] mb-1.5">
                Цільові м’язи (по 1 на рядок)
              </label>
              <textarea
                id="kb-muscles"
                rows={3}
                value={draft.musclesText}
                onChange={(e) => setDraft((prev) => ({ ...prev, musclesText: e.target.value }))}
                placeholder="Великий грудний м’яз&#10;Трицепс"
                className="w-full rounded-lg border border-[#242933] bg-[#0E1013] px-3 py-2 text-xs text-[#F3F4F6] focus:border-[#FF5A1F] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="kb-mistakes" className="block text-xs font-semibold text-[#D1D5DB] mb-1.5">
                Типові помилки (по 1 на рядок)
              </label>
              <textarea
                id="kb-mistakes"
                rows={3}
                value={draft.mistakesText}
                onChange={(e) => setDraft((prev) => ({ ...prev, mistakesText: e.target.value }))}
                placeholder="Завал колін усередину&#10;Відрив п’ят"
                className="w-full rounded-lg border border-[#242933] bg-[#0E1013] px-3 py-2 text-xs text-[#F3F4F6] focus:border-[#FF5A1F] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="kb-alternatives" className="block text-xs font-semibold text-[#D1D5DB] mb-1.5">
                Альтернативи (по 1 на рядок)
              </label>
              <textarea
                id="kb-alternatives"
                rows={3}
                value={draft.alternativesText}
                onChange={(e) => setDraft((prev) => ({ ...prev, alternativesText: e.target.value }))}
                placeholder="Жим гантелей&#10;Жим у Хаммері"
                className="w-full rounded-lg border border-[#242933] bg-[#0E1013] px-3 py-2 text-xs text-[#F3F4F6] focus:border-[#FF5A1F] focus:outline-none"
              />
            </div>
          </div>
        </div>

        <MarkdownToolbarEditor
          value={draft.body}
          onChange={(body) => setDraft((prev) => ({ ...prev, body }))}
          resetToSplitSignal={splitSignal}
        />

        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#242933] bg-[#161A20] p-4">
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => {
                const slug = draft.slug.trim() || 'knowledge';
                downloadTextFile(`${slug}.md`, generatedMarkdown);
                setStatus({
                  type: 'info',
                  text: `Файл ${slug}.md завантажено. Помістіть його у src/content/knowledge/${slug}.md.`,
                });
              }}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#2A313D] bg-[#0E1013] px-3.5 py-2 text-xs font-semibold text-[#F3F4F6] hover:border-[#FF5A1F] cursor-pointer"
            >
              <Download className="h-3.5 w-3.5 text-[#FF5A1F]" />
              <span>Завантажити .md</span>
            </button>
            <button
              type="button"
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(generatedMarkdown);
                  setCopied(true);
                  window.setTimeout(() => setCopied(false), 2000);
                } catch {
                  setStatus({ type: 'error', text: 'Не вдалося скопіювати текст.' });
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
            <span>{busy ? 'Публікація...' : 'Опублікувати в GitHub'}</span>
          </button>
        </div>
      </div>

      <MarkdownImportModal
        isOpen={importModalOpen}
        kind="knowledge"
        existingSlugs={items.map((k) => k.slug)}
        onClose={() => setImportModalOpen(false)}
        onConfirmImport={handleConfirmMarkdownImport}
      />
    </div>
  );
}
