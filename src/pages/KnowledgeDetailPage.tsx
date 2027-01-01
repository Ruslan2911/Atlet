import { Link, useParams } from 'react-router-dom';
import { AlertTriangle, ArrowLeft, ArrowRight, Repeat, Target } from 'lucide-react';
import { getKnowledgeBySlug, knowledgeArticles } from '../data/contentLoader';
import { useSeo } from '../hooks/useSeo';
import { MarkdownRenderer } from '../components/MarkdownRenderer';
import { SafeImage } from '../components/SafeImage';
import { NotFoundPage } from './NotFoundPage';

export function KnowledgeDetailPage() {
  const { slug } = useParams();
  const article = getKnowledgeBySlug(slug);

  useSeo({
    title: article ? article.title : 'Матеріал не знайдено',
    description: article?.summary,
    type: 'article',
    image: article?.cover,
  });

  if (!article) {
    return <NotFoundPage />;
  }

  const related = (article.relatedSlugs || [])
    .map((s) => getKnowledgeBySlug(s))
    .filter((item): item is NonNullable<typeof item> => Boolean(item));

  const fallbackRelated =
    related.length > 0
      ? related
      : knowledgeArticles.filter((k) => k.slug !== article.slug).slice(0, 2);

  return (
    <article className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <Link
        to="/knowledge"
        className="inline-flex items-center gap-1.5 text-xs font-medium text-[#9CA3AF] hover:text-[#FF7038] transition-colors"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        <span>Уся база знань</span>
      </Link>

      <header className="mt-6">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="font-semibold text-[#FF7038]">{article.categoryLabel}</span>
          <span className="text-[#6B7280]" aria-hidden="true">·</span>
          <span className="text-[#9CA3AF] tabular-nums">{article.date}</span>
          {article.tags.length > 0 && (
            <>
              <span className="text-[#6B7280]" aria-hidden="true">·</span>
              <span className="text-[#9CA3AF]">{article.tags.join(' · ')}</span>
            </>
          )}
        </div>

        <h1 className="mt-3 font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-[#F3F4F6] [text-wrap:balance]">
          {article.title}
        </h1>

        <p className="mt-4 text-base leading-relaxed text-[#9CA3AF]">
          {article.summary}
        </p>

        <div className="mt-6 overflow-hidden rounded-xl border border-[#242933] bg-[#161A20] aspect-[16/10]">
          <SafeImage
            src={article.cover}
            alt={article.title}
            loading="eager"
            className="h-full w-full object-cover"
          />
        </div>
      </header>

      {/* Optional structured callout blocks */}
      {article.muscles && article.muscles.length > 0 && (
        <section className="mt-8 rounded-xl border border-[#242933] bg-[#161A20] p-5 sm:p-6">
          <h2 className="flex items-center gap-2 font-display text-base font-bold text-[#F3F4F6]">
            <Target className="h-4.5 w-4.5 text-[#FF5A1F]" />
            <span>Цільові м’язи</span>
          </h2>
          <ul className="mt-3 grid gap-2 sm:grid-cols-2 text-sm text-[#D1D5DB]">
            {article.muscles.map((m, idx) => (
              <li key={idx} className="rounded-lg border border-[#242933] bg-[#0E1013] px-3.5 py-2">
                {m}
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* Main Markdown body */}
      <div className="mt-8">
        <MarkdownRenderer content={article.body} />
      </div>

      {/* Optional Mistakes */}
      {article.mistakes && article.mistakes.length > 0 && (
        <section className="mt-10 rounded-xl border border-[#242933] bg-[#161A20] p-5 sm:p-6">
          <h2 className="flex items-center gap-2 font-display text-base font-bold text-[#F3F4F6]">
            <AlertTriangle className="h-4.5 w-4.5 text-[#FF5A1F]" />
            <span>Типові помилки</span>
          </h2>
          <ul className="mt-3 space-y-2.5 text-sm leading-relaxed text-[#D1D5DB]">
            {article.mistakes.map((err, idx) => (
              <li key={idx} className="flex items-start gap-2.5">
                <span className="mt-1 text-xs font-bold text-[#FF7038] tabular-nums">
                  {idx + 1}.
                </span>
                <span>{err}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* Optional Alternatives */}
      {article.alternatives && article.alternatives.length > 0 && (
        <section className="mt-6 rounded-xl border border-[#242933] bg-[#161A20] p-5 sm:p-6">
          <h2 className="flex items-center gap-2 font-display text-base font-bold text-[#F3F4F6]">
            <Repeat className="h-4.5 w-4.5 text-[#FF5A1F]" />
            <span>Альтернативи</span>
          </h2>
          <ul className="mt-3 space-y-2 text-sm leading-relaxed text-[#D1D5DB]">
            {article.alternatives.map((alt, idx) => (
              <li key={idx} className="rounded-lg border border-[#242933] bg-[#0E1013] px-4 py-2.5">
                {alt}
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* Related Knowledge */}
      {fallbackRelated.length > 0 && (
        <section className="mt-12 border-t border-[#242933] pt-8">
          <h2 className="font-display text-xl font-extrabold text-[#F3F4F6]">
            Пов’язані матеріали бази знань
          </h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            {fallbackRelated.map((item) => (
              <Link
                key={item.slug}
                to={`/knowledge/${item.slug}`}
                className="group rounded-xl border border-[#242933] bg-[#161A20] p-5 transition-colors hover:border-[#FF5A1F]"
              >
                <div className="text-xs font-semibold text-[#FF7038]">{item.categoryLabel}</div>
                <h3 className="mt-1.5 font-display text-base font-bold text-[#F3F4F6] group-hover:text-white">
                  {item.title}
                </h3>
                <span className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-[#9CA3AF] group-hover:text-[#FF7038]">
                  Перейти <ArrowRight className="h-3.5 w-3.5" />
                </span>
              </Link>
            ))}
          </div>
        </section>
      )}
    </article>
  );
}
