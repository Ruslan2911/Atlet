import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Calendar, CheckCircle2, Dumbbell, Layers, Target } from 'lucide-react';
import {
  getBlogPostBySlug,
  getKnowledgeBySlug,
  getProgramBySlug,
} from '../data/contentLoader';
import { useSeo } from '../hooks/useSeo';
import { SafeImage } from '../components/SafeImage';
import { NotFoundPage } from './NotFoundPage';

export function ProgramDetailPage() {
  const { slug } = useParams();
  const program = getProgramBySlug(slug);

  useSeo({
    title: program ? program.title : 'Програму не знайдено',
    description: program?.summary,
    type: 'article',
    image: program?.cover,
  });

  if (!program) {
    return <NotFoundPage />;
  }

  const relatedBlog = (program.relatedBlogSlugs || [])
    .map((s) => getBlogPostBySlug(s))
    .filter((item): item is NonNullable<typeof item> => Boolean(item));

  const relatedKnowledge = (program.relatedKnowledgeSlugs || [])
    .map((s) => getKnowledgeBySlug(s))
    .filter((item): item is NonNullable<typeof item> => Boolean(item));

  return (
    <article className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
      <Link
        to="/programs"
        className="inline-flex items-center gap-1.5 text-xs font-medium text-[#9CA3AF] hover:text-[#FF7038] transition-colors"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        <span>Назад до каталогу програм</span>
      </Link>

      {/* Header + Cover */}
      <div className="mt-6 grid gap-8 lg:grid-cols-12 items-start">
        <div className="lg:col-span-7 space-y-4">
          <div className="text-xs font-bold tracking-wide text-[#FF7038]">
            {program.category} · {program.equipment}
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-[#F3F4F6] [text-wrap:balance]">
            {program.title}
          </h1>
          <p className="text-base leading-relaxed text-[#D1D5DB]">
            {program.description}
          </p>

          <dl className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2 tabular-nums">
            <div className="rounded-xl border border-[#242933] bg-[#161A20] p-3.5">
              <dt className="text-[11px] text-[#9CA3AF] flex items-center gap-1">
                <Calendar className="h-3.5 w-3.5 text-[#FF5A1F]" /> Тривалість
              </dt>
              <dd className="mt-1 font-display text-base font-bold text-[#F3F4F6]">
                {program.durationWeeks} тижнів
              </dd>
            </div>
            <div className="rounded-xl border border-[#242933] bg-[#161A20] p-3.5">
              <dt className="text-[11px] text-[#9CA3AF] flex items-center gap-1">
                <Layers className="h-3.5 w-3.5 text-[#FF5A1F]" /> Частота
              </dt>
              <dd className="mt-1 font-display text-base font-bold text-[#F3F4F6]">
                {program.daysPerWeek} дні/тижд.
              </dd>
            </div>
            <div className="rounded-xl border border-[#242933] bg-[#161A20] p-3.5">
              <dt className="text-[11px] text-[#9CA3AF] flex items-center gap-1">
                <Target className="h-3.5 w-3.5 text-[#FF5A1F]" /> Рівень
              </dt>
              <dd className="mt-1 font-display text-base font-bold text-[#F3F4F6]">
                {program.level}
              </dd>
            </div>
            <div className="rounded-xl border border-[#242933] bg-[#161A20] p-3.5">
              <dt className="text-[11px] text-[#9CA3AF] flex items-center gap-1">
                <Dumbbell className="h-3.5 w-3.5 text-[#FF5A1F]" /> Умови
              </dt>
              <dd className="mt-1 font-display text-base font-bold text-[#F3F4F6]">
                {program.equipment}
              </dd>
            </div>
          </dl>

          <div className="rounded-xl border border-[#242933] bg-[#161A20] p-4 text-sm text-[#D1D5DB]">
            <span className="font-semibold text-[#F3F4F6]">Головна ціль: </span>
            {program.goal}
          </div>
        </div>

        <div className="lg:col-span-5 overflow-hidden rounded-xl border border-[#242933] bg-[#161A20] aspect-[4/3]">
          <SafeImage
            src={program.cover}
            alt={program.title}
            loading="eager"
            className="h-full w-full object-cover"
          />
        </div>
      </div>

      {/* Weekly Split Tables */}
      <section className="mt-12 space-y-6">
        <div>
          <h2 className="font-display text-2xl font-extrabold text-[#F3F4F6]">
            Тижневий спліт і склад тренувань
          </h2>
          <p className="mt-1 text-sm text-[#9CA3AF]">
            Виконуйте 2–3 розминочних підходи перед першою базовою вправою кожного дня.
          </p>
        </div>

        <div className="space-y-6">
          {program.weeklySplit.map((day) => (
            <div
              key={day.day}
              className="overflow-hidden rounded-xl border border-[#242933] bg-[#161A20]"
            >
              <div className="border-b border-[#242933] bg-[#1D222B] px-5 py-4">
                <h3 className="font-display text-base sm:text-lg font-bold text-[#F3F4F6]">
                  {day.day}
                </h3>
                <p className="mt-0.5 text-xs text-[#9CA3AF]">{day.focus}</p>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-sm tabular-nums">
                  <thead>
                    <tr className="border-b border-[#242933] text-left text-xs font-semibold text-[#9CA3AF]">
                      <th className="px-5 py-3">Вправа</th>
                      <th className="px-4 py-3 whitespace-nowrap">Підходи</th>
                      <th className="px-4 py-3 whitespace-nowrap">Повторення</th>
                      <th className="px-4 py-3 whitespace-nowrap">RIR</th>
                      <th className="px-4 py-3 whitespace-nowrap">Відпочинок</th>
                    </tr>
                  </thead>
                  <tbody>
                    {day.exercises.map((ex, index) => (
                      <tr
                        key={`${day.day}-${index}`}
                        className="border-t border-[#242933]/80 text-[#D1D5DB]"
                      >
                        <td className="px-5 py-3 font-medium text-[#F3F4F6]">{ex.name}</td>
                        <td className="px-4 py-3">{ex.sets}</td>
                        <td className="px-4 py-3">{ex.reps}</td>
                        <td className="px-4 py-3 font-semibold text-[#FF7038]">{ex.rir}</td>
                        <td className="px-4 py-3 text-[#9CA3AF]">{ex.rest}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Progression Logic */}
      <section className="mt-12 rounded-xl border border-[#242933] bg-[#161A20] p-6 sm:p-8">
        <h2 className="font-display text-xl sm:text-2xl font-extrabold text-[#F3F4F6]">
          Логіка прогресії навантажень
        </h2>
        <ul className="mt-5 space-y-3.5">
          {program.progressionLogic.map((step, idx) => (
            <li key={idx} className="flex items-start gap-3 text-sm leading-relaxed text-[#D1D5DB]">
              <CheckCircle2 className="mt-0.5 h-4.5 w-4.5 shrink-0 text-[#FF5A1F]" />
              <span>{step}</span>
            </li>
          ))}
        </ul>
      </section>

      {/* Related Blog & Knowledge */}
      {(relatedBlog.length > 0 || relatedKnowledge.length > 0) && (
        <section className="mt-12 space-y-5">
          <h2 className="font-display text-xl font-extrabold text-[#F3F4F6]">
            Рекомендовані матеріали до цієї програми
          </h2>
          <div className="grid gap-4 sm:grid-cols-2">
            {relatedBlog.map((post) => (
              <Link
                key={post.slug}
                to={`/blog/${post.slug}`}
                className="group flex flex-col justify-between rounded-xl border border-[#242933] bg-[#161A20] p-5 transition-colors hover:border-[#FF5A1F]"
              >
                <div>
                  <div className="text-xs font-semibold text-[#FF7038]">
                    Блог · {post.category}
                  </div>
                  <h3 className="mt-1.5 font-display text-base font-bold text-[#F3F4F6] group-hover:text-white">
                    {post.title}
                  </h3>
                  <p className="mt-1.5 text-xs text-[#9CA3AF] line-clamp-2">{post.excerpt}</p>
                </div>
                <span className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-[#FF7038]">
                  Читати статтю <ArrowRight className="h-3.5 w-3.5" />
                </span>
              </Link>
            ))}

            {relatedKnowledge.map((item) => (
              <Link
                key={item.slug}
                to={`/knowledge/${item.slug}`}
                className="group flex flex-col justify-between rounded-xl border border-[#242933] bg-[#161A20] p-5 transition-colors hover:border-[#FF5A1F]"
              >
                <div>
                  <div className="text-xs font-semibold text-[#FF7038]">
                    База знань · {item.categoryLabel}
                  </div>
                  <h3 className="mt-1.5 font-display text-base font-bold text-[#F3F4F6] group-hover:text-white">
                    {item.title}
                  </h3>
                  <p className="mt-1.5 text-xs text-[#9CA3AF] line-clamp-2">{item.summary}</p>
                </div>
                <span className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-[#FF7038]">
                  Відкрити розбір <ArrowRight className="h-3.5 w-3.5" />
                </span>
              </Link>
            ))}
          </div>
        </section>
      )}
    </article>
  );
}
