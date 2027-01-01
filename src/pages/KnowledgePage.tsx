import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { knowledgeArticles } from '../data/contentLoader';
import { useSeo } from '../hooks/useSeo';
import type { KnowledgeType } from '../types/content';
import { SafeImage } from '../components/SafeImage';

const KNOWLEDGE_FILTERS: Array<{ value: 'all' | KnowledgeType; label: string }> = [
  { value: 'all', label: 'Усі' },
  { value: 'term', label: 'Терміни та визначення' },
  { value: 'technique', label: 'Техніка вправ' },
  { value: 'mistakes', label: 'Типові помилки' },
];

export function KnowledgePage() {
  const [activeType, setActiveType] = useState<'all' | KnowledgeType>('all');

  useSeo({
    title: 'База знань — терміни, техніка вправ та типові помилки',
    description:
      'Біомеханічні розбори базових вправ, довідник спортивних термінів (RIR, гіпертрофія, об’єм) та корекція найчастіших помилок у залі.',
  });

  const filtered = useMemo(() => {
    if (activeType === 'all') return knowledgeArticles;
    return knowledgeArticles.filter((k) => k.type === activeType);
  }, [activeType]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="max-w-3xl">
        <h1 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-[#F3F4F6]">
          База знань
        </h1>
        <p className="mt-3 text-base leading-relaxed text-[#9CA3AF]">
          Структуровані довідники з фізіології гіпертрофії, біомеханіки базових вправ та виправлення технічних помилок.
        </p>
      </div>

      <div
        role="group"
        aria-label="Фільтр бази знань"
        className="mt-8 inline-flex flex-wrap items-center gap-1.5 rounded-xl border border-[#242933] bg-[#161A20] p-1"
      >
        {KNOWLEDGE_FILTERS.map((filter) => (
          <button
            key={filter.value}
            type="button"
            onClick={() => setActiveType(filter.value)}
            aria-pressed={activeType === filter.value}
            className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeType === filter.value
                ? 'bg-[#FF5A1F] text-white'
                : 'text-[#9CA3AF] hover:bg-[#1D222B] hover:text-[#F3F4F6]'
            }`}
          >
            {filter.label}
          </button>
        ))}
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-2">
        {filtered.map((item) => (
          <article
            key={item.slug}
            className="group flex flex-col sm:flex-row overflow-hidden rounded-xl border border-[#242933] bg-[#161A20] transition-colors hover:border-[#343C4A]"
          >
            <Link
              to={`/knowledge/${item.slug}`}
              className="block sm:w-56 shrink-0 aspect-[16/10] sm:aspect-auto bg-[#0E1013] overflow-hidden"
            >
              <SafeImage
                src={item.cover}
                alt={item.title}
                className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
              />
            </Link>
            <div className="flex flex-1 flex-col justify-between p-5 sm:p-6">
              <div>
                <div className="flex items-center gap-2 text-xs">
                  <span className="font-semibold text-[#FF7038]">{item.categoryLabel}</span>
                  <span className="text-[#6B7280]" aria-hidden="true">·</span>
                  <span className="text-[#9CA3AF] tabular-nums">{item.date}</span>
                </div>
                <h2 className="mt-2 font-display text-lg font-bold leading-snug text-[#F3F4F6] group-hover:text-[#FF7038] transition-colors">
                  <Link to={`/knowledge/${item.slug}`}>{item.title}</Link>
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-[#9CA3AF]">{item.summary}</p>
              </div>

              <div className="mt-4 pt-3 border-t border-[#242933] flex items-center justify-between gap-2">
                <div className="text-xs text-[#6B7280] truncate">
                  {item.tags.join(' · ')}
                </div>
                <Link
                  to={`/knowledge/${item.slug}`}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#FF7038] hover:text-[#FF8E63] whitespace-nowrap shrink-0"
                >
                  <span>Читати</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
