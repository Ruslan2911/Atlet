import React, { useEffect, useRef, useState } from 'react';
import { AlertTriangle, FileText, FileUp, X } from 'lucide-react';
import type { BlogPost, KnowledgeArticle } from '../../types/content';
import {
  parseBlogMarkdownImport,
  parseKnowledgeMarkdownImport,
  suggestUniqueSlug,
} from '../../utils/markdownImport';
import { transliterateUkToSlug } from '../../utils/transliterate';

export type MarkdownImportResultPayload =
  | {
      kind: 'blog';
      post: BlogPost;
      hasFrontmatter: boolean;
      mode: 'create' | 'replace';
      fileName: string | null;
    }
  | {
      kind: 'knowledge';
      article: KnowledgeArticle;
      hasFrontmatter: boolean;
      mode: 'create' | 'replace';
      fileName: string | null;
    };

interface MarkdownImportModalProps {
  isOpen: boolean;
  kind: 'blog' | 'knowledge';
  existingSlugs: string[];
  onClose: () => void;
  onConfirmImport: (payload: MarkdownImportResultPayload) => void;
}

const SAMPLE_BLOG_MD = `---
title: "Кофеїн і силові показники: дозування та таймінг"
category: "Добавки"
tags:
  - "кофеїн"
  - "сила"
  - "доказова наука"
widget: "1rm"
---

Кофеїн у дозі **3–6 мг/кг** за 45–60 хвилин до тренування стабільно підвищує максимальну силу, вибухову потужність та об’єм виконаної роботи.

## Як підібрати свою дозу

Починайте з 200 мг (приблизно 3 мг/кг для атлета вагою 70 кг) та оцінюйте якість сну. Уникайте прийому за 6–8 годин до сну.`;

const SAMPLE_KNOWLEDGE_MD = `# Румунська тяга зі штангою: техніка та біомеханіка

Румунська тяга — базова вправа для цільового розвитку задньої поверхні стегна та великого сідничного м’яза через контрольований нахил у кульшовому суглобі (hip hinge).

## Ключові акценти техніки

- Тримайте гриф максимально близько до стегон і гомілок протягом усієї амплітуди.
- Відводьте таз назад до моменту, поки відчуваєте максимальне розтягнення біцепса стегна без округлення попереку.`;

function readFileAsUtf8Text(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result !== 'string') {
        reject(new Error('Не вдалося прочитати вміст файлу у текстовому форматі UTF-8.'));
        return;
      }
      if (reader.result.includes('\u0000')) {
        reject(
          new Error(
            'Файл містить бінарні дані. Виберіть текстовий файл формату .md, .markdown або .txt у кодуванні UTF-8.'
          )
        );
        return;
      }
      resolve(reader.result);
    };
    reader.onerror = () => {
      reject(new Error('Помилка читання файлу. Перевірте доступність файлу та спробуйте ще раз.'));
    };
    reader.readAsText(file, 'UTF-8');
  });
}

