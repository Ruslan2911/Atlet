import { useSearchParams } from 'react-router-dom';
import { Calculator, Dumbbell, SlidersHorizontal } from 'lucide-react';
import { useSeo } from '../hooks/useSeo';
import { KbjuCalculator } from '../components/calculators/KbjuCalculator';
import { OneRmCalculator } from '../components/calculators/OneRmCalculator';
import { SplitBuilderCalculator } from '../components/calculators/SplitBuilderCalculator';

type CalcTab = 'kbju' | '1rm' | 'split';

const TABS: Array<{ id: CalcTab; label: string; icon: typeof Calculator }> = [
  { id: 'kbju', label: 'Калькулятор КБЖВ', icon: Calculator },
  { id: '1rm', label: 'Калькулятор 1RM', icon: Dumbbell },
  { id: 'split', label: 'Конструктор спліту', icon: SlidersHorizontal },
];

export function CalculatorsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const rawTab = searchParams.get('tab');
  const activeTab: CalcTab =
    rawTab === '1rm' || rawTab === 'split' || rawTab === 'kbju' ? rawTab : 'kbju';

  useSeo({
    title: 'Калькулятори для атлетів: КБЖВ, 1RM та Конструктор спліту',
    description:
      'Точні спортивні калькулятори: розрахунок КБЖВ і норми білка за Mifflin-St Jeor, прогноз 1RM (Epley/Brzycki) та підбір тренувального спліту.',
  });

  const handleSelectTab = (tab: CalcTab) => {
    setSearchParams({ tab }, { replace: true });
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="max-w-3xl">
        <h1 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-[#F3F4F6]">
          Калькулятори та інструменти
        </h1>
        <p className="mt-3 text-base leading-relaxed text-[#9CA3AF]">
          Практичні розрахунки для планування раціону, робочих ваг та тижневої структури тренувань.
        </p>
      </div>

      <div
        role="tablist"
        aria-label="Вибір калькулятора"
        className="mt-8 inline-flex flex-wrap items-center gap-1.5 rounded-xl border border-[#242933] bg-[#161A20] p-1"
      >
        {TABS.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => handleSelectTab(tab.id)}
              className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                active
                  ? 'bg-[#FF5A1F] text-white'
                  : 'text-[#9CA3AF] hover:bg-[#1D222B] hover:text-[#F3F4F6]'
              }`}
            >
              <Icon className="h-4 w-4" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      <div className="mt-7">
        {activeTab === 'kbju' && <KbjuCalculator />}
        {activeTab === '1rm' && <OneRmCalculator />}
        {activeTab === 'split' && <SplitBuilderCalculator />}
      </div>
    </div>
  );
}
