import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { blogPosts } from '../data/contentLoader';
import { useSeo } from '../hooks/useSeo';
import { SafeImage } from '../components/SafeImage';

export function BlogPage() {
  const [selectedCategory, setSelectedCategory] = useState<string>('Усі');
  const [selectedTag, setSelectedTag] = useState<string>('');

  useSeo({
    title: 'Блог: Харчування, добавки та наука',
    description:
      'Доказові статті про спортивне харчування, креатин, норми білка, періодизацію та фізіологію росту м’язів.',
  });

  const categories = useMemo(() => {
    const unique = Array.from(new Set(blogPosts.map((p) => p.category)));
    return ['Усі', ...unique];
  }, []);

  const allTags = useMemo(() => {
    const set = new Set<string>();
    for (const p of blogPosts) {
      for (const t of p.tags) set.add(t);
    }
    return Array.from(set);
  }, []);

  const filtered = useMemo(() => {
    return blogPosts.filter((p) => {
      const catMatch = selectedCategory === 'Усі' || p.category === selectedCategory;
      const tagMatch = !selectedTag || p.tags.includes(selectedTag);
      return catMatch && tagMatch;
    });
  }, [selectedCategory, selectedTag]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="max-w-3xl">
        <h1 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-[#F3F4F6]">
          Блог: Харчування, добавки та наука
        </h1>
        <p className="mt-3 text-base leading-relaxed text-[#9CA3AF]">
          Чесні редакційні розбори досліджень, порівняльні таблиці й практичні інструменти для натуральних атлетів.
        </p>
      </div>

      {/* Category & Tag Filters */}
      <div className="mt-8 space-y-4 border-b border-[#242933] pb-6">
        <div
          role="group"
          aria-label="Фільтр статей за категорією"
          className="inline-flex flex-wrap items-center gap-1.5 rounded-xl border border-[#242933] bg-[#161A20] p-1"
        >
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              aria-pressed={selectedCategory === cat}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                selectedCategory === cat
                  ? 'bg-[#FF5A1F] text-white'
                  : 'text-[#9CA3AF] hover:bg-[#1D222B] hover:text-[#F3F4F6]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-[#6B7280]">Теги:</span>
          {selectedTag && (
            <button
              type="button"
              onClick={() => setSelectedTag('')}
              className="rounded-md border border-[#FF5A1F] bg-[#FF5A1F]/15 px-2.5 py-1 text-xs font-medium text-[#FF7038] cursor-pointer"
            >
              Скинути «{selectedTag}» ×
            </button>
          )}
          {allTags.map((tag) => (
            <button
              key={tag}
              type="button"
              onClick={() => setSelectedTag((prev) => (prev === tag ? '' : tag))}
              className={`rounded-md border px-2.5 py-1 text-xs transition-colors cursor-pointer ${
                selectedTag === tag
                  ? 'border-[#FF5A1F] bg-[#FF5A1F] text-white'
                  : 'border-[#242933] bg-[#161A20] text-[#9CA3AF] hover:border-[#343C4A] hover:text-[#F3F4F6]'
              }`}
            >
              #{tag}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="mt-10 rounded-xl border border-[#242933] bg-[#161A20] px-6 py-12 text-center">
          <p className="font-display text-lg font-bold text-[#F3F4F6]">Статей за цим фільтром не знайдено</p>
          <button
            type="button"
            onClick={() => {
              setSelectedCategory('Усі');
              setSelectedTag('');
            }}
            className="mt-4 rounded-lg bg-[#FF5A1F] px-4 py-2 text-xs font-semibold text-white hover:bg-[#FF7038] cursor-pointer"
          >
            Показати всі статті
          </button>
        </div>
      ) : (
        <div className="mt-8 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((post) => (
            <article
              key={post.slug}
              className="group flex flex-col overflow-hidden rounded-xl border border-[#242933] bg-[#161A20] transition-colors hover:border-[#343C4A]"
            >
              <Link to={`/blog/${post.slug}`} className="block aspect-[16/10] overflow-hidden bg-[#0E1013]">
                <SafeImage
                  src={post.cover}
                  alt={post.title}
                  className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                />
              </Link>
              <div className="flex flex-1 flex-col p-5 sm:p-6">
                <div className="flex items-center gap-2 text-xs tabular-nums">
                  <span className="rounded bg-[#FF5A1F]/15 px-2 py-0.5 font-semibold text-[#FF7038]">
                    {post.category}
                  </span>
                  <span className="text-[#6B7280]" aria-hidden="true">·</span>
                  <span className="text-[#9CA3AF]">{post.readTime}</span>
                  <span className="text-[#6B7280]" aria-hidden="true">·</span>
                  <span className="text-[#6B7280]">{post.date}</span>
                </div>

                <h2 className="mt-3 font-display text-lg font-bold leading-snug text-[#F3F4F6] group-hover:text-[#FF7038] transition-colors">
                  <Link to={`/blog/${post.slug}`}>{post.title}</Link>
                </h2>

                <p className="mt-2.5 text-sm leading-relaxed text-[#9CA3AF] flex-1">
                  {post.excerpt}
                </p>

                <div className="mt-4 pt-3 border-t border-[#242933] text-xs text-[#6B7280]">
                  {post.tags.map((t) => `#${t}`).join('  ')}
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
