import type { EquipmentType, Program, ProgramLevel } from '../types/content';

export type Sex = 'male' | 'female';
export type ActivityLevel = 'sedentary' | 'light' | 'moderate' | 'active' | 'athlete';
export type NutritionGoal = 'cut' | 'recomp' | 'maintain' | 'bulk';

export interface KbjuInput {
  sex: Sex;
  age: number;
  weightKg: number;
  heightCm: number;
  activity: ActivityLevel;
  goal: NutritionGoal;
}

export interface KbjuResult {
  bmr: number;
  tdee: number;
  targetCalories: number;
  proteinGrams: number;
  proteinMinGrams: number;
  proteinMaxGrams: number;
  fatGrams: number;
  carbsGrams: number;
}

const ACTIVITY_MULTIPLIERS: Record<ActivityLevel, number> = {
  sedentary: 1.2,
  light: 1.375,
  moderate: 1.55,
  active: 1.725,
  athlete: 1.9,
};

const GOAL_CALORIE_FACTOR: Record<NutritionGoal, number> = {
  cut: 0.82,
  recomp: 0.93,
  maintain: 1.0,
  bulk: 1.12,
};

const PROTEIN_PER_KG: Record<NutritionGoal, { target: number; min: number; max: number }> = {
  cut: { target: 2.2, min: 2.0, max: 2.4 },
  recomp: { target: 2.1, min: 1.8, max: 2.3 },
  maintain: { target: 1.8, min: 1.6, max: 2.0 },
  bulk: { target: 1.9, min: 1.6, max: 2.2 },
};

export function calculateKBJU(input: KbjuInput): KbjuResult {
  const { sex, age, weightKg, heightCm, activity, goal } = input;
  const bmrRaw =
    sex === 'male'
      ? 10 * weightKg + 6.25 * heightCm - 5 * age + 5
      : 10 * weightKg + 6.25 * heightCm - 5 * age - 161;

  const bmr = Math.round(Math.max(800, bmrRaw));
  const tdee = Math.round(bmr * ACTIVITY_MULTIPLIERS[activity]);
  const targetCalories = Math.round(tdee * GOAL_CALORIE_FACTOR[goal]);

  const proteinRange = PROTEIN_PER_KG[goal];
  const proteinGrams = Math.round(weightKg * proteinRange.target);
  const proteinMinGrams = Math.round(weightKg * proteinRange.min);
  const proteinMaxGrams = Math.round(weightKg * proteinRange.max);

  const fatFactor = goal === 'cut' ? 0.8 : 0.9;
  const fatGrams = Math.round(Math.max(weightKg * 0.7, weightKg * fatFactor));

  const caloriesFromProteinAndFat = proteinGrams * 4 + fatGrams * 9;
  const carbsGrams = Math.max(50, Math.round((targetCalories - caloriesFromProteinAndFat) / 4));

  return {
    bmr,
    tdee,
    targetCalories,
    proteinGrams,
    proteinMinGrams,
    proteinMaxGrams,
    fatGrams,
    carbsGrams,
  };
}

export interface OneRmPercentageRow {
  percent: number;
  weightKg: number;
  estimatedReps: string;
  zone: string;
}

export interface OneRmResult {
  epley: number;
  brzycki: number;
  average: number;
  table: OneRmPercentageRow[];
}

const PERCENTAGE_ZONES: Array<{ percent: number; estimatedReps: string; zone: string }> = [
  { percent: 100, estimatedReps: '1', zone: 'Максимум (1RM)' },
  { percent: 95, estimatedReps: '2', zone: 'Пікова сила' },
  { percent: 90, estimatedReps: '3–4', zone: 'Максимальна сила' },
  { percent: 85, estimatedReps: '5–6', zone: 'Сила + міофібрилярна гіпертрофія' },
  { percent: 80, estimatedReps: '7–8', zone: 'Силова гіпертрофія' },
  { percent: 75, estimatedReps: '9–10', zone: 'Базова гіпертрофія' },
  { percent: 70, estimatedReps: '11–12', zone: 'Об’ємна гіпертрофія' },
  { percent: 65, estimatedReps: '14–15', zone: 'Метаболічна робота / техніка' },
  { percent: 60, estimatedReps: '16–20', zone: 'Розминка / розвантаження' },
];

