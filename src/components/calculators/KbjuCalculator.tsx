import { useMemo, useState } from 'react';
import { Flame } from 'lucide-react';
import {
  calculateKBJU,
  type ActivityLevel,
  type NutritionGoal,
  type Sex,
} from '../../utils/calculators';

interface KbjuCalculatorProps {
  compact?: boolean;
}

const ACTIVITY_OPTIONS: Array<{ value: ActivityLevel; label: string }> = [
  { value: 'sedentary', label: 'Мінімальна (сидяча робота, 0–1 трен./тижд.)' },
  { value: 'light', label: 'Легка (1–2 тренування на тиждень)' },
  { value: 'moderate', label: 'Помірна (3–4 силових тренування)' },
  { value: 'active', label: 'Висока (5–6 тренувань або активна робота)' },
  { value: 'athlete', label: 'Атлет (щоденні важкі тренування)' },
];

const GOAL_OPTIONS: Array<{ value: NutritionGoal; label: string; hint: string }> = [
  { value: 'cut', label: 'Сушіння', hint: '-18% ккал' },
  { value: 'recomp', label: 'Рекомпозиція', hint: '-7% ккал' },
  { value: 'maintain', label: 'Підтримка', hint: 'Баланс' },
  { value: 'bulk', label: 'Набір маси', hint: '+12% ккал' },
];

