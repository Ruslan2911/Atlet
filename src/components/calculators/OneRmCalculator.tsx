import { useMemo, useState } from 'react';
import { Dumbbell } from 'lucide-react';
import { calculate1RM } from '../../utils/calculators';

interface OneRmCalculatorProps {
  compact?: boolean;
}

export function OneRmCalculator({ compact = false }: OneRmCalculatorProps) {
  const [weight, setWeight] = useState<string>('100');
  const [reps, setReps] = useState<string>('5');

  const parsedWeight = Number(weight);
  const parsedReps = Number(reps);
  const isValid =
    Number.isFinite(parsedWeight) &&
    parsedWeight > 0 &&
    parsedWeight <= 600 &&
    Number.isFinite(parsedReps) &&
    parsedReps >= 1 &&
    parsedReps <= 20;

  const result = useMemo(() => {
    if (!isValid) return null;
    return calculate1RM(parsedWeight, parsedReps);
  }, [isValid, parsedWeight, parsedReps]);

  return (
    <section className={`rounded-xl border border-[#242933] bg-[#161A20] ${compact ? 'p-5' : 'p-6 sm:p-8'}`}>
      <div className="flex items-start justify-between gap-4 pb-5 border-b border-[#242933]">
        <div>
          <h3 className="font-display text-lg sm:text-xl font-bold text-[#F3F4F6]">
            Калькулятор 1RM (одноповторний максимум)
          </h3>
          <p className="mt-1 text-sm text-[#9CA3AF]">
            Прогноз максимуму за формулами Еплі (Epley) та Бжицького (Brzycki) із таблицею робочих ваг.
          </p>
        </div>
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#FF5A1F]/15 text-[#FF5A1F]">
          <Dumbbell className="h-5 w-5" />
        </div>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-5">
          <div>
            <label htmlFor="onerm-weight" className="block text-xs font-semibold text-[#D1D5DB] mb-1.5">
              Робоча вага (кг)
            </label>
            <input
              id="onerm-weight"
              type="number"
              min={1}
              max={600}
              step="2.5"
              value={weight}
              onChange={(e) => setWeight(e.target.value)}
              className="w-full rounded-lg border border-[#242933] bg-[#0E1013] px-3.5 py-2.5 text-sm text-[#F3F4F6] tabular-nums focus:border-[#FF5A1F] focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="onerm-reps" className="block text-xs font-semibold text-[#D1D5DB] mb-1.5">
              Кількість повторень (1–20)
            </label>
            <input
              id="onerm-reps"
              type="number"
              min={1}
              max={20}
              value={reps}
              onChange={(e) => setReps(e.target.value)}
              className="w-full rounded-lg border border-[#242933] bg-[#0E1013] px-3.5 py-2.5 text-sm text-[#F3F4F6] tabular-nums focus:border-[#FF5A1F] focus:outline-none"
            />
            <p className="mt-1.5 text-xs text-[#6B7280]">
              Найвища точність прогнозу — при 2–10 технічно чистих повтореннях.
            </p>
          </div>

          {result ? (
            <div className="rounded-xl border border-[#242933] bg-[#0E1013] p-4 space-y-3 tabular-nums">
              <div>
                <div className="text-xs text-[#9CA3AF]">Середній прогноз 1RM</div>
                <div className="mt-1 font-display text-3xl font-extrabold text-[#FF5A1F]">
                  {result.average} <span className="text-base font-semibold text-[#9CA3AF]">кг</span>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3 pt-3 border-t border-[#242933] text-xs">
                <div>
                  <span className="text-[#9CA3AF]">Формула Epley:</span>
                  <div className="font-semibold text-[#F3F4F6] mt-0.5">{result.epley} кг</div>
                </div>
                <div>
                  <span className="text-[#9CA3AF]">Формула Brzycki:</span>
                  <div className="font-semibold text-[#F3F4F6] mt-0.5">{result.brzycki} кг</div>
                </div>
              </div>
            </div>
          ) : (
            <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 text-xs text-amber-300">
              Введіть вагу (1–600 кг) та кількість повторень (1–20).
            </div>
          )}
        </div>

        <div className="lg:col-span-7">
          {result && (
            <div className="overflow-x-auto rounded-xl border border-[#242933] bg-[#0E1013]">
              <table className="w-full border-collapse text-sm tabular-nums">
                <thead>
                  <tr className="bg-[#1D222B] text-left text-xs font-semibold text-[#D1D5DB]">
                    <th className="px-4 py-3">% 1RM</th>
                    <th className="px-4 py-3">Вага</th>
                    <th className="px-4 py-3">Повторень</th>
                    <th className="px-4 py-3">Тренувальна зона</th>
                  </tr>
                </thead>
                <tbody>
                  {result.table.map((row) => (
                    <tr key={row.percent} className="border-t border-[#242933] text-[#D1D5DB]">
                      <td className="px-4 py-2.5 font-semibold text-[#FF7038]">{row.percent}%</td>
                      <td className="px-4 py-2.5 font-semibold text-[#F3F4F6]">{row.weightKg} кг</td>
                      <td className="px-4 py-2.5">{row.estimatedReps}</td>
                      <td className="px-4 py-2.5 text-xs text-[#9CA3AF]">{row.zone}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
