import type { CalculatorWidgetType } from '../../types/content';
import { KbjuCalculator } from './KbjuCalculator';
import { OneRmCalculator } from './OneRmCalculator';
import { SplitBuilderCalculator } from './SplitBuilderCalculator';

interface EmbeddedCalculatorProps {
  widget?: CalculatorWidgetType;
}

export function EmbeddedCalculator({ widget }: EmbeddedCalculatorProps) {
  if (!widget || widget === 'none') return null;

  return (
    <div className="my-10">
      {widget === 'kbju' && <KbjuCalculator compact />}
      {widget === '1rm' && <OneRmCalculator compact />}
      {widget === 'split' && <SplitBuilderCalculator compact />}
    </div>
  );
}