export function calculate1RM(weightKg: number, reps: number): OneRmResult {
  const safeWeight = Math.max(1, weightKg);
  const safeReps = Math.min(20, Math.max(1, Math.round(reps)));

  if (safeReps === 1) {
    const rounded = Math.round(safeWeight * 10) / 10;
    return {
      epley: rounded,
      brzycki: rounded,
      average: rounded,
      table: PERCENTAGE_ZONES.map((row) => ({
        ...row,
        weightKg: Math.round(((rounded * row.percent) / 100) * 2) / 2,
      })),
    };
  }

  const epleyRaw = safeWeight * (1 + safeReps / 30);
  const brzyckiRaw = safeWeight * (36 / (37 - safeReps));
  const epley = Math.round(epleyRaw * 10) / 10;
  const brzycki = Math.round(brzyckiRaw * 10) / 10;
  const average = Math.round(((epleyRaw + brzyckiRaw) / 2) * 10) / 10;

  return {
    epley,
    brzycki,
    average,
    table: PERCENTAGE_ZONES.map((row) => ({
      ...row,
      weightKg: Math.round(((average * row.percent) / 100) * 2) / 2,
    })),
  };
}

export type SplitGoal = 'hypertrophy' | 'strength' | 'recomposition';

export interface SplitBuilderInput {
  daysPerWeek: number;
  level: ProgramLevel;
  goal: SplitGoal;
  equipment: EquipmentType;
}

export interface SplitRecommendation {
  splitName: string;
  schedule: string[];
  rationale: string;
  weeklySetsPerMuscle: string;
  matchedProgram: Program | null;
}

export function recommendSplit(
  input: SplitBuilderInput,
  catalog: Program[]
): SplitRecommendation {
  const { daysPerWeek, level, goal, equipment } = input;

  let splitName = 'Верх / Низ (Upper / Lower)';
  let schedule: string[] = ['Пн: Верх А', 'Вт: Низ А', 'Чт: Верх Б', 'Пт: Низ Б'];

  if (daysPerWeek <= 3) {
    splitName = 'Фулбоді (Full Body 3×/тиждень)';
    schedule = ['Пн: Все тіло А', 'Ср: Все тіло Б', 'Пт: Все тіло В'];
  } else if (daysPerWeek === 4) {
    splitName = goal === 'strength' ? 'Силовий Верх / Низ (4 дні)' : 'Верх / Низ (Upper / Lower, 4 дні)';
    schedule = ['Пн: Верх (акцент жими)', 'Вт: Низ (присідання)', 'Чт: Верх (тяги + плечі)', 'Пт: Низ (тяга + задня лінія)'];
  } else if (daysPerWeek === 5) {
    splitName = 'Верх / Низ + Жим / Тяга / Ноги (5 днів)';
    schedule = ['Пн: Верх', 'Вт: Низ', 'Чт: Жим (Push)', 'Пт: Тяга (Pull)', 'Сб: Ноги (Legs)'];
  } else {
    splitName = 'Push / Pull / Legs × 2 (6 днів)';
    schedule = ['Пн: Жим А', 'Вт: Тяга А', 'Ср: Ноги А', 'Чт: Жим Б', 'Пт: Тяга Б', 'Сб: Ноги Б'];
  }

  const weeklySetsPerMuscle =
    level === 'Початковий'
      ? '10–12 робочих підходів на велику групу м’язів'
      : level === 'Середній'
        ? '12–16 робочих підходів на велику групу м’язів'
        : '16–20 робочих підходів із чергуванням RIR 1–2';

  const goalCategoryMap: Record<SplitGoal, Program['category']> = {
    hypertrophy: 'Гіпертрофія',
    strength: 'Силовий цикл',
    recomposition: 'Рекомпозиція',
  };

  const targetCategory = equipment === 'Дім' ? 'Для дому' : goalCategoryMap[goal];

  const matchedProgram =
    catalog.find((p) => p.category === targetCategory) ||
    catalog.find((p) => p.category === goalCategoryMap[goal]) ||
    catalog[0] ||
    null;

  const equipmentNote =
    equipment === 'Дім'
      ? 'Оскільки ви тренуєтеся вдома, замінюйте тренажери на гантелі, еспандери та роботу з власною вагою (віджимання, підтягування, болгарські випади), зберігаючи близькість до відмови RIR 1–2.'
      : 'Повний доступ до тренажерного залу дозволяє поєднувати базові вправи зі штангою з високостабільними тренажерами для локального перевантаження м’язів.';

  const rationale = `Для рівня «${level}» та ${daysPerWeek} тренувань на тиждень схема «${splitName}» забезпечує стимуляцію кожної м’язової групи 2+ рази на тиждень без накопичення зайвої системної втоми. ${equipmentNote}`;

  return {
    splitName,
    schedule,
    rationale,
    weeklySetsPerMuscle,
    matchedProgram,
  };
}
