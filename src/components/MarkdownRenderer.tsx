import React, { useMemo } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { transliterateUkToSlug } from '../utils/transliterate';
import { AdSlot } from './AdSlot';

interface MarkdownRendererProps {
  content: string;
  insertAdAfterParagraph?: number;
  adSlotId?: string;
}

function getNodeText(children: React.ReactNode): string {
  if (typeof children === 'string' || typeof children === 'number') {
    return String(children);
  }
  if (Array.isArray(children)) {
    return children.map(getNodeText).join('');
  }
  if (React.isValidElement<{ children?: React.ReactNode }>(children)) {
    return getNodeText(children.props.children);
  }
  return '';
}

function splitMarkdownAfterParagraphs(markdown: string, count: number): [string, string] | null {
  const blocks = markdown.replace(/\r\n/g, '\n').split(/\n\n+/);
  let paragraphCount = 0;
  let splitIndex = -1;

  for (let i = 0; i < blocks.length; i += 1) {
    const trimmed = blocks[i].trim();
    const isPlainParagraph =
      trimmed.length > 0 &&
      !trimmed.startsWith('#') &&
      !trimmed.startsWith('|') &&
      !trimmed.startsWith('>') &&
      !trimmed.startsWith('- ') &&
      !trimmed.startsWith('* ') &&
      !/^\d+\.\s/.test(trimmed) &&
      !trimmed.startsWith('```');

    if (isPlainParagraph) {
      paragraphCount += 1;
      if (paragraphCount === count) {
        splitIndex = i + 1;
        break;
      }
    }
  }

  if (splitIndex === -1 || splitIndex >= blocks.length) {
    return null;
  }

  return [blocks.slice(0, splitIndex).join('\n\n'), blocks.slice(splitIndex).join('\n\n')];
}

export function MarkdownRenderer({
  content,
  insertAdAfterParagraph,
  adSlotId = 'blog-in-article',
}: MarkdownRendererProps) {
  const parts = useMemo(() => {
    if (!insertAdAfterParagraph) return null;
    return splitMarkdownAfterParagraphs(content, insertAdAfterParagraph);
  }, [content, insertAdAfterParagraph]);

  const usedIds = new Map<string, number>();

  const nextHeadingId = (children: React.ReactNode): string => {
    const text = getNodeText(children).replace(/[*_`[\]]/g, '').trim();
    const baseId = transliterateUkToSlug(text) || 'section';
    const count = usedIds.get(baseId) ?? 0;
    usedIds.set(baseId, count + 1);
    return count === 0 ? baseId : `${baseId}-${count + 1}`;
  };

  const components = {
    h2: ({ children }: { children?: React.ReactNode }) => (
      <h2 id={nextHeadingId(children)}>{children}</h2>
    ),
    h3: ({ children }: { children?: React.ReactNode }) => (
      <h3 id={nextHeadingId(children)}>{children}</h3>
    ),
    table: ({ children }: { children?: React.ReactNode }) => (
      <div className="table-wrap">
        <table>{children}</table>
      </div>
    ),
    a: ({ href, children }: { href?: string; children?: React.ReactNode }) => {
      const isExternal = href?.startsWith('http://') || href?.startsWith('https://');
      return (
        <a
          href={href}
          target={isExternal ? '_blank' : undefined}
          rel={isExternal ? 'noopener noreferrer' : undefined}
        >
          {children}
        </a>
      );
    },
  };

  if (parts) {
    return (
      <div className="editorial-prose">
        <ReactMarkdown remarkPlugins={[remarkGfm]} components={components}>
          {parts[0]}
        </ReactMarkdown>
        <AdSlot id={adSlotId} variant="in-article" />
        <ReactMarkdown remarkPlugins={[remarkGfm]} components={components}>
          {parts[1]}
        </ReactMarkdown>
      </div>
    );
  }

  return (
    <div className="editorial-prose">
      <ReactMarkdown remarkPlugins={[remarkGfm]} components={components}>
        {content}
      </ReactMarkdown>
    </div>
  );
}
