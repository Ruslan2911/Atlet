import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ArrowUpRight, Calculator, Dumbbell, SlidersHorizontal } from 'lucide-react';
import { siteConfig } from '../config/site';
import { blogPosts, knowledgeArticles, programs } from '../data/contentLoader';
import { useSeo } from '../hooks/useSeo';
import type { ProgramCategory } from '../types/content';
import { AdSlot } from '../components/AdSlot';
import { SafeImage } from '../components/SafeImage';

const PROGRAM_FILTERS: Array<'Усі' | ProgramCategory> = [
  'Усі',
  'Гіпертрофія',
  'Силовий цикл',
  'Рекомпозиція',
  'Для дому',
];

export function HomePage() {
  const [selectedCategory, setSelectedCategory] = useState<'Усі' | ProgramCategory>('Усі');

  useSeo({
    title: `${siteConfig.siteName} — ${siteConfig.siteTagline}`,
    description: siteConfig.siteDescription,
    type: 'website',
    image: siteConfig.heroImage,
  });

  const filteredPrograms = useMemo(() => {
    const list =
      selectedCategory === 'Усі'
        ? programs
        : programs.filter((p) => p.category === selectedCategory);
    return list.slice(0, 3);
  }, [selectedCategory]);

  const latestPosts = useMemo(() => blogPosts.slice(0, 3), []);
  const featuredKnowledge = useMemo(() => knowledgeArticles.slice(0, 2), []);

  const metrics = [
    { value: programs.length, label: 'Програми' },
    { value: blogPosts.length, label: 'Статті у блозі' },
    { value: knowledgeArticles.length, label: 'База знань' },
    { value: siteConfig.calculatorsCount, label: 'Калькулятори' },
  ];

  return (
    <div>
      {/* 1. HERO SECTION */}
      <section className="relative overflow-hidden border-b border-[#242933]/80 bg-[#0E1013]">
        <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
          <div className="grid items-stretch gap-8 lg:grid-cols-12">
            {/* Left Copy */}
            <div className="flex flex-col justify-center lg:col-span-6 lg:pr-4 z-10">
              <div className="inline-flex w-fit items-center rounded-md border border-[#FF5A1F]/30 bg-[#FF5A1F]/10 px-3 py-1 text-[11px] font-bold tracking-[0.12em] text-[#FF7038]">
                НАУКА • СИЛА • ГІПЕРТРОФІЯ
              </div>

              <h1 className="mt-5 font-display text-4xl font-black tracking-tight text-[#F3F4F6] sm:text-5xl lg:text-6xl leading-[1.06] [text-wrap:balance]">
                АТЛЕТ
              </h1>

              <p className="mt-2 font-display text-xl font-bold text-[#E5E7EB] sm:text-2xl [text-wrap:balance]">
                Створи свою найкращу форму
              </p>

              <p className="mt-4 max-w-xl text-base leading-relaxed text-[#9CA3AF]">
                Доказовий підхід до побудови тіла, сили та відновлення без міфів і зайвого шуму. Структуровані тренувальні програми, біомеханіка вправ у базі знань і чесна аналітика харчування.
              </p>

              <div className="mt-7 flex flex-wrap items-center gap-3.5">
                <Link
                  to="/programs"
                  className="inline-flex items-center gap-2 rounded-lg bg-[#FF5A1F] px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#FF7038] whitespace-nowrap shrink-0"
                >
                  <span>Каталог програм</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  to="/blog"
                  className="inline-flex items-center gap-2 rounded-lg border border-[#2A313D] bg-[#161A20] px-5 py-3 text-sm font-semibold text-[#F3F4F6] transition-colors hover:border-[#3A4354] hover:text-white whitespace-nowrap shrink-0"
                >
                  <span>Читати блог</span>
                  <ArrowUpRight className="h-4 w-4 text-[#9CA3AF]" />
                </Link>
              </div>

              {/* Dynamic Metrics Row with Vertical Dividers */}
              <div className="mt-10 grid grid-cols-2 sm:grid-cols-4 gap-y-4 gap-x-6 sm:gap-0 sm:divide-x sm:divide-[#242933] border-t border-[#242933] pt-6">
                {metrics.map((m, idx) => (
                  <div
                    key={m.label}
                    className={`${idx === 0 ? 'sm:pl-0' : 'sm:pl-5'} ${idx === metrics.length - 1 ? 'sm:pr-0' : 'sm:pr-5'}`}
                  >
                    <div className="font-display text-2xl font-extrabold text-[#FF5A1F] tabular-nums">
                      {m.value}
                    </div>
                    <div className="mt-0.5 text-xs text-[#9CA3AF]">{m.label}</div>
                  </div>
                ))}
              </div>
            </div>

            {/* Right Athletic Visual with Dark Scrim */}
            <div className="relative lg:col-span-6 min-h-[280px] sm:min-h-[360px] lg:min-h-[430px] overflow-hidden rounded-2xl border border-[#242933] bg-[#161A20]">
              <SafeImage
                src={siteConfig.heroImage}
                alt="Атлет виконує присідання зі штангою в темному залі"
                loading="eager"
                className="h-full w-full object-cover object-center"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#0E1013]/85 via-[#0E1013]/25 to-transparent"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0E1013]/85 via-transparent to-transparent"
              />
            </div>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-16 py-14">
        {/* 2. ПРОГРАМИ ТРЕНУВАНЬ */}
        <section aria-labelledby="home-programs-heading">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <h2
                id="home-programs-heading"
                className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-[#F3F4F6]"
              >
                Програми тренувань
              </h2>
              <p className="mt-1.5 text-sm text-[#9CA3AF]">
                Обирайте систему під вашу мету, графік і досвід у залі
              </p>
            </div>

            <div
              role="group"
              aria-label="Фільтр програм за категорією"
              className="flex flex-wrap items-center gap-1.5 rounded-xl border border-[#242933] bg-[#161A20] p-1"
            >
              {PROGRAM_FILTERS.map((cat) => {
                const active = selectedCategory === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setSelectedCategory(cat)}
                    aria-pressed={active}
                    className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      active
                        ? 'bg-[#FF5A1F] text-white'
                        : 'text-[#9CA3AF] hover:bg-[#1D222B] hover:text-[#F3F4F6]'
                    }`}
                  >
                    {cat}
                  </button>
                );
              })}
            </div>
          </div>

          {filteredPrograms.length === 0 ? (
            <div className="mt-7 rounded-xl border border-[#242933] bg-[#161A20] px-6 py-12 text-center">
              <p className="font-display text-lg font-bold text-[#F3F4F6]">
                Програм у категорії «{selectedCategory}» поки немає
              </p>
              <p className="mt-1.5 text-sm text-[#9CA3AF]">
                Ми готуємо нові тренувальні плани для цієї категорії. Перегляньте доступні програми в каталозі.
              </p>
              <button
                type="button"
                onClick={() => setSelectedCategory('Усі')}
                className="mt-5 inline-flex items-center gap-2 rounded-lg bg-[#FF5A1F] px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#FF7038] cursor-pointer"
              >
                Показати всі програми
              </button>
            </div>
          ) : (
            <div className="mt-7 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {filteredPrograms.map((program) => (
                <article
                  key={program.slug}
                  className="group flex flex-col overflow-hidden rounded-xl border border-[#242933] bg-[#161A20] transition-colors hover:border-[#343C4A]"
                >
                  <Link to={`/programs/${program.slug}`} className="block overflow-hidden aspect-[16/10] bg-[#0E1013]">
                    <SafeImage
                      src={program.cover}
                      alt={program.title}
                      className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                    />
                  </Link>
                  <div className="flex flex-1 flex-col p-5">
                    <div className="flex items-center gap-2 text-xs text-[#9CA3AF] tabular-nums">
                      <span className="font-semibold text-[#FF7038]">{program.category}</span>
                      <span aria-hidden="true">·</span>
                      <span>{program.durationWeeks} тижнів</span>
                      <span aria-hidden="true">·</span>
                      <span>{program.daysPerWeek} дні/тижд.</span>
                    </div>

                    <h3 className="mt-2 font-display text-lg font-bold text-[#F3F4F6] group-hover:text-white">
                      <Link to={`/programs/${program.slug}`}>{program.title}</Link>
                    </h3>

                    <p className="mt-2 text-xs text-[#9CA3AF]">
                      Рівень: <span className="font-medium text-[#D1D5DB]">{program.level}</span>
                    </p>

                    <div className="mt-5 pt-4 border-t border-[#242933]">
                      <Link
                        to={`/programs/${program.slug}`}
                        className="inline-flex items-center gap-2 rounded-lg bg-[#FF5A1F] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#FF7038] whitespace-nowrap shrink-0"
                      >
                        <span>Переглянути програму</span>
                        <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>

        {/* 3. AD SLOT BANNER */}
        <AdSlot id="home-mid-banner" variant="banner" />

        {/* 4. БЛОГ: ХАРЧУВАННЯ, ДОБАВКИ ТА НАУКА */}
        <section aria-labelledby="home-blog-heading">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h2
                id="home-blog-heading"
                className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-[#F3F4F6]"
              >
                Блог: Харчування, добавки та наука
              </h2>
              <p className="mt-1.5 text-sm text-[#9CA3AF]">
                Аналітичні матеріали з посиланнями на дослідження та практичними таблицями
              </p>
            </div>
            <Link
              to="/blog"
              className="inline-flex w-fit items-center gap-1.5 rounded-lg border border-[#242933] bg-[#161A20] px-4 py-2 text-xs font-semibold text-[#F3F4F6] transition-colors hover:border-[#FF5A1F] hover:text-white whitespace-nowrap shrink-0"
            >
              <span>Перейти до блогу</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="mt-7 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {latestPosts.map((post) => (
              <article
                key={post.slug}
                className="group flex flex-col overflow-hidden rounded-xl border border-[#242933] bg-[#161A20] transition-colors hover:border-[#343C4A]"
              >
                <Link to={`/blog/${post.slug}`} className="block overflow-hidden aspect-[16/10] bg-[#0E1013]">
                  <SafeImage
                    src={post.cover}
                    alt={post.title}
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                  />
                </Link>
                <div className="flex flex-1 flex-col p-5">
                  <div className="flex items-center gap-2 text-xs">
                    <span className="rounded bg-[#FF5A1F]/15 px-2 py-0.5 font-semibold text-[#FF7038]">
                      {post.category}
                    </span>
                    <span className="text-[#6B7280]" aria-hidden="true">·</span>
                    <span className="text-[#9CA3AF] tabular-nums">{post.readTime}</span>
                  </div>

                  <h3 className="mt-3 font-display text-lg font-bold leading-snug text-[#F3F4F6] group-hover:text-[#FF7038] transition-colors">
                    <Link to={`/blog/${post.slug}`}>{post.title}</Link>
                  </h3>

                  <p className="mt-2.5 text-sm leading-relaxed text-[#9CA3AF] line-clamp-3">
                    {post.excerpt}
                  </p>
                </div>
              </article>
            ))}
          </div>
        </section>

        {/* 5. БАЗА ЗНАНЬ (2 ГОРИЗОНТАЛЬНІ КАРТКИ В РЯД НА ДЕСКТОПІ) */}
        <section aria-labelledby="home-knowledge-heading">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h2
                id="home-knowledge-heading"
                className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-[#F3F4F6]"
              >
                База знань: терміни, техніка та помилки
              </h2>
              <p className="mt-1.5 text-sm text-[#9CA3AF]">
                Біомеханіка ключових вправ, розбір типових помилок і словник атлета
              </p>
            </div>
            <Link
              to="/knowledge"
              className="inline-flex w-fit items-center gap-1.5 rounded-lg border border-[#242933] bg-[#161A20] px-4 py-2 text-xs font-semibold text-[#F3F4F6] transition-colors hover:border-[#FF5A1F] hover:text-white whitespace-nowrap shrink-0"
            >
              <span>Уся база знань</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="mt-7 grid gap-6 lg:grid-cols-2">
            {featuredKnowledge.map((item) => (
              <article
                key={item.slug}
                className="group flex flex-col sm:flex-row overflow-hidden rounded-xl border border-[#242933] bg-[#161A20] transition-colors hover:border-[#343C4A]"
              >
                <Link
                  to={`/knowledge/${item.slug}`}
                  className="block sm:w-52 md:w-56 shrink-0 aspect-[16/10] sm:aspect-auto bg-[#0E1013] overflow-hidden"
                >
                  <SafeImage
                    src={item.cover}
                    alt={item.title}
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                  />
                </Link>
                <div className="flex flex-1 flex-col justify-center p-5">
                  <div className="text-xs font-semibold text-[#FF7038]">
                    {item.categoryLabel}
                  </div>
                  <h3 className="mt-1.5 font-display text-base sm:text-lg font-bold leading-snug text-[#F3F4F6] group-hover:text-[#FF7038] transition-colors">
                    <Link to={`/knowledge/${item.slug}`}>{item.title}</Link>
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#9CA3AF] line-clamp-2">
                    {item.summary}
                  </p>
                </div>
              </article>
            ))}
          </div>
        </section>

        {/* 6. ШВИДКІ ІНСТРУМЕНТИ */}
        <section aria-labelledby="home-tools-heading">
          <h2
            id="home-tools-heading"
            className="font-display text-xl sm:text-2xl font-extrabold tracking-tight text-[#F3F4F6]"
          >
            Швидкі інструменти
          </h2>

          <div className="mt-5 grid gap-4 md:grid-cols-3">
            <Link
              to="/calculators?tab=kbju"
              className="group flex items-center justify-between gap-4 rounded-xl border border-[#242933] bg-[#161A20] p-5 transition-colors hover:border-[#FF5A1F]"
            >
              <div className="flex items-center gap-4">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-[#FF5A1F]/15 text-[#FF5A1F]">
                  <Calculator className="h-5 w-5" />
                </div>
                <div>
                  <div className="font-display text-sm sm:text-base font-bold text-[#F3F4F6] group-hover:text-white">
                    Розрахувати КБЖВ
                  </div>
                  <div className="text-xs text-[#9CA3AF] mt-0.5">Калорії та білок за формулою</div>
                </div>
              </div>
              <ArrowRight className="h-4 w-4 text-[#9CA3AF] transition-transform group-hover:translate-x-0.5 group-hover:text-[#FF5A1F] shrink-0" />
            </Link>

            <Link
              to="/calculators?tab=1rm"
              className="group flex items-center justify-between gap-4 rounded-xl border border-[#242933] bg-[#161A20] p-5 transition-colors hover:border-[#FF5A1F]"
            >
              <div className="flex items-center gap-4">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-[#FF5A1F]/15 text-[#FF5A1F]">
                  <Dumbbell className="h-5 w-5" />
                </div>
                <div>
                  <div className="font-display text-sm sm:text-base font-bold text-[#F3F4F6] group-hover:text-white">
                    Калькулятор 1RM
                  </div>
                  <div className="text-xs text-[#9CA3AF] mt-0.5">Одноповторний максимум і %</div>
                </div>
              </div>
              <ArrowRight className="h-4 w-4 text-[#9CA3AF] transition-transform group-hover:translate-x-0.5 group-hover:text-[#FF5A1F] shrink-0" />
            </Link>

            <Link
              to="/calculators?tab=split"
              className="group flex items-center justify-between gap-4 rounded-xl border border-[#242933] bg-[#161A20] p-5 transition-colors hover:border-[#FF5A1F]"
            >
              <div className="flex items-center gap-4">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-[#FF5A1F]/15 text-[#FF5A1F]">
                  <SlidersHorizontal className="h-5 w-5" />
                </div>
                <div>
                  <div className="font-display text-sm sm:text-base font-bold text-[#F3F4F6] group-hover:text-white">
                    Конструктор спліту
                  </div>
                  <div className="text-xs text-[#9CA3AF] mt-0.5">Підбір схеми тренувань</div>
                </div>
              </div>
              <ArrowRight className="h-4 w-4 text-[#9CA3AF] transition-transform group-hover:translate-x-0.5 group-hover:text-[#FF5A1F] shrink-0" />
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
}