export function KbjuCalculator({ compact = false }: KbjuCalculatorProps) {
  const [sex, setSex] = useState<Sex>('male');
  const [age, setAge] = useState<string>('27');
  const [weight, setWeight] = useState<string>('80');
  const [height, setHeight] = useState<string>('180');
  const [activity, setActivity] = useState<ActivityLevel>('moderate');
  const [goal, setGoal] = useState<NutritionGoal>('recomp');

  const parsedAge = Number(age);
  const parsedWeight = Number(weight);
  const parsedHeight = Number(height);

  const isValid =
    Number.isFinite(parsedAge) &&
    parsedAge >= 14 &&
    parsedAge <= 90 &&
    Number.isFinite(parsedWeight) &&
    parsedWeight >= 35 &&
    parsedWeight <= 220 &&
    Number.isFinite(parsedHeight) &&
    parsedHeight >= 130 &&
    parsedHeight <= 230;

  const result = useMemo(() => {
    if (!isValid) return null;
    return calculateKBJU({
      sex,
      age: parsedAge,
      weightKg: parsedWeight,
      heightCm: parsedHeight,
      activity,
      goal,
    });
  }, [isValid, sex, parsedAge, parsedWeight, parsedHeight, activity, goal]);

  return (
    <section className={`rounded-xl border border-[#242933] bg-[#161A20] ${compact ? 'p-5' : 'p-6 sm:p-8'}`}>
      <div className="flex items-start justify-between gap-4 pb-5 border-b border-[#242933]">
        <div>
          <h3 className="font-display text-lg sm:text-xl font-bold text-[#F3F4F6]">
            Калькулятор КБЖВ та білка
          </h3>
          <p className="mt-1 text-sm text-[#9CA3AF]">
            Розрахунок базового обміну за формулою Міффліна — Сан-Жеора з урахуванням активності та спортивної цілі.
          </p>
        </div>
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#FF5A1F]/15 text-[#FF5A1F]">
          <Flame className="h-5 w-5" />
        </div>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-7">
          <div>
            <span className="block text-xs font-semibold text-[#D1D5DB] mb-2">Стать</span>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setSex('male')}
                className={`rounded-lg border px-3 py-2 text-sm font-medium transition-colors cursor-pointer ${
                  sex === 'male'
                    ? 'border-[#FF5A1F] bg-[#FF5A1F] text-white'
                    : 'border-[#242933] bg-[#0E1013] text-[#9CA3AF] hover:text-[#F3F4F6]'
                }`}
              >
                Чоловік
              </button>
              <button
                type="button"
                onClick={() => setSex('female')}
                className={`rounded-lg border px-3 py-2 text-sm font-medium transition-colors cursor-pointer ${
                  sex === 'female'
                    ? 'border-[#FF5A1F] bg-[#FF5A1F] text-white'
                    : 'border-[#242933] bg-[#0E1013] text-[#9CA3AF] hover:text-[#F3F4F6]'
                }`}
              >
                Жінка
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label htmlFor="kbju-age" className="block text-xs font-semibold text-[#D1D5DB] mb-1.5">
                Вік (років)
              </label>
              <input
                id="kbju-age"
                type="number"
                min={14}
                max={90}
                value={age}
                onChange={(e) => setAge(e.target.value)}
                className="w-full rounded-lg border border-[#242933] bg-[#0E1013] px-3 py-2 text-sm text-[#F3F4F6] tabular-nums focus:border-[#FF5A1F] focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="kbju-weight" className="block text-xs font-semibold text-[#D1D5DB] mb-1.5">
                Вага (кг)
              </label>
              <input
                id="kbju-weight"
                type="number"
                min={35}
                max={220}
                step="0.5"
                value={weight}
                onChange={(e) => setWeight(e.target.value)}
                className="w-full rounded-lg border border-[#242933] bg-[#0E1013] px-3 py-2 text-sm text-[#F3F4F6] tabular-nums focus:border-[#FF5A1F] focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="kbju-height" className="block text-xs font-semibold text-[#D1D5DB] mb-1.5">
                Зріст (см)
              </label>
              <input
                id="kbju-height"
                type="number"
                min={130}
                max={230}
                value={height}
                onChange={(e) => setHeight(e.target.value)}
                className="w-full rounded-lg border border-[#242933] bg-[#0E1013] px-3 py-2 text-sm text-[#F3F4F6] tabular-nums focus:border-[#FF5A1F] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label htmlFor="kbju-activity" className="block text-xs font-semibold text-[#D1D5DB] mb-1.5">
              Рівень активності
            </label>
            <select
              id="kbju-activity"
              value={activity}
              onChange={(e) => setActivity(e.target.value as ActivityLevel)}
              className="w-full rounded-lg border border-[#242933] bg-[#0E1013] px-3 py-2.5 text-sm text-[#F3F4F6] focus:border-[#FF5A1F] focus:outline-none"
            >
              {ACTIVITY_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <span className="block text-xs font-semibold text-[#D1D5DB] mb-2">Спортивна ціль</span>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {GOAL_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setGoal(opt.value)}
                  className={`rounded-lg border px-3 py-2 text-left transition-colors cursor-pointer ${
                    goal === opt.value
                      ? 'border-[#FF5A1F] bg-[#FF5A1F]/15 text-white'
                      : 'border-[#242933] bg-[#0E1013] text-[#9CA3AF] hover:text-[#F3F4F6]'
                  }`}
                >
                  <div className="text-xs font-semibold">{opt.label}</div>
                  <div className="text-[11px] text-[#9CA3AF] mt-0.5">{opt.hint}</div>
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="lg:col-span-5 flex flex-col justify-between rounded-xl border border-[#242933] bg-[#0E1013] p-5">
          {!result ? (
            <div className="my-auto text-center text-sm text-amber-400">
              Введіть коректні значення: вік (14–90), вага (35–220 кг), зріст (130–230 см).
            </div>
          ) : (
            <div className="space-y-5">
              <div>
                <div className="text-xs text-[#9CA3AF]">Цільова добова калорійність</div>
                <div className="mt-1 font-display text-3xl sm:text-4xl font-extrabold text-[#FF5A1F] tabular-nums">
                  {result.targetCalories} <span className="text-base font-semibold text-[#9CA3AF]">ккал</span>
                </div>
                <div className="mt-2 flex items-center gap-3 text-xs text-[#9CA3AF] tabular-nums">
                  <span>BMR: {result.bmr} ккал</span>
                  <span aria-hidden="true">·</span>
                  <span>Підтримка (TDEE): {result.tdee} ккал</span>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2.5 pt-4 border-t border-[#242933] tabular-nums">
                <div className="rounded-lg bg-[#161A20] p-3 border border-[#242933]">
                  <div className="text-[11px] text-[#9CA3AF]">Білки</div>
                  <div className="mt-1 font-display text-xl font-bold text-[#F3F4F6]">
                    {result.proteinGrams} г
                  </div>
                  <div className="text-[11px] text-[#6B7280] mt-0.5">
                    {result.proteinMinGrams}–{result.proteinMaxGrams} г
                  </div>
                </div>
                <div className="rounded-lg bg-[#161A20] p-3 border border-[#242933]">
                  <div className="text-[11px] text-[#9CA3AF]">Жири</div>
                  <div className="mt-1 font-display text-xl font-bold text-[#F3F4F6]">
                    {result.fatGrams} г
                  </div>
                  <div className="text-[11px] text-[#6B7280] mt-0.5">
                    {Math.round(result.fatGrams * 9)} ккал
                  </div>
                </div>
                <div className="rounded-lg bg-[#161A20] p-3 border border-[#242933]">
                  <div className="text-[11px] text-[#9CA3AF]">Вуглеводи</div>
                  <div className="mt-1 font-display text-xl font-bold text-[#F3F4F6]">
                    {result.carbsGrams} г
                  </div>
                  <div className="text-[11px] text-[#6B7280] mt-0.5">
                    {Math.round(result.carbsGrams * 4)} ккал
                  </div>
                </div>
              </div>

              <p className="text-xs leading-relaxed text-[#9CA3AF]">
                Коригуйте калорійність на ±150 ккал через 2 тижні залежно від динаміки середньої ваги тіла.
              </p>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
