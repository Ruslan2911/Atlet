import { useEffect, useRef, useState } from 'react';
import {
  Bold,
  Columns2,
  Eye,
  Heading2,
  Heading3,
  Italic,
  Link2,
  List,
  PenLine,
  Quote,
  Table,
} from 'lucide-react';
import { MarkdownRenderer } from '../MarkdownRenderer';

interface MarkdownToolbarEditorProps {
  value: string;
  onChange: (next: string) => void;
  placeholder?: string;
  resetToSplitSignal?: number;
}

type EditorViewMode = 'split' | 'write' | 'preview';

export function MarkdownToolbarEditor({
  value,
  onChange,
  placeholder = 'Пишіть текст у форматі Markdown...',
  resetToSplitSignal = 0,
}: MarkdownToolbarEditorProps) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const [viewMode, setViewMode] = useState<EditorViewMode>('split');

  useEffect(() => {
    if (resetToSplitSignal > 0) {
      setViewMode('split');
    }
  }, [resetToSplitSignal]);

  const insertSyntax = (before: string, after = '', fallbackText = 'текст') => {
    const el = textareaRef.current;
    if (!el) {
      onChange(`${value}${before}${fallbackText}${after}`);
      return;
    }

    const start = el.selectionStart;
    const end = el.selectionEnd;
    const selected = value.slice(start, end) || fallbackText;
    const next = `${value.slice(0, start)}${before}${selected}${after}${value.slice(end)}`;
    onChange(next);

    window.requestAnimationFrame(() => {
      el.focus();
      const cursorStart = start + before.length;
      const cursorEnd = cursorStart + selected.length;
      el.setSelectionRange(cursorStart, cursorEnd);
    });
  };

  const toolbarActions = [
    {
      label: 'H2',
      title: 'Заголовок H2',
      icon: Heading2,
      run: () => insertSyntax('\n## ', '\n', 'Заголовок розділу'),
    },
    {
      label: 'H3',
      title: 'Підзаголовок H3',
      icon: Heading3,
      run: () => insertSyntax('\n### ', '\n', 'Підзаголовок'),
    },
    {
      label: 'Жирний',
      title: 'Жирний текст',
      icon: Bold,
      run: () => insertSyntax('**', '**', 'важливий акцент'),
    },
    {
      label: 'Курсив',
      title: 'Курсив',
      icon: Italic,
      run: () => insertSyntax('*', '*', 'примітка'),
    },
    {
      label: 'Список',
      title: 'Маркований список',
      icon: List,
      run: () => insertSyntax('\n- ', '\n- Пункт 2\n', 'Пункт 1'),
    },
    {
      label: 'Цитата',
      title: 'Редакційна цитата',
      icon: Quote,
      run: () => insertSyntax('\n> ', '\n', 'Ключовий практичний висновок'),
    },
    {
      label: 'Таблиця',
      title: 'Таблиця GFM',
      icon: Table,
      run: () =>
        insertSyntax(
          '\n| Показник | Значення | Примітка |\n| --- | --- | --- |\n| ',
          ' | 100% | Коментар |\n',
          'Параметр'
        ),
    },
    {
      label: 'Посилання',
      title: 'Додати посилання',
      icon: Link2,
      run: () => insertSyntax('[', '](https://example.com)', 'текст посилання'),
    },
  ];

  return (
    <div className="rounded-xl border border-[#242933] bg-[#0E1013] overflow-hidden">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#242933] bg-[#161A20] px-3 py-2">
        <div className="flex flex-wrap items-center gap-1">
          {toolbarActions.map((action) => {
            const Icon = action.icon;
            return (
              <button
                key={action.label}
                type="button"
                onClick={action.run}
                title={action.title}
                aria-label={action.title}
                className="inline-flex items-center gap-1 rounded-md border border-transparent px-2 py-1.5 text-xs font-medium text-[#D1D5DB] transition-colors hover:border-[#2A313D] hover:bg-[#1D222B] hover:text-white cursor-pointer"
              >
                <Icon className="h-3.5 w-3.5 text-[#FF7038]" />
                <span className="hidden sm:inline">{action.label}</span>
              </button>
            );
          })}
        </div>

        <div className="inline-flex items-center rounded-lg border border-[#242933] bg-[#0E1013] p-0.5 text-xs">
          <button
            type="button"
            onClick={() => setViewMode('write')}
            className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 font-medium cursor-pointer ${
              viewMode === 'write' ? 'bg-[#FF5A1F] text-white' : 'text-[#9CA3AF] hover:text-white'
            }`}
          >
            <PenLine className="h-3 w-3" />
            <span>Текст</span>
          </button>
          <button
            type="button"
            onClick={() => setViewMode('split')}
            className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 font-medium cursor-pointer ${
              viewMode === 'split' ? 'bg-[#FF5A1F] text-white' : 'text-[#9CA3AF] hover:text-white'
            }`}
          >
            <Columns2 className="h-3 w-3" />
            <span>Спліт</span>
          </button>
          <button
            type="button"
            onClick={() => setViewMode('preview')}
            className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 font-medium cursor-pointer ${
              viewMode === 'preview' ? 'bg-[#FF5A1F] text-white' : 'text-[#9CA3AF] hover:text-white'
            }`}
          >
            <Eye className="h-3 w-3" />
            <span>Прев’ю</span>
          </button>
        </div>
      </div>

      {/* Editor & Live Split Preview */}
      <div
        className={`grid ${
          viewMode === 'split' ? 'grid-cols-1 lg:grid-cols-2 divide-y lg:divide-y-0 lg:divide-x divide-[#242933]' : 'grid-cols-1'
        }`}
      >
        {(viewMode === 'write' || viewMode === 'split') && (
          <textarea
            ref={textareaRef}
            value={value}
            onChange={(e) => onChange(e.target.value)}
            placeholder={placeholder}
            rows={18}
            aria-label="Редактор Markdown"
            className="w-full resize-y bg-[#0E1013] p-4 font-mono text-sm leading-relaxed text-[#F3F4F6] placeholder-[#6B7280] focus:outline-none min-h-[380px]"
          />
        )}

        {(viewMode === 'preview' || viewMode === 'split') && (
          <div className="max-h-[560px] overflow-y-auto bg-[#0E1013] p-5">
            {value.trim() ? (
              <MarkdownRenderer content={value} />
            ) : (
              <p className="text-sm text-[#6B7280]">
                Живе прев’ю з’явиться тут одразу після введення тексту...
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
