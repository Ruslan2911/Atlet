import { useMemo } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, List } from 'lucide-react';
import { blogPosts, getBlogPostBySlug } from '../data/contentLoader';
import { useSeo } from '../hooks/useSeo';
import { extractHeadings } from '../utils/transliterate';
import { MarkdownRenderer } from '../components/MarkdownRenderer';
import { PartnerBlock } from '../components/PartnerBlock';
import { EmbeddedCalculator } from '../components/calculators/EmbeddedCalculator';
import { SafeImage } from '../components/SafeImage';
import { NotFoundPage } from './NotFoundPage';

export function BlogDetailPage() {
  const { slug } = useParams();
  const post = getBlogPostBySlug(slug);

  useSeo({
    title: post ? post.title : 'Статтю не знайдено',
    description: post?.excerpt,
    type: 'article',
    image: post?.cover,
  });

  const headings = useMemo(() => (post ? extractHeadings(post.body) : []), [post]);

  if (!post) {
    return <NotFoundPage />;
  }

  const related = (post.relatedSlugs || [])
    .map((s) => getBlogPostBySlug(s))
    .filter((item): item is NonNullable<typeof item> => Boolean(item));

  const nextToRead =
    related.length > 0
      ? related
      : blogPosts.filter((p) => p.slug !== post.slug).slice(0, 2);

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-[720px] lg:mx-0">
        <Link
          to="/blog"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[#9CA3AF] hover:text-[#FF7038] transition-colors"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Усі статті блогу</span>
        </Link>
      </div>

      <div className="mt-6 grid gap-10 lg:grid-cols-12 items-start">
        {/* Main Reading Column (~720px) */}
        <article className="lg:col-span-8 max-w-[720px]">
          <header>
            <div className="flex flex-wrap items-center gap-2 text-xs tabular-nums">
              <span className="rounded bg-[#FF5A1F]/15 px-2.5 py-0.5 font-semibold text-[#FF7038]">
                {post.category}
              </span>
              <span className="text-[#6B7280]" aria-hidden="true">·</span>
              <span className="text-[#9CA3AF]">{post.readTime} читання</span>
              <span className="text-[#6B7280]" aria-hidden="true">·</span>
              <time dateTime={post.date} className="text-[#9CA3AF]">
                {post.date}
              </time>
            </div>

            <h1 className="mt-3.5 font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-[#F3F4F6] leading-[1.15] [text-wrap:balance]">
              {post.title}
            </h1>

            <p className="mt-4 text-base sm:text-lg leading-relaxed text-[#9CA3AF]">
              {post.excerpt}
            </p>

            <div className="mt-6 overflow-hidden rounded-xl border border-[#242933] bg-[#161A20] aspect-[16/10]">
              <SafeImage
                src={post.cover}
                alt={post.title}
                loading="eager"
                className="h-full w-full object-cover"
              />
            </div>
          </header>

          {/* Mobile TOC */}
          {headings.length > 0 && (
            <nav
              aria-label="Зміст статті"
              className="mt-7 rounded-xl border border-[#242933] bg-[#161A20] p-4 lg:hidden"
            >
              <div className="flex items-center gap-2 font-display text-xs font-bold uppercase tracking-wider text-[#F3F4F6]">
                <List className="h-4 w-4 text-[#FF5A1F]" />
                <span>Зміст статті</span>
              </div>
              <ul className="mt-3 space-y-1.5 text-sm">
                {headings.map((h) => (
                  <li key={h.id} className={h.level === 3 ? 'pl-4' : ''}>
                    <a
                      href={`#${h.id}`}
                      className="text-[#9CA3AF] hover:text-[#FF7038] transition-colors"
                    >
                      {h.text}
                    </a>
                  </li>
                ))}
              </ul>
            </nav>
          )}

          {/* Markdown Body with in-article AdSlot after 2 paragraphs */}
          <div className="mt-8">
            <MarkdownRenderer
              content={post.body}
              insertAdAfterParagraph={2}
              adSlotId={`blog-${post.slug}-mid`}
            />
          </div>

          {/* Optional Native Partner Block */}
          {post.sponsor && <PartnerBlock partner={post.sponsor} />}

          {/* Optional Embedded Calculator Widget */}
          <EmbeddedCalculator widget={post.widget} />

          {/* Tags */}
          {post.tags.length > 0 && (
            <div className="mt-8 border-t border-[#242933] pt-5 flex flex-wrap items-center gap-2 text-xs text-[#9CA3AF]">
              <span className="font-semibold text-[#D1D5DB]">Теги:</span>
              {post.tags.map((tag) => (
                <span key={tag} className="text-[#9CA3AF]">
                  #{tag}
                </span>
              ))}
            </div>
          )}

          {/* What to read next */}
          {nextToRead.length > 0 && (
            <section className="mt-12 border-t border-[#242933] pt-8">
              <h2 className="font-display text-xl font-extrabold text-[#F3F4F6]">
                Що почитати далі
              </h2>
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                {nextToRead.map((item) => (
                  <Link
                    key={item.slug}
                    to={`/blog/${item.slug}`}
                    className="group flex flex-col justify-between rounded-xl border border-[#242933] bg-[#161A20] p-5 transition-colors hover:border-[#FF5A1F]"
                  >
                    <div>
                      <div className="text-xs font-semibold text-[#FF7038]">
                        {item.category} · {item.readTime}
                      </div>
                      <h3 className="mt-1.5 font-display text-base font-bold text-[#F3F4F6] group-hover:text-white">
                        {item.title}
                      </h3>
                    </div>
                    <span className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-[#9CA3AF] group-hover:text-[#FF7038]">
                      Читати далі <ArrowRight className="h-3.5 w-3.5" />
                    </span>
                  </Link>
                ))}
              </div>
            </section>
          )}
        </article>

        {/* Desktop Sticky TOC Sidebar */}
        {headings.length > 0 && (
          <aside className="hidden lg:block lg:col-span-4 sticky top-24">
            <nav
              aria-label="Зміст статті"
              className="rounded-xl border border-[#242933] bg-[#161A20] p-5"
            >
              <div className="flex items-center gap-2 font-display text-xs font-bold uppercase tracking-wider text-[#F3F4F6]">
                <List className="h-4 w-4 text-[#FF5A1F]" />
                <span>Зміст статті</span>
              </div>
              <ul className="mt-3.5 space-y-2 text-sm">
                {headings.map((h) => (
                  <li key={h.id} className={h.level === 3 ? 'pl-3.5 text-xs' : ''}>
                    <a
                      href={`#${h.id}`}
                      className="block leading-snug text-[#9CA3AF] hover:text-[#FF7038] transition-colors"
                    >
                      {h.text}
                    </a>
                  </li>
                ))}
              </ul>
            </nav>
          </aside>
        )}
      </div>
    </div>
  );
}
