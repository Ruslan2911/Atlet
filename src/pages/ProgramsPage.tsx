import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Calendar, Layers, Target } from 'lucide-react';
import { programs } from '../data/contentLoader';
import { useSeo } from '../hooks/useSeo';
import type { ProgramCategory, ProgramLevel } from '../types/content';
import { SafeImage } from '../components/SafeImage';

const CATEGORIES: Array<'Усі' | ProgramCategory> = [
  'Усі',
  'Гіпертрофія',
  'Силовий цикл',
  'Рекомпозиція',
  'Для дому',
];

const LEVELS: Array<'Усі' | ProgramLevel> = ['Усі', 'Початковий', 'Середній', 'Просунутий'];

export function ProgramsPage() {
  const [category, setCategory] = useState<'Усі' | ProgramCategory>('Усі');
  const [level, setLevel] = useState<'Усі' | ProgramLevel>('Усі');

  useSeo({
    title: 'Програми тренувань та спліти',
    description:
      'Каталог доказових тренувальних програм із бодібілдингу: гіпертрофія, силові цикли, рекомпозиція тіла та плани для дому.',
  });

  const filtered = useMemo(() => {
    return programs.filter((p) => {
      const catMatch = category === 'Усі' || p.category === category;
      const lvlMatch = level === 'Усі' || p.level === level;
      return catMatch && lvlMatch;
    });
  }, [category, level]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="max-w-3xl">
        <h1 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-[#F3F4F6]">
          Програми тренувань та спліти
        </h1>
        <p className="mt-3 text-base leading-relaxed text-[#9CA3AF]">
          Усі тренувальні плани й тижневі спліти зібрані в одному каталозі. Кожна програма містить розклад за днями, робочі підходи, діапазони повторень, орієнтир RIR та зрозумілу логіку прогресії.
        </p>
      </div>

      {/* Filters */}
      <div className="mt-8 flex flex-col gap-4 md:flex-row md:items-center md:justify-between border-b border-[#242933] pb-6">
        <div
          role="group"
          aria-label="Фільтр за категорією"
          className="flex flex-wrap items-center gap-1.5 rounded-xl border border-[#242933] bg-[#161A20] p-1"
        >
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              aria-pressed={category === cat}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                category === cat
                  ? 'bg-[#FF5A1F] text-white'
                  : 'text-[#9CA3AF] hover:bg-[#1D222B] hover:text-[#F3F4F6]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <label htmlFor="program-level-filter" className="text-xs font-medium text-[#9CA3AF]">
            Рівень:
          </label>
          <select
            id="program-level-filter"
            value={level}
            onChange={(e) => setLevel(e.target.value as 'Усі' | ProgramLevel)}
            className="rounded-lg border border-[#242933] bg-[#161A20] px-3 py-2 text-xs font-medium text-[#F3F4F6] focus:border-[#FF5A1F] focus:outline-none"
          >
            {LEVELS.map((lvl) => (
              <option key={lvl} value={lvl}>
                {lvl}
              </option>
            ))}
          </select>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="mt-10 rounded-xl border border-[#242933] bg-[#161A20] px-6 py-14 text-center">
          <h2 className="font-display text-xl font-bold text-[#F3F4F6]">
            За обраними фільтрами програм не знайдено
          </h2>
          <p className="mt-2 text-sm text-[#9CA3AF]">
            Спробуйте змінити категорію або скинути фільтр рівня підготовки.
          </p>
          <button
            type="button"
            onClick={() => {
              setCategory('Усі');
              setLevel('Усі');
            }}
            className="mt-5 rounded-lg bg-[#FF5A1F] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#FF7038] cursor-pointer"
          >
            Показати всі програми
          </button>
        </div>
      ) : (
        <div className="mt-8 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((program) => (
            <article
              key={program.slug}
              className="group flex flex-col overflow-hidden rounded-xl border border-[#242933] bg-[#161A20] transition-colors hover:border-[#343C4A]"
            >
              <Link to={`/programs/${program.slug}`} className="block aspect-[16/10] overflow-hidden bg-[#0E1013]">
                <SafeImage
                  src={program.cover}
                  alt={program.title}
                  className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                />
              </Link>
              <div className="flex flex-1 flex-col p-6">
                <div className="text-xs font-semibold text-[#FF7038]">{program.category}</div>
                <h2 className="mt-1.5 font-display text-xl font-bold text-[#F3F4F6]">
                  <Link to={`/programs/${program.slug}`} className="hover:text-white">
                    {program.title}
                  </Link>
                </h2>
                <p className="mt-2.5 text-sm leading-relaxed text-[#9CA3AF] flex-1">
                  {program.summary}
                </p>

                <dl className="mt-5 grid grid-cols-3 gap-2 border-t border-[#242933] pt-4 text-xs tabular-nums">
                  <div>
                    <dt className="text-[#6B7280] flex items-center gap-1">
                      <Calendar className="h-3.5 w-3.5 text-[#FF5A1F]" /> Цикл
                    </dt>
                    <dd className="mt-0.5 font-semibold text-[#F3F4F6]">{program.durationWeeks} тиж.</dd>
                  </div>
                  <div>
                    <dt className="text-[#6B7280] flex items-center gap-1">
                      <Layers className="h-3.5 w-3.5 text-[#FF5A1F]" /> Частота
                    </dt>
                    <dd className="mt-0.5 font-semibold text-[#F3F4F6]">{program.daysPerWeek} дні/тижд.</dd>
                  </div>
                  <div>
                    <dt className="text-[#6B7280] flex items-center gap-1">
                      <Target className="h-3.5 w-3.5 text-[#FF5A1F]" /> Рівень
                    </dt>
                    <dd className="mt-0.5 font-semibold text-[#F3F4F6]">{program.level}</dd>
                  </div>
                </dl>

                <div className="mt-5">
                  <Link
                    to={`/programs/${program.slug}`}
                    className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#FF5A1F] px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#FF7038]"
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
    </div>
  );
}
