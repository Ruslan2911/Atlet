import React, { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowRight, Search } from 'lucide-react';
import { blogPosts, knowledgeArticles, programs } from '../data/contentLoader';
import { useSeo } from '../hooks/useSeo';
import { searchContent } from '../utils/search';

export function SearchPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialQuery = searchParams.get('q') || '';
  const [inputValue, setInputValue] = useState(initialQuery);

  const activeQuery = searchParams.get('q') || '';

  useSeo({
    title: activeQuery ? `Пошук: «${activeQuery}»` : 'Пошук по сайту',
    description: 'Швидкий пошук по тренувальних програмах, базі знань та статтях блогу АТЛЕТ.',
    noIndex: true,
  });

  const results = useMemo(
    () => searchContent(activeQuery, programs, blogPosts, knowledgeArticles),
    [activeQuery]
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = inputValue.trim();
    if (trimmed) {
      setSearchParams({ q: trimmed });
    } else {
      setSearchParams({});
    }
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
      <h1 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-[#F3F4F6]">
        Пошук по сайту
      </h1>

      <form onSubmit={handleSubmit} className="mt-6 flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 h-4.5 w-4.5 -translate-y-1/2 text-[#9CA3AF]"
            aria-hidden="true"
          />
          <input
            type="search"
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            placeholder="Введіть запит: креатин, жим, гіпертрофія, RIR..."
            aria-label="Пошуковий запит"
            className="w-full rounded-lg border border-[#242933] bg-[#161A20] py-3 pl-10 pr-4 text-sm text-[#F3F4F6] placeholder-[#6B7280] focus:border-[#FF5A1F] focus:outline-none"
          />
        </div>
        <button
          type="submit"
          className="rounded-lg bg-[#FF5A1F] px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#FF7038] whitespace-nowrap shrink-0 cursor-pointer"
        >
          Знайти
        </button>
      </form>

      {!activeQuery ? (
        <div className="mt-10 rounded-xl border border-[#242933] bg-[#161A20] p-8 text-center text-sm text-[#9CA3AF]">
          Введіть ключове слово, щоб знайти тренувальні програми, вправи, терміни або статті блогу.
        </div>
      ) : results.length === 0 ? (
        <div className="mt-10 rounded-xl border border-[#242933] bg-[#161A20] p-8 text-center">
          <p className="font-display text-lg font-bold text-[#F3F4F6]">
            За запитом «{activeQuery}» нічого не знайдено
          </p>
          <p className="mt-2 text-sm text-[#9CA3AF]">
            Спробуйте інше слово, наприклад «креатин», «білок», «присідання» або «силовий».
          </p>
        </div>
      ) : (
        <div className="mt-8 space-y-4">
          <p className="text-xs text-[#9CA3AF] tabular-nums">
            Знайдено матеріалів: <span className="font-semibold text-[#F3F4F6]">{results.length}</span>
          </p>
          <ul className="space-y-3">
            {results.map((item) => (
              <li key={item.id}>
                <Link
                  to={item.url}
                  className="group block rounded-xl border border-[#242933] bg-[#161A20] p-5 transition-colors hover:border-[#FF5A1F]"
                >
                  <div className="flex items-center gap-2 text-xs">
                    <span className="font-semibold text-[#FF7038]">{item.kindLabel}</span>
                    <span className="text-[#6B7280]" aria-hidden="true">·</span>
                    <span className="text-[#9CA3AF]">{item.badge}</span>
                  </div>
                  <h2 className="mt-1.5 font-display text-lg font-bold text-[#F3F4F6] group-hover:text-white">
                    {item.title}
                  </h2>
                  <p className="mt-1.5 text-sm text-[#9CA3AF] line-clamp-2">{item.description}</p>
                  <span className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-[#FF7038]">
                    Перейти до матеріалу <ArrowRight className="h-3.5 w-3.5" />
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
