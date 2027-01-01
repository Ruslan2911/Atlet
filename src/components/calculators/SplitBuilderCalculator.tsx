import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, SlidersHorizontal } from 'lucide-react';
import { programs } from '../../data/contentLoader';
import type { EquipmentType, ProgramLevel } from '../../types/content';
import { recommendSplit, type SplitGoal } from '../../utils/calculators';

interface SplitBuilderCalculatorProps {
  compact?: boolean;
}

const DAYS_OPTIONS = [2, 3, 4, 5, 6];
const LEVELS: ProgramLevel[] = ['Початковий', 'Середній', 'Просунутий'];
const GOALS: Array<{ value: SplitGoal; label: string }> = [
  { value: 'hypertrophy', label: 'Гіпертрофія (маса)' },
  { value: 'strength', label: 'Силовий цикл' },
  { value: 'recomposition', label: 'Рекомпозиція / рельєф' },
];
const EQUIPMENT: EquipmentType[] = ['Зал', 'Дім'];

export function SplitBuilderCalculator({ compact = false }: SplitBuilderCalculatorProps) {
  const [daysPerWeek, setDaysPerWeek] = useState<number>(4);
  const [level, setLevel] = useState<ProgramLevel>('Середній');
  const [goal, setGoal] = useState<SplitGoal>('hypertrophy');
  const [equipment, setEquipment] = useState<EquipmentType>('Зал');

  const recommendation = useMemo(
    () => recommendSplit({ daysPerWeek, level, goal, equipment }, programs),
    [daysPerWeek, level, goal, equipment]
  );

  return (
    <section className={`rounded-xl border border-[#242933] bg-[#161A20] ${compact ? 'p-5' : 'p-6 sm:p-8'}`}>
      <div className="flex items-start justify-between gap-4 pb-5 border-b border-[#242933]">
        <div>
          <h3 className="font-display text-lg sm:text-xl font-bold text-[#F3F4F6]">
            Конструктор спліту та підбір програми
          </h3>
          <p className="mt-1 text-sm text-[#9CA3AF]">
            Оберіть частоту тренувань, досвід, мету та умови — отримайте оптимальну структуру тижня й посилання на готову програму.
          </p>
        </div>
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#FF5A1F]/15 text-[#FF5A1F]">
          <SlidersHorizontal className="h-5 w-5" />
        </div>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-12">
        <div className="space-y-5 lg:col-span-6">
          <div>
            <span className="block text-xs font-semibold text-[#D1D5DB] mb-2">
              Тренувань на тиждень
            </span>
            <div className="grid grid-cols-5 gap-2">
              {DAYS_OPTIONS.map((days) => (
                <button
                  key={days}
                  type="button"
                  onClick={() => setDaysPerWeek(days)}
                  className={`rounded-lg border py-2 text-sm font-semibold tabular-nums transition-colors cursor-pointer ${
                    daysPerWeek === days
                      ? 'border-[#FF5A1F] bg-[#FF5A1F] text-white'
                      : 'border-[#242933] bg-[#0E1013] text-[#9CA3AF] hover:text-[#F3F4F6]'
                  }`}
                >
                  {days}
                </button>
              ))}
            </div>
          </div>

          <div>
            <span className="block text-xs font-semibold text-[#D1D5DB] mb-2">
              Рівень підготовки
            </span>
            <div className="grid grid-cols-3 gap-2">
              {LEVELS.map((lvl) => (
                <button
                  key={lvl}
                  type="button"
                  onClick={() => setLevel(lvl)}
                  className={`rounded-lg border px-3 py-2 text-xs sm:text-sm font-medium transition-colors cursor-pointer ${
                    level === lvl
                      ? 'border-[#FF5A1F] bg-[#FF5A1F]/15 text-white'
                      : 'border-[#242933] bg-[#0E1013] text-[#9CA3AF] hover:text-[#F3F4F6]'
                  }`}
                >
                  {lvl}
                </button>
              ))}
            </div>
          </div>

          <div>
            <span className="block text-xs font-semibold text-[#D1D5DB] mb-2">
              Пріоритетна мета
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {GOALS.map((g) => (
                <button
                  key={g.value}
                  type="button"
                  onClick={() => setGoal(g.value)}
                  className={`rounded-lg border px-3 py-2 text-xs sm:text-sm font-medium transition-colors cursor-pointer ${
                    goal === g.value
                      ? 'border-[#FF5A1F] bg-[#FF5A1F]/15 text-white'
                      : 'border-[#242933] bg-[#0E1013] text-[#9CA3AF] hover:text-[#F3F4F6]'
                  }`}
                >
                  {g.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <span className="block text-xs font-semibold text-[#D1D5DB] mb-2">
              Доступне обладнання
            </span>
            <div className="grid grid-cols-2 gap-2">
              {EQUIPMENT.map((eq) => (
                <button
                  key={eq}
                  type="button"
                  onClick={() => setEquipment(eq)}
                  className={`rounded-lg border px-3 py-2 text-sm font-medium transition-colors cursor-pointer ${
                    equipment === eq
                      ? 'border-[#FF5A1F] bg-[#FF5A1F]/15 text-white'
                      : 'border-[#242933] bg-[#0E1013] text-[#9CA3AF] hover:text-[#F3F4F6]'
                  }`}
                >
                  {eq === 'Зал' ? 'Тренажерний зал' : 'Домашні тренування'}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="lg:col-span-6 rounded-xl border border-[#242933] bg-[#0E1013] p-5 flex flex-col justify-between gap-5">
          <div className="space-y-4">
            <div>
              <div className="text-xs font-semibold text-[#FF7038]">Рекомендований спліт</div>
              <h4 className="mt-1 font-display text-xl font-bold text-[#F3F4F6]">
                {recommendation.splitName}
              </h4>
              <p className="mt-2 text-sm leading-relaxed text-[#9CA3AF]">
                {recommendation.rationale}
              </p>
            </div>

            <div className="pt-3 border-t border-[#242933]">
              <div className="text-xs font-semibold text-[#D1D5DB] mb-2">Розклад тижня</div>
              <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {recommendation.schedule.map((item) => (
                  <li
                    key={item}
                    className="rounded-lg border border-[#242933] bg-[#161A20] px-3 py-2 text-xs text-[#E5E7EB]"
                  >
                    {item}
                  </li>
                ))}
              </ul>
            </div>

            <div className="text-xs text-[#9CA3AF]">
              <span className="font-semibold text-[#D1D5DB]">Тижневий об’єм:</span>{' '}
              {recommendation.weeklySetsPerMuscle}
            </div>
          </div>

          {recommendation.matchedProgram && (
            <div className="pt-4 border-t border-[#242933] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div>
                <div className="text-[11px] text-[#9CA3AF]">Підходяща програма з каталогу</div>
                <div className="font-display text-sm font-bold text-[#F3F4F6]">
                  {recommendation.matchedProgram.title}
                </div>
              </div>
              <Link
                to={`/programs/${recommendation.matchedProgram.slug}`}
                className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#FF5A1F] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#FF7038] whitespace-nowrap shrink-0"
              >
                <span>Відкрити програму</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