export function MarkdownImportModal({
  isOpen,
  kind,
  existingSlugs,
  onClose,
  onConfirmImport,
}: MarkdownImportModalProps) {
  const [rawMarkdown, setRawMarkdown] = useState('');
  const [loadedFileName, setLoadedFileName] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [customSlug, setCustomSlug] = useState('');
  const [pendingConflict, setPendingConflict] = useState<
    | {
        kind: 'blog';
        post: BlogPost;
        hasFrontmatter: boolean;
      }
    | {
        kind: 'knowledge';
        article: KnowledgeArticle;
        hasFrontmatter: boolean;
      }
    | null
  >(null);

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

  const isBlog = kind === 'blog';

  const resetAndClose = () => {
    setRawMarkdown('');
    setLoadedFileName(null);
    setError(null);
    setCustomSlug('');
    setPendingConflict(null);
    onClose();
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await readFileAsUtf8Text(file);
      if (!text.trim()) {
        setError(`Файл «${file.name}» порожній. Виберіть файл із текстом статті.`);
        return;
      }
      setRawMarkdown(text);
      setLoadedFileName(file.name);
      setError(null);
      setPendingConflict(null);
    } catch (err) {
      setError((err as Error).message || 'Не вдалося прочитати вибраний файл.');
    } finally {
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const slugExists = (slug: string) =>
    existingSlugs.some((s) => s.trim().toLowerCase() === slug.trim().toLowerCase());

  const handleValidateAndImport = () => {
    setError(null);

    if (isBlog) {
      const result = parseBlogMarkdownImport(rawMarkdown, {
        fileName: loadedFileName || undefined,
      });
      if (!result.ok) {
        setError(result.error);
        setPendingConflict(null);
        return;
      }

      if (slugExists(result.post.slug)) {
        setPendingConflict({
          kind: 'blog',
          post: result.post,
          hasFrontmatter: result.hasFrontmatter,
        });
        setCustomSlug(suggestUniqueSlug(result.post.slug, existingSlugs));
        return;
      }

      onConfirmImport({
        kind: 'blog',
        post: result.post,
        hasFrontmatter: result.hasFrontmatter,
        mode: 'create',
        fileName: loadedFileName,
      });
      resetAndClose();
      return;
    }

    const result = parseKnowledgeMarkdownImport(rawMarkdown, {
      fileName: loadedFileName || undefined,
    });
    if (!result.ok) {
      setError(result.error);
      setPendingConflict(null);
      return;
    }

    if (slugExists(result.article.slug)) {
      setPendingConflict({
        kind: 'knowledge',
        article: result.article,
        hasFrontmatter: result.hasFrontmatter,
      });
      setCustomSlug(suggestUniqueSlug(result.article.slug, existingSlugs));
      return;
    }

    onConfirmImport({
      kind: 'knowledge',
      article: result.article,
      hasFrontmatter: result.hasFrontmatter,
      mode: 'create',
      fileName: loadedFileName,
    });
    resetAndClose();
  };

  const handleResolveReplace = () => {
    if (!pendingConflict) return;
    if (pendingConflict.kind === 'blog') {
      onConfirmImport({
        kind: 'blog',
        post: pendingConflict.post,
        hasFrontmatter: pendingConflict.hasFrontmatter,
        mode: 'replace',
        fileName: loadedFileName,
      });
    } else {
      onConfirmImport({
        kind: 'knowledge',
        article: pendingConflict.article,
        hasFrontmatter: pendingConflict.hasFrontmatter,
        mode: 'replace',
        fileName: loadedFileName,
      });
    }
    resetAndClose();
  };

  const handleResolveRename = () => {
    if (!pendingConflict) return;
    const cleaned = transliterateUkToSlug(customSlug.trim());
    if (!cleaned) {
      setError('Введіть коректний новий slug латиницею (наприклад, nova-stattya-2).');
      return;
    }
    if (slugExists(cleaned)) {
      setError(`Slug «${cleaned}» також уже зайнятий. Вкажіть інше значення.`);
      return;
    }

    if (pendingConflict.kind === 'blog') {
      onConfirmImport({
        kind: 'blog',
        post: { ...pendingConflict.post, slug: cleaned },
        hasFrontmatter: pendingConflict.hasFrontmatter,
        mode: 'create',
        fileName: loadedFileName,
      });
    } else {
      onConfirmImport({
        kind: 'knowledge',
        article: { ...pendingConflict.article, slug: cleaned },
        hasFrontmatter: pendingConflict.hasFrontmatter,
        mode: 'create',
        fileName: loadedFileName,
      });
    }
    resetAndClose();
  };

  const conflictingSlug =
    pendingConflict?.kind === 'blog'
      ? pendingConflict.post.slug
      : pendingConflict?.article.slug || '';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="md-import-modal-title"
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
              <FileText className="h-5 w-5" />
            </div>
            <div>
              <h2
                id="md-import-modal-title"
                className="font-display text-base font-bold text-[#F3F4F6]"
              >
                {isBlog ? 'Імпорт статті з Markdown (.md)' : 'Імпорт матеріалу Бази знань (.md)'}
              </h2>
              <p className="mt-0.5 text-xs text-[#9CA3AF]">
                Підтримуються файли <code className="font-mono text-[#D1D5DB]">.md</code>,{' '}
                <code className="font-mono text-[#D1D5DB]">.markdown</code>,{' '}
                <code className="font-mono text-[#D1D5DB]">.txt</code> (UTF-8) — із YAML frontmatter{' '}
                <code className="font-mono text-[#D1D5DB]">---</code> або звичайним текстом із{' '}
                <code className="font-mono text-[#D1D5DB]"># Заголовком</code>.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={resetAndClose}
            aria-label="Закрити вікно імпорту Markdown"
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
                <span>Вибрати .md / .txt файл</span>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".md,.markdown,.txt,text/markdown,text/plain"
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
                  або вставте Markdown-текст нижче
                </span>
              )}
            </div>

            <button
              type="button"
              onClick={() => {
                setRawMarkdown(isBlog ? SAMPLE_BLOG_MD : SAMPLE_KNOWLEDGE_MD);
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
              htmlFor="md-import-textarea"
              className="mb-1.5 block text-xs font-semibold text-[#D1D5DB]"
            >
              Вміст Markdown (із YAML frontmatter або без нього)
            </label>
            <textarea
              ref={textareaRef}
              id="md-import-textarea"
              rows={11}
              spellCheck={false}
              value={rawMarkdown}
              onChange={(e) => {
                setRawMarkdown(e.target.value);
                if (error) setError(null);
                if (pendingConflict) setPendingConflict(null);
              }}
              placeholder={
                isBlog
                  ? `---\ntitle: "Заголовок статті"\ncategory: "Харчування"\ntags: ["білок", "наука"]\n---\n\nТекст статті... (або просто # Заголовок і текст без frontmatter)`
                  : `# Назва вправи або терміна\n\nПерший змістовний абзац автоматично стане коротким описом.\n\n## Техніка виконання\n\nДетальний розбір...`
              }
              className="w-full rounded-xl border border-[#242933] bg-[#0E1013] p-3 font-mono text-xs leading-relaxed text-[#F3F4F6] placeholder-[#4B5563] focus:border-[#FF5A1F] focus:outline-none"
            />
          </div>

          {/* Error */}
          {error && (
            <div
              role="alert"
              className="rounded-xl border border-red-500/40 bg-red-500/10 px-4 py-3 text-xs leading-relaxed text-red-300"
            >
              {error}
            </div>
          )}

          {/* Duplicate Slug Warning */}
          {pendingConflict && (
            <div
              role="alert"
              className="space-y-3 rounded-xl border border-[#FF5A1F]/45 bg-[#FF5A1F]/10 p-4"
            >
              <div className="flex items-start gap-2.5">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#FF7038]" />
                <div className="space-y-1.5 text-xs flex-1 min-w-0">
                  <div className="font-semibold text-[#F3F4F6]">
                    {isBlog
                      ? 'Стаття з таким slug уже існує:'
                      : 'Матеріал із таким slug уже існує:'}{' '}
                    <code className="rounded bg-[#0E1013] px-1.5 py-0.5 font-mono text-[11px] text-[#FFB49A] border border-[#242933]">
                      {conflictingSlug}
                    </code>
                  </div>
                  <p className="text-[#D1D5DB]">
                    Ви можете оновити існуючий запис або імпортувати матеріал під іншим slug:
                  </p>
                  <div className="pt-1">
                    <label
                      htmlFor="md-import-new-slug"
                      className="mb-1 block text-[11px] font-semibold text-[#D1D5DB]"
                    >
                      Новий slug (якщо створюєте окремий запис)
                    </label>
                    <input
                      id="md-import-new-slug"
                      type="text"
                      value={customSlug}
                      onChange={(e) => {
                        setCustomSlug(e.target.value);
                        if (error) setError(null);
                      }}
                      className="w-full rounded-lg border border-[#242933] bg-[#0E1013] px-3 py-1.5 font-mono text-xs text-[#F3F4F6] focus:border-[#FF5A1F] focus:outline-none"
                    />
                  </div>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={handleResolveReplace}
                  className="rounded-lg bg-[#FF5A1F] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#FF7038] cursor-pointer"
                >
                  Оновити існуючу
                </button>
                <button
                  type="button"
                  onClick={handleResolveRename}
                  className="rounded-lg border border-[#2A313D] bg-[#0E1013] px-3.5 py-2 text-xs font-semibold text-[#F3F4F6] transition-colors hover:border-[#FF5A1F] cursor-pointer"
                >
                  Змінити slug
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setPendingConflict(null);
                    setError(null);
                  }}
                  className="rounded-lg px-3 py-2 text-xs font-medium text-[#9CA3AF] hover:text-white cursor-pointer"
                >
                  Змінити текст
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between gap-3 border-t border-[#242933] bg-[#12161C] px-5 py-3.5">
          <p className="hidden text-[11px] text-[#9CA3AF] sm:block">
            Після імпорту матеріал відкриється в редакторі разом із живим прев’ю.
          </p>
          <div className="ml-auto flex items-center gap-2">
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
